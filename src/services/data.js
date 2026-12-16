// All Firestore reads and writes of the panel. Every write goes in a batch with an auditLogs
// entry, because the security rules (firebase/firestore.rules) reject unaudited writes.
import { collection, doc, getCountFromServer, getDoc, getDocs, limit, orderBy, query, serverTimestamp, where, writeBatch } from 'firebase/firestore';
import { getDownloadURL, ref as storageRef, uploadBytes } from 'firebase/storage';
import { auth, db, storage } from './firebase';
import { toAppItem } from './appItem';

export const MODULES = ['history', 'personalities', 'ahirRegiment', 'population', 'gaushala', 'culture', 'achievements', 'seva', 'events', 'news'];
// Plain names for the app's sections.
export const MODULE_NAMES = { battles: 'Historical Battles', history: 'History', personalities: 'Personalities', ahirRegiment: 'Ahir Regiment', population: 'Population', gaushala: 'Gaushala', culture: 'Culture', achievements: 'Achievements', seva: 'Seva', events: 'Events', news: 'News' };
export const moduleName = key => MODULE_NAMES[key] ?? key;
// Sections whose items the panel edits (App items): the app's sections plus Historical Battles.
export const CONTENT_MODULES = [...MODULES.filter(m => m !== 'population'), 'battles'];
// Three admin roles (firebase/firestore.rules enforces the same):
//   super    everything: settings, branding, ads, roles, removing accounts, deleting
//   master   approves and publishes, Home screen, special days, push, texts, blocks users
//   handler  writes drafts and sends them to review, handles reports and the discovery queue, adds media
export const ROLES = ['super', 'master', 'handler'];
export const ROLE_INFO = {
  super: { label: 'Super', text: 'Full control of the app and the panel.' },
  master: { label: 'Master', text: 'Publishes content and runs the app day to day.' },
  handler: { label: 'Handler', text: 'Prepares content and handles reports; a master publishes.' },
};
// Older role names keep working.
const LEGACY = { reviewer: 'master', editor: 'handler', moderator: 'handler', viewer: 'handler' };
export const normalizeRole = role => LEGACY[role] ?? (ROLES.includes(role) ? role : null);
export const can = {
  edit: role => ['super', 'master', 'handler'].includes(normalizeRole(role)),
  publish: role => ['super', 'master'].includes(normalizeRole(role)),
  moderate: role => ['super', 'master', 'handler'].includes(normalizeRole(role)),
  manageUsers: role => ['super', 'master'].includes(normalizeRole(role)),
  super: role => normalizeRole(role) === 'super',
};

const rows = snap => snap.docs.map(d => ({ id: d.id, ...d.data() }));

// The signed-in admin's display name: the name saved on the Roles page (admins/{uid}.name), else
// the masked mobile number. OTP accounts have no Firebase displayName or email, which showed "?".
export const adminName = (user, admin) =>
  admin?.name?.trim() || user?.displayName || user?.email || (user?.phoneNumber ? `•••••${user.phoneNumber.slice(-4)}` : 'Admin');
let actorName = null;
export const setActorName = name => {
  actorName = name;
};

// Runs `write(batch, auditId)` together with the audit entry describing it.
async function audited(action, target, write, note = '') {
  const batch = writeBatch(db);
  const auditRef = doc(collection(db, 'auditLogs'));
  batch.set(auditRef, { actorUid: auth.currentUser.uid, actorName: actorName ?? auth.currentUser.displayName ?? auth.currentUser.email ?? auth.currentUser.phoneNumber ?? null, action, target, note, at: serverTimestamp() });
  await write(batch, auditRef.id);
  await batch.commit();
}

export async function getAdmin(uid) {
  const snap = await getDoc(doc(db, 'admins', uid));
  if (!snap.exists()) return null;
  const data = snap.data();
  // The panel works with the three current roles; the stored name is kept as it is.
  return { ...data, storedRole: data.role, role: normalizeRole(data.role) ?? 'handler' };
}

// Light counts for the menu badges (one aggregation read each).
const countOf = async q => (await getCountFromServer(q)).data().count;
export async function badgeCounts() {
  const members = field => countOf(query(collection(db, 'members'), where(field, '==', 'pending'))).catch(() => 0);
  const [reports, queue, review, cards, photos, posts, champion, profiles] = await Promise.all([
    countOf(query(collection(db, 'reports'), where('status', '==', 'open'))),
    countOf(query(collection(db, 'reviewQueue'), where('status', '==', 'open'))),
    countOf(query(collection(db, 'content'), where('status', '==', 'review'))),
    members('cardStatus'),
    members('photoChange'),
    members('postStatus'),
    // Only the newest champion can still be shown, so older unanswered ones are not counted.
    listChampions().then(([c]) => (c?.status === 'pending' ? 1 : 0)).catch(() => 0),
    countOf(query(collection(db, 'profileRequests'), where('status', '==', 'pending'))).catch(() => 0),
  ]);
  // The Parishad menu item counts everything waiting there: new cards, photo changes and posts.
  return { reports, queue, review, parishad: cards + photos + posts, quiz: champion, profiles };
}

export async function counts() {
  const [reports, queue, review] = await Promise.all([
    getDocs(query(collection(db, 'reports'), where('status', '==', 'open'), limit(500))),
    getDocs(query(collection(db, 'reviewQueue'), where('status', '==', 'open'), limit(500))),
    getDocs(query(collection(db, 'content'), where('status', '==', 'review'), limit(500))),
  ]);
  const removals = reports.docs.filter(d => d.data().mode === 'removal').length;
  const [broadcast, gaushala, members, posts] = await Promise.all([
    getDoc(doc(db, 'outbox', istDayKey())).catch(() => null),
    gaushalaDue().catch(() => null),
    countOf(collection(db, 'members')).catch(() => null),
    countOf(query(collection(db, 'members'), where('postStatus', '==', 'pending'))).catch(() => null),
  ]);
  return { reports: reports.size, removals, queue: queue.size, review: review.size, broadcastUsed: Boolean(broadcast?.exists()), gaushalaDue: gaushala, members, pendingPosts: posts };
}

// ---------- Content (drafts → review → published) ----------
export async function listContent({ module, status } = {}) {
  const filters = [module ? where('module', '==', module) : null, status ? where('status', '==', status) : null].filter(Boolean);
  return rows(await getDocs(query(collection(db, 'content'), ...filters, orderBy('updatedAt', 'desc'), limit(300))));
}

export async function getContent(id) {
  const snap = await getDoc(doc(db, 'content', id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

// `publishedJson` keeps the last approved version so reviewers can see what an edit changes;
// `reviewNote` is the reviewer's note when an item is returned to its author.
export async function saveContent(item, status, { note = '' } = {}) {
  const ref = doc(db, 'content', item.id);
  const existing = await getDoc(ref);
  const before = existing.exists() ? existing.data() : {};
  const authorUid = existing.exists() ? before.authorUid : auth.currentUser.uid;
  const json = JSON.stringify(item);
  await audited(
    existing.exists() ? `content.${status}` : 'content.create',
    `content/${item.id}`,
    (batch, auditId) =>
      batch.set(ref, {
        module: item.module,
        status,
        title: item.title?.en ?? item.id,
        json,
        publishedJson: status === 'published' ? json : before.publishedJson ?? null,
        reviewNote: status === 'draft' ? note || before.reviewNote || '' : '',
        authorUid,
        updatedBy: auth.currentUser.uid,
        updatedAt: serverTimestamp(),
        auditId,
      }),
    note,
  );
}

// Review queue: approve publishes the module right away; return sends it back with a note.
export const listInReview = async () => rows(await getDocs(query(collection(db, 'content'), where('status', '==', 'review'), orderBy('updatedAt', 'desc'), limit(200))));
export async function approveAndPublish(item) {
  await saveContent(item, 'published');
  if (item.type === 'moduleMeta') return publishModule(item.module, `Approved categories of ${item.module}`);
  return publishModule(item.module, `Approved ${item.id}`);
}
export const returnToAuthor = (item, note) => saveContent(item, 'draft', { note });

// Rebuilds updates/{module} from every published (and removed) content document of that module.
// The app reads that one document; large modules are split into parts below Firestore's 1 MiB limit.
// Firestore's limit is in bytes and Hindi letters take 3 bytes, so a part holds at most 300,000
// characters (≤ 900 KB) and never ends between the two halves of an emoji.
const PART = 300_000;
export function splitParts(text) {
  const out = [];
  for (let i = 0; i < text.length; ) {
    let end = Math.min(i + PART, text.length);
    const code = text.charCodeAt(end - 1);
    if (end < text.length && code >= 0xd800 && code <= 0xdbff) end -= 1;
    out.push(text.slice(i, end));
    i = end;
  }
  return out;
}
export async function publishModule(module, note) {
  const all = rows(await getDocs(query(collection(db, 'content'), where('module', '==', module), where('status', 'in', ['published', 'removed']))));
  const meta = all.find(d => d.id === metaId(module) && d.status === 'published');
  const docs = all.filter(d => d.id !== metaId(module));
  const built = docs.filter(d => d.status === 'published').map(d => toAppItem(JSON.parse(d.json)));
  const items = built.map(b => b.item);
  const sources = Object.fromEntries(built.flatMap(b => b.sources).map(src => [src.id, src]));
  const removedIds = docs.filter(d => d.status === 'removed').map(d => d.id);
  const updatedAt = new Date().toISOString();
  const extras = module === 'population' ? await populationExtras() : undefined;
  const { categories, timeline } = meta ? JSON.parse(meta.json) : {};
  const json = JSON.stringify({ items, sources, removedIds, updatedAt, ...(extras ? { extras } : {}), ...(Array.isArray(categories) ? { categories } : {}), ...(Array.isArray(timeline) ? { timeline } : {}) });
  await audited('publish', `updates/${module}`, (batch, auditId) => {
    // Open apps compare this index every few minutes and re-read only the modules that changed.
    batch.set(doc(db, 'updates', '_index'), { [module]: updatedAt, auditId }, { merge: true });
    if (json.length <= PART) {
      batch.set(doc(db, 'updates', module), { json, auditId });
      return;
    }
    const parts = splitParts(json);
    parts.forEach((part, i) => batch.set(doc(db, 'updates', `${module}-p${i}`), { json: part, auditId }));
    batch.set(doc(db, 'updates', module), { parts: parts.length, auditId });
  }, note);
  return { items: items.length, removed: removedIds.length };
}

// ---------- Review queue (scheduled discovery) ----------
export const listQueue = async () => rows(await getDocs(query(collection(db, 'reviewQueue'), where('status', '==', 'open'), orderBy('foundAt', 'desc'), limit(200))));
// "Add your profile" requests from the app (profileRequests/{uid}); the form is JSON in `json`.
export const listProfileRequests = async () =>
  rows(await getDocs(query(collection(db, 'profileRequests'), orderBy('updatedAt', 'desc'), limit(300)))).map(r => {
    let form = {};
    try {
      form = JSON.parse(r.json);
    } catch {}
    return { ...r, form };
  });
export const resolveProfileRequest = (uid, status, { note = '', contentId } = {}) =>
  audited(`profileRequest.${status}`, `profileRequests/${uid}`, (batch, auditId) =>
    batch.update(doc(db, 'profileRequests', uid), { status, reviewNote: note, reviewedBy: auth.currentUser.uid, reviewedAt: serverTimestamp(), ...(contentId ? { contentId } : {}), auditId }),
  );
export const resolveQueue = (id, status) => audited(`queue.${status}`, `reviewQueue/${id}`, (batch, auditId) => batch.update(doc(db, 'reviewQueue', id), { status, auditId }));

// ---------- Reports from the app ----------
export const listReports = async () => rows(await getDocs(query(collection(db, 'reports'), where('status', '==', 'open'), orderBy('createdAt', 'desc'), limit(200))));
export const resolveReport = (id, status, note) => audited(`report.${status}`, `reports/${id}`, (batch, auditId) => batch.update(doc(db, 'reports', id), { status, note: note ?? '', auditId }));

// ---------- App config, admins, audit ----------
export async function getAppConfig() {
  const snap = await getDoc(doc(db, 'config', 'app'));
  return snap.exists() ? JSON.parse(snap.data().json) : { maintenance: false, message: null, latestVersion: null, minVersion: null };
}
export const saveAppConfig = config => audited('config.update', 'config/app', (batch, auditId) => batch.set(doc(db, 'config', 'app'), { json: JSON.stringify(config), auditId }));

// Home screen extras (banner, festival hero, featured item, thought of the day); reviewers may edit.
// Home carousel picture: shrunk in the browser to at most 1600 px wide JPEG (~200–400 KB) and
// stored at home/{id}.jpg (public read; only admins who can publish may write, storage.rules).
// Returns the https address the app loads. Gaushala photos use the same steps in gaushala/ (any admin
// may upload; they reach the app only after review).
export async function uploadHomeImage(file, folder = 'home') {
  if (!file?.type?.startsWith('image/')) throw new Error('Choose an image file (JPG, PNG or WebP).');
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / bitmap.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.82));
  if (!blob) throw new Error('Could not read this image.');
  if (blob.size > 1.5 * 1024 * 1024) throw new Error('The image is still too large after shrinking. Try a smaller one.');
  const path = `${folder}/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}.jpg`;
  const target = storageRef(storage, path);
  await uploadBytes(target, blob, { contentType: 'image/jpeg', cacheControl: 'public, max-age=31536000' });
  return getDownloadURL(target);
}

// The sponsor's corner video: an MP4 up to 8 MB, stored at sponsor/{id}.mp4 (public read; only admins
// who can publish may write). Phones keep a copy after the first play, so a short, small clip keeps
// the free storage allowance (about 1 GB of downloads a day) for many people.
export async function uploadSponsorVideo(file) {
  if (file?.type !== 'video/mp4') throw new Error('Choose an MP4 video.');
  if (file.size > 8 * 1024 * 1024) throw new Error('The video is larger than 8 MB. Use a shorter or smaller clip (about 15 seconds).');
  const path = `sponsor/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}.mp4`;
  const target = storageRef(storage, path);
  await uploadBytes(target, file, { contentType: 'video/mp4', cacheControl: 'public, max-age=31536000' });
  return getDownloadURL(target);
}

export async function getHomeConfig() {
  const snap = await getDoc(doc(db, 'config', 'home'));
  return snap.exists() ? JSON.parse(snap.data().json) : {};
}
// Home screen, Special days and Rashifal share config/home; each page keeps what the others saved.
const writeHome = home => audited('home.update', 'config/home', (batch, auditId) => batch.set(doc(db, 'config', 'home'), { json: JSON.stringify(home), auditId }));
export async function saveHomeConfig(home) {
  const latest = await getHomeConfig();
  return writeHome({ ...home, specialDays: latest.specialDays, rashifal: latest.rashifal, localNews: latest.localNews });
}
// The day's own rashifal text for some signs: { date: 'YYYY-MM-DD', text: { mesha: { en, hi } } }.
// The app shows it on that date only; other signs keep the automatic Chandra gochar text.
export async function saveRashifal(rashifal) {
  const latest = await getHomeConfig();
  return writeHome({ ...latest, rashifal });
}
// Local news (config/home → localNews): { enabled, push, blocked: [words] }. The app's Home card
// and the 6 pm district push (functions/localNews.js) both follow it.
export async function saveLocalNews(localNews) {
  const latest = await getHomeConfig();
  return writeHome({ ...latest, localNews });
}
// Districts people read local news for (seen in the last 30 days), and the last evening runs.
export async function listNewsAreas() {
  const since = new Date(Date.now() - 30 * 86400000);
  return rows(await getDocs(query(collection(db, 'newsAreas'), where('seenAt', '>=', since), orderBy('seenAt', 'desc'), limit(1000))));
}
export async function listLocalNewsRuns() {
  return rows(await getDocs(query(collection(db, 'localNewsRuns'), orderBy('date', 'desc'), limit(7))));
}
export async function saveSpecialDays(specialDays) {
  const latest = await getHomeConfig();
  return writeHome({ ...latest, specialDays });
}

// ---------- App texts and legal pages (updates/texts) ----------
// { overrides: { en: { key: text }, hi: {…} }, legal: { updated, privacy, terms, final } }. The app
// re-reads it when updates/_index._texts changes, and keeps it on the phone.
export async function getTextsDoc() {
  const snap = await getDoc(doc(db, 'updates', 'texts'));
  return snap.exists() ? JSON.parse(snap.data().json) : { overrides: { en: {}, hi: {} }, legal: null };
}
export async function saveTexts(patch, note = '') {
  const latest = await getTextsDoc();
  const next = { ...latest, ...patch, updatedAt: new Date().toISOString() };
  await audited('texts.publish', 'updates/texts', (batch, auditId) => {
    batch.set(doc(db, 'updates', 'texts'), { json: JSON.stringify(next), auditId });
    batch.set(doc(db, 'updates', '_index'), { _texts: next.updatedAt, auditId }, { merge: true });
  }, note);
  return next;
}

// ---------- Push notifications ----------
// One broadcast per India day: the outbox document id is the IST day number and the security
// rules only allow creating that id, so a second broadcast the same day is refused.
export const PUSH_TOPICS = ['news', 'events', 'festival', 'regiment', 'onThisDay', 'app'];
export const istDayKey = (ms = Date.now()) => `day-${Math.floor((ms + 19_800_000) / 86_400_000)}`;
const INBOX_SIZE = 30;

export async function getTodayBroadcast() {
  const snap = await getDoc(doc(db, 'outbox', istDayKey()));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export const listOutbox = async () => rows(await getDocs(query(collection(db, 'outbox'), orderBy('createdAt', 'desc'), limit(60))));

// Queues the push for the scheduled sender and adds it to the in-app inbox (updates/notifications),
// which open apps pick up through updates/_index within a few minutes.
export async function sendBroadcast(message) {
  const id = istDayKey();
  const sentAt = new Date().toISOString();
  const entry = { ...message, id, sentAt };
  const inboxSnap = await getDoc(doc(db, 'updates', 'notifications'));
  const inbox = inboxSnap.exists() ? JSON.parse(inboxSnap.data().json).items ?? [] : [];
  const items = [entry, ...inbox.filter(n => n.id !== id)].slice(0, INBOX_SIZE);
  await audited('push.queue', `outbox/${id}`, (batch, auditId) => {
    batch.set(doc(db, 'outbox', id), { json: JSON.stringify(entry), topic: message.topic, status: 'queued', createdAt: serverTimestamp(), createdBy: auth.currentUser.uid, auditId });
    batch.set(doc(db, 'updates', 'notifications'), { json: JSON.stringify({ items, updatedAt: sentAt }), auditId });
    batch.set(doc(db, 'updates', '_index'), { _notifications: sentAt, auditId }, { merge: true });
  });
  return entry;
}

// ---------- Media library ----------
// Every image keeps its credit and licence; only complete entries can be attached to content.
export const mediaComplete = m => Boolean(m?.url && m.credit?.trim() && m.licence?.trim());
export const listMedia = async () => rows(await getDocs(query(collection(db, 'media'), orderBy('addedAt', 'desc'), limit(500))));
export async function saveMedia(entry) {
  const ref = entry.id ? doc(db, 'media', entry.id) : doc(collection(db, 'media'));
  const { id: _id, ...fields } = entry;
  await audited(entry.id ? 'media.update' : 'media.add', `media/${ref.id}`, (batch, auditId) =>
    batch.set(ref, { ...fields, addedBy: fields.addedBy ?? auth.currentUser.uid, addedAt: fields.addedAt ?? serverTimestamp(), auditId }),
  );
  return ref.id;
}
export const removeMedia = id => audited('media.remove', `media/${id}`, batch => batch.delete(doc(db, 'media', id)));

// ---------- Catalog of the app's bundled items (tools/catalog/build.mjs in the yadusetu repo) ----------
const catalogCache = new Map();
export function getCatalog(module) {
  if (!catalogCache.has(module)) {
    const load = async () => {
      const head = await getDoc(doc(db, 'catalog', module));
      if (!head.exists()) return { rows: [], builtAt: null };
      const { parts, json, builtAt } = head.data();
      if (!parts) return { rows: JSON.parse(json), builtAt };
      const chunks = await Promise.all(Array.from({ length: parts }, (_, i) => getDoc(doc(db, 'catalog', `${module}-p${i}`))));
      return { rows: JSON.parse(chunks.map(c => c.data()?.json ?? '').join('')), builtAt };
    };
    catalogCache.set(module, load().catch(error => { catalogCache.delete(module); throw error; }));
  }
  return catalogCache.get(module);
}

// Full bundled items, categories and timeline of a module (catalogFull/{module}, same layout).
// Loaded only when an app item is opened or a module's categories are edited, then kept in memory.
const fullCache = new Map();
export function getFullModule(module) {
  if (!fullCache.has(module)) {
    const load = async () => {
      const head = await getDoc(doc(db, 'catalogFull', module));
      if (!head.exists()) return { items: [], categories: [], timeline: [], builtAt: null };
      const { parts, json, builtAt } = head.data();
      const text = parts ? (await Promise.all(Array.from({ length: parts }, (_, i) => getDoc(doc(db, 'catalogFull', `${module}-p${i}`))))).map(c => c.data()?.json ?? '').join('') : json;
      return { ...JSON.parse(text), builtAt };
    };
    fullCache.set(module, load().catch(error => { fullCache.delete(module); throw error; }));
  }
  return fullCache.get(module);
}
export async function getAppItem(module, id) {
  const full = await getFullModule(module);
  return full.items.find(item => item.id === id) ?? null;
}

// An app item edited as a whole (any type): the content document keeps { raw, item } and publish
// sends the item as it is. Bundled images stay as { bundled } markers; the app puts its own back.
export const rawForm = (item, sources = []) => ({ raw: true, id: item.id, module: item.module, type: item.type, title: item.title ?? item.name ?? { en: item.id, hi: '' }, item, sources });

// Items hidden from the app (status "removed"); restoring sets them aside ("archived") so the next
// publish neither changes nor hides the app's own version.
export const listHidden = async module => rows(await getDocs(query(collection(db, 'content'), where('module', '==', module), where('status', '==', 'removed'), limit(500))));
// An app item (bundled) goes back to the app's own version; an item made in the panel comes back
// as a draft with its last content, to be approved again.
export async function restoreItem(id, module, { bundled = true } = {}) {
  const snap = await getDoc(doc(db, 'content', id));
  const previous = snap.data()?.previousJson;
  await audited('content.restored', `content/${id}`, (batch, auditId) =>
    batch.update(doc(db, 'content', id), { status: bundled ? 'archived' : 'draft', ...(previous ? { json: previous } : {}), updatedBy: auth.currentUser.uid, updatedAt: serverTimestamp(), auditId }),
  );
  return publishModule(module, `Restored ${id}`);
}

// A module's categories and timeline, edited on the Sections & categories page and published with
// the module. Kept as content document "meta-{module}" so the same review rules apply.
export const metaId = module => `meta-${module}`;
export async function getModuleMeta(module) {
  const snap = await getDoc(doc(db, 'content', metaId(module)));
  return snap.exists() ? { ...JSON.parse(snap.data().json), status: snap.data().status } : null;
}
export const saveModuleMeta = (module, meta, status) => saveContent({ id: metaId(module), module, type: 'moduleMeta', title: { en: `${module} categories`, hi: '' }, ...meta }, status);

// ---------- Dashboard analytics ----------
// Everything on the dashboard in one go: app users (sign-ups per day, language, regions), accounts
// (blocked / added / removed), content per section, panel work, notifications and poll votes.
const dayKey = ts => {
  const d = ts?.toDate ? ts.toDate() : ts ? new Date(ts) : null;
  return d && !Number.isNaN(d.getTime()) ? new Date(d.getTime() + 330 * 60 * 1000).toISOString().slice(0, 10) : null;
};
export async function analytics() {
  const [users, accounts, countsDoc, published, inReview, drafts, outbox, votes, extras] = await Promise.all([
    listUsers().catch(() => []),
    listAccounts().catch(() => []),
    getDoc(doc(db, 'catalog', '_counts')).catch(() => null),
    countOf(query(collection(db, 'content'), where('status', '==', 'published'))).catch(() => 0),
    countOf(query(collection(db, 'content'), where('status', '==', 'review'))).catch(() => 0),
    countOf(query(collection(db, 'content'), where('status', '==', 'draft'))).catch(() => 0),
    listOutbox().catch(() => []),
    countOf(collection(db, 'pollVotes')).catch(() => 0),
    getDoc(doc(db, 'catalog', 'population-extras')).catch(() => null),
  ]);
  // Region ids (IN-HR-REW) shown by name (Rewari), from the app's population regions.
  const regionNames = Object.fromEntries((extras?.exists() ? JSON.parse(extras.data().json).regions ?? [] : []).map(r => [r.id, r.name?.en ?? r.id]));
  const today = dayKey(new Date());
  const days = Array.from({ length: 30 }, (_, i) => dayKey(Date.now() - (29 - i) * 86_400_000));
  const perDay = Object.fromEntries(days.map(d => [d, 0]));
  const lang = { hi: 0, en: 0 };
  const regions = {};
  for (const u of users) {
    const d = dayKey(u.createdAt);
    if (d in perDay) perDay[d] += 1;
    if (u.language in lang) lang[u.language] += 1;
    if (u.region) regions[u.region] = (regions[u.region] ?? 0) + 1;
  }
  const weekAgo = days[23];
  const sections = countsDoc?.exists() ? JSON.parse(countsDoc.data().json) : {};
  const since30 = Date.now() - 30 * 86_400_000;
  return {
    users: {
      total: users.length,
      today: perDay[today] ?? 0,
      week: days.filter(d => d >= weekAgo).reduce((n, d) => n + perDay[d], 0),
      perDay: days.map(d => ({ day: d, count: perDay[d] })),
      lang,
      regions: Object.entries(regions).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([id, n]) => [regionNames[id] ?? id, n]),
    },
    accounts: {
      blocked: accounts.filter(a => a.status === 'blocked').length,
      added: accounts.filter(a => a.status === 'active').length,
      removed: accounts.filter(a => a.status === 'removed').length,
    },
    sections,
    content: { published, inReview, drafts },
    pushes30: outbox.filter(o => (o.createdAt?.toMillis?.() ?? 0) >= since30).length,
    votes,
  };
}

// ---------- App users ----------
export const listUsers = async () => rows(await getDocs(query(collection(db, 'users'), limit(2000))));

// Account status (Users page): blocked / removed / added in advance, keyed like the app does
// (app/src/services/account.js): sha256 of "yadusetu-account:" + the last 10 digits of the number.
export const phoneDigits = phone => String(phone ?? '').replace(/\D/g, '').slice(-10);
export async function accountKey(phone) {
  const digits = phoneDigits(phone);
  if (!/^[6-9]\d{9}$/.test(digits)) return null;
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`yadusetu-account:${digits}`));
  return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, '0')).join('');
}
export const listAccounts = async () => rows(await getDocs(query(collection(db, 'accountStatus'), limit(2000))));

// status: 'active' (added / unblocked) | 'blocked' | 'removed'. `label` and `phoneLast4` are for
// this page only; the app reads `json` (status, reason, removedAt, and the name of an added person).
export async function setAccountStatus({ phone, key: givenKey, status, reason = null, name = null, uid = null, label = null, phoneLast4 = null }) {
  const key = givenKey ?? (await accountKey(phone));
  if (!key) throw new Error('Enter a 10-digit Indian mobile number.');
  const ref = doc(db, 'accountStatus', key);
  const before = (await getDoc(ref)).data() ?? {};
  const removedAt = status === 'removed' ? new Date().toISOString() : null;
  const appView = { status, ...(reason ? { reason } : {}), ...(removedAt ? { removedAt } : {}), ...(status === 'active' && name ? { name } : {}) };
  await audited(`account.${status}`, `accountStatus/${key}`, (batch, auditId) => {
    batch.set(ref, {
      status,
      json: JSON.stringify(appView),
      label: label ?? name ?? before.label ?? null,
      phoneLast4: phoneLast4 ?? (phone ? phoneDigits(phone).slice(-4) : before.phoneLast4 ?? null),
      uid: uid ?? before.uid ?? null,
      authDeletedAt: status === 'removed' ? null : before.authDeletedAt ?? null,
      updatedBy: auth.currentUser.uid,
      updatedAt: serverTimestamp(),
      createdAt: before.createdAt ?? serverTimestamp(),
      auditId,
    });
    // Removing also deletes the online profile; the hourly job deletes the sign-in account.
    if (status === 'removed' && (uid ?? before.uid)) batch.delete(doc(db, 'users', uid ?? before.uid));
  }, typeof reason === 'object' && reason ? reason.en ?? '' : '');
  return key;
}
// ---------- Vishwa Yadav Parishad members (filled in the app's Parishad tab) ----------
// Someone joins as a member or applies for a post (role 'post'). The app only ever sends a post as
// 'pending'; masters and super admins confirm or turn it down here. Labels match the app.
export const POST_LEVELS = { village: 'Village', block: 'Block', district: 'District', state: 'State', national: 'National' };
export const POSTS = {
  president: 'President',
  vicePresident: 'Vice President',
  generalSecretary: 'General Secretary',
  secretary: 'Secretary',
  treasurer: 'Treasurer',
  orgSecretary: 'Organisation Secretary',
  mediaIncharge: 'Media In-charge',
  youthPresident: 'Youth Wing President',
  womenPresident: 'Women Wing President',
};
export const OCCUPATIONS = { student: 'Student', farmer: 'Farmer', job: 'Private job', business: 'Business', service: 'Govt. service', homemaker: 'Homemaker', other: 'Other' };
export const postLabel = m => (m.role === 'post' && m.post ? `${POST_LEVELS[m.postLevel] ?? m.postLevel} ${POSTS[m.post] ?? m.post}` : null);
export const listMembers = async () => rows(await getDocs(query(collection(db, 'members'), limit(5000))));

// One holder per post per area: posts/{slotId}, e.g. "president~district:haryana|rewari", held or
// offered. Same rules as the app (app/src/data/parishad.js) — keep both in step. A slot that exists
// cannot be created again (Firestore rules), so a post never gets two holders.
// Letters and digits only, so "Kosli." and "kosli" are the same area.
const norm = value => String(value ?? '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
export function postArea(member, level) {
  const parts = { national: [], state: [member.state], district: [member.state, member.district], block: [member.state, member.district, member.block], village: [member.state, member.district, member.village] }[level];
  if (!parts || parts.some(p => !norm(p))) return null;
  return { key: `${level}:${parts.length ? parts.map(norm).join('|') : 'india'}`, label: parts.length ? [...parts].reverse().map(p => String(p).trim()).join(', ') : 'India' };
}
export function postSlotId(member, level, post) {
  const area = postArea(member, level);
  return area ? `${post}~${area.key}`.replace(/\//g, '-') : null;
}
export const listPosts = async () => rows(await getDocs(query(collection(db, 'posts'), limit(5000))));

const slotData = (member, level, post, status, auditId) => {
  const area = postArea(member, level);
  return { status, uid: member.id, memberId: member.memberId ?? '', name: member.name ?? '', level, post, areaKey: area.key, areaLabel: area.label, at: serverTimestamp(), auditId };
};
async function freeSlot(member, level, post) {
  const slot = postSlotId(member, level, post);
  if (!slot) throw new Error(level === 'block' ? 'This member has no block in their address.' : level === 'village' ? 'This member has no village in their address.' : 'The address is incomplete for this level.');
  const existing = await getDoc(doc(db, 'posts', slot));
  if (existing.exists() && existing.data().uid !== member.id) {
    const e = existing.data();
    throw new Error(`${POST_LEVELS[level]} ${POSTS[post]} for ${postArea(member, level).label} is already ${e.status === 'offered' ? 'offered to' : 'held by'} ${e.name || 'another member'}.`);
  }
  return slot;
}

// Confirm the post asked for: reserves the slot and makes the member its holder.
export async function approvePost(member) {
  const slot = await freeSlot(member, member.postLevel, member.post);
  return audited('member.post.approved', `members/${member.id}`, (batch, auditId) => {
    batch.set(doc(db, 'posts', slot), slotData(member, member.postLevel, member.post, 'held', auditId));
    batch.update(doc(db, 'members', member.id), { postStatus: 'approved', postSlot: slot, reviewedBy: auth.currentUser.uid, reviewedAt: serverTimestamp(), auditId });
  }, `${member.name ?? ''}: ${postLabel(member) ?? ''}`);
}
export const rejectPost = member =>
  audited('member.post.rejected', `members/${member.id}`, (batch, auditId) =>
    batch.update(doc(db, 'members', member.id), { postStatus: 'rejected', reviewedBy: auth.currentUser.uid, reviewedAt: serverTimestamp(), auditId }),
    `${member.name ?? ''}: ${postLabel(member) ?? ''}`,
  );
// Offer a different post instead: the slot is reserved for them until they accept or decline in the
// app (respondToPostOffer Cloud Function).
export async function offerPost(member, level, post) {
  const slot = await freeSlot(member, level, post);
  return audited('member.post.offered', `members/${member.id}`, (batch, auditId) => {
    batch.set(doc(db, 'posts', slot), slotData(member, level, post, 'offered', auditId));
    batch.update(doc(db, 'members', member.id), { postStatus: 'offered', offerLevel: level, offerPost: post, offerSlot: slot, reviewedBy: auth.currentUser.uid, reviewedAt: serverTimestamp(), auditId });
  }, `${member.name ?? ''}: offered ${POST_LEVELS[level]} ${POSTS[post]} instead of ${postLabel(member) ?? ''}`);
}
export const withdrawOffer = member =>
  audited('member.offer.withdrawn', `members/${member.id}`, (batch, auditId) => {
    if (member.offerSlot) batch.delete(doc(db, 'posts', member.offerSlot));
    batch.update(doc(db, 'members', member.id), { postStatus: 'pending', offerLevel: '', offerPost: '', offerSlot: '', auditId });
  }, member.name ?? '');
// Take someone off their post: the slot opens for others, they stay a member.
export const removeFromPost = member =>
  audited('member.post.removed', `members/${member.id}`, (batch, auditId) => {
    if (member.postSlot) batch.delete(doc(db, 'posts', member.postSlot));
    batch.update(doc(db, 'members', member.id), { role: 'member', post: '', postLevel: '', postStatus: '', postSlot: '', auditId });
  }, `${member.name ?? ''}: ${postLabel(member) ?? ''}`);
export const removeMember = member =>
  audited('member.remove', `members/${member.id}`, batch => {
    for (const slot of [member.postSlot, member.offerSlot]) if (slot) batch.delete(doc(db, 'posts', slot));
    batch.delete(doc(db, 'members', member.id));
  }, member.name ?? '');

export const deleteAccountEntry = key => audited('account.forget', `accountStatus/${key}`, batch => batch.delete(doc(db, 'accountStatus', key)));

// ---------- Population figures (Phase 8): every figure has a type, year and source ----------
export const FIGURE_TYPES = ['official', 'estimate', 'appUsers'];
export const APP_USER_THRESHOLD = 50;
export const listFigures = async () => rows(await getDocs(collection(db, 'populationFigures')));
export const saveFigure = (figure, status = 'published') =>
  audited(`population.${status}`, `populationFigures/${figure.id}`, (batch, auditId) =>
    batch.set(doc(db, 'populationFigures', figure.id), { regionId: figure.regionId, type: figure.type, status, json: JSON.stringify(figure), updatedBy: auth.currentUser.uid, updatedAt: serverTimestamp(), auditId }),
  );

// What publishModule('population') adds on top of the app's bundled figures and regions.
async function populationExtras() {
  const [figures, villages] = await Promise.all([listFigures(), listVillages()]);
  const parse = f => JSON.parse(f.json);
  return {
    villages: villages.filter(v => v.status === 'published').map(appVillage),
    figures: figures.filter(f => f.status === 'published').map(parse),
    removedFigureIds: figures.filter(f => f.status === 'removed').map(f => f.id),
    regions: figures.filter(f => f.status === 'published').map(parse).map(f => f.newRegion).filter(Boolean),
  };
}

// Counts users who chose to share their region and stores one "app users" figure per region.
// Someone who chose a district also counts for its state and country (regions' parentId chain;
// "world" is left out). Counts under the threshold are stored as 0 so a small district never shows
// how many people use the app.
export function countByRegion(users, regions = [], threshold = APP_USER_THRESHOLD) {
  const parent = new Map(regions.map(r => [r.id, r.parentId]));
  const counts = {};
  for (const user of users) {
    const seen = new Set();
    for (let id = user.region; id && id !== 'world' && !seen.has(id); id = parent.get(id)) {
      seen.add(id);
      counts[id] = (counts[id] ?? 0) + 1;
    }
  }
  return Object.entries(counts).map(([regionId, count]) => ({ regionId, count: count >= threshold ? count : 0, belowThreshold: count < threshold }));
}
// Regions counted before but with nobody now (people turned sharing off) go back to "fewer than".
export function staleAppFigures(figures, counted) {
  const now = new Set(counted.map(c => c.regionId));
  return figures.filter(f => f.type === 'appUsers' && f.status === 'published' && !now.has(f.regionId)).map(f => ({ regionId: f.regionId, count: 0, belowThreshold: true }));
}
export async function recalculateAppUsers(regions = []) {
  const [users, figures] = await Promise.all([listUsers(), listFigures()]);
  const fresh = countByRegion(users, regions);
  const counted = [...fresh, ...staleAppFigures(figures, fresh)];
  const year = String(new Date().getFullYear());
  const asOf = new Date().toISOString().slice(0, 10);
  for (const { regionId, count } of counted) {
    await saveFigure({ id: `pf-app-${regionId}`, regionId, type: 'appUsers', count, year, asOf, scope: { en: 'YaduSetu users who shared their region', hi: 'क्षेत्र साझा करने वाले YaduSetu उपयोगकर्ता' }, source: { en: `YaduSetu app, ${asOf}`, hi: `YaduSetu ऐप, ${asOf}` } });
  }
  return counted;
}

// ---------- Gaushala re-verification (Phase 9: re-check every 12 months) ----------
export const REVERIFY_DAYS = 365;
// Verified gaushalas whose 12 months are up (or within 30 days): bundled dates plus published re-checks.
async function gaushalaDue() {
  const [catalog, overrides] = await Promise.all([getCatalog('gaushala'), getDocs(query(collection(db, 'content'), where('module', '==', 'gaushala'), where('status', '==', 'published'), limit(1000)))]);
  const latest = new Map(catalog.rows.filter(r => r.verifiedOn).map(r => [r.id, r.verifiedOn]));
  overrides.docs.forEach(d => {
    const on = JSON.parse(d.data().json).verification?.on;
    if (on) latest.set(d.id, on);
  });
  return [...latest.values()].filter(on => verificationState(on) !== 'ok').length;
}
export function verificationState(verifiedOn, now = new Date()) {
  if (!verifiedOn) return 'never';
  const age = (now - new Date(verifiedOn)) / 86_400_000;
  return age > REVERIFY_DAYS ? 'due' : age > REVERIFY_DAYS - 30 ? 'soon' : 'ok';
}

// ---------- Polls and quizzes (shown on the app's Home, results published back to it) ----------
// The poll itself lives in config/home (no extra read for phones). Each phone casts one vote:
// pollVotes/{pollId}__{deviceId}, create-only in the security rules. Counts use Firestore's
// aggregation queries, which cost one read per 1,000 votes.
export async function countVotes(poll) {
  const { getCountFromServer } = await import('firebase/firestore');
  const counts = await Promise.all(
    poll.options.map((_, index) => getCountFromServer(query(collection(db, 'pollVotes'), where('pollId', '==', poll.id), where('option', '==', index))).then(r => r.data().count)),
  );
  return { counts, total: counts.reduce((a, b) => a + b, 0), countedAt: new Date().toISOString() };
}

export const listAdmins = async () => rows(await getDocs(collection(db, 'admins')));
export const saveAdmin = (uid, data) => audited('admin.save', `admins/${uid}`, (batch, auditId) => batch.set(doc(db, 'admins', uid), { ...data, auditId }));
export const removeAdmin = uid => audited('admin.remove', `admins/${uid}`, batch => batch.delete(doc(db, 'admins', uid)));

export const listAudit = async () => rows(await getDocs(query(collection(db, 'auditLogs'), orderBy('at', 'desc'), limit(150))));

// Hides an app item (bundled or published) from the next publish of its module.
// The last content is kept (previousJson) so a removed item can be restored.
export async function hideItem(id, module, note) {
  const snap = await getDoc(doc(db, 'content', id));
  const before = snap.exists() ? snap.data() : null;
  const previousJson = before?.json && !JSON.parse(before.json).type?.startsWith('hidden') ? before.json : before?.previousJson ?? null;
  await audited('content.removed', `content/${id}`, (batch, auditId) =>
    batch.set(doc(db, 'content', id), { module, status: 'removed', title: before?.title ?? id, json: JSON.stringify({ id, module, type: 'hidden' }), previousJson, authorUid: before?.authorUid ?? auth.currentUser.uid, updatedBy: auth.currentUser.uid, updatedAt: serverTimestamp(), auditId }),
  note);
}

// ---------- Posts and Live (app: Updates tab → Posts) ----------
// updates/posts = { items: [post], extras: { live }, updatedAt }. The app reads it like any module
// ('posts'), so open apps pick up a change through updates/_index within a few minutes, and at
// once when the app is opened or the Updates tab is pulled down.
//   post  { id, module: 'posts', type: 'post', text: { en, hi }, images: [https], youtubeId, date }
//   live  { youtubeId, title: { en, hi }, startedAt } while a live stream is on, else null
// Videos and live streams stay on YouTube (free to watch for any number of people); only photos
// are stored in Firebase Storage, shrunk first (uploadHomeImage).
export const MAX_POSTS = 60;

// The 11-character video id from any YouTube address (watch, youtu.be, live, shorts, embed).
export function youtubeId(text) {
  const value = String(text ?? '').trim();
  if (/^[\w-]{11}$/.test(value)) return value;
  const match = value.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|live\/|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/);
  return match ? match[1] : null;
}

export async function getPostsDoc() {
  const snap = await getDoc(doc(db, 'updates', 'posts'));
  const value = snap.exists() ? JSON.parse(snap.data().json) : {};
  return { items: value.items ?? [], live: value.extras?.live ?? null, updatedAt: value.updatedAt ?? null };
}

async function writePosts({ items, live }, action, note, inboxEntry) {
  const updatedAt = new Date().toISOString();
  const json = JSON.stringify({ items: items.slice(0, MAX_POSTS), extras: { live: live ?? null }, updatedAt });
  if (json.length > PART) throw new Error('Too many posts with long text. Remove a few old posts first.');
  let inbox = null;
  if (inboxEntry) {
    const snap = await getDoc(doc(db, 'updates', 'notifications'));
    const old = snap.exists() ? JSON.parse(snap.data().json).items ?? [] : [];
    inbox = [{ ...inboxEntry, sentAt: updatedAt }, ...old.filter(n => n.id !== inboxEntry.id)].slice(0, INBOX_SIZE);
  }
  await audited(action, 'updates/posts', (batch, auditId) => {
    batch.set(doc(db, 'updates', 'posts'), { json, auditId });
    const index = { posts: updatedAt, auditId };
    if (inbox) {
      batch.set(doc(db, 'updates', 'notifications'), { json: JSON.stringify({ items: inbox, updatedAt }), auditId });
      index._notifications = updatedAt;
    }
    batch.set(doc(db, 'updates', '_index'), index, { merge: true });
  }, note);
}

// Adds a new post at the top, or replaces the one with the same id.
export async function savePost(post) {
  const latest = await getPostsDoc();
  const exists = latest.items.some(p => p.id === post.id);
  const items = exists ? latest.items.map(p => (p.id === post.id ? post : p)) : [post, ...latest.items];
  await writePosts({ items, live: latest.live }, exists ? 'post.update' : 'post.publish', post.text?.en?.slice(0, 80) ?? '');
}

export async function removePost(id) {
  const latest = await getPostsDoc();
  await writePosts({ items: latest.items.filter(p => p.id !== id), live: latest.live }, 'post.remove', id);
}

// Going live puts a red LIVE banner in the app and a line in its notification inbox (no daily limit).
export async function startLive({ youtubeId: id, title }) {
  const latest = await getPostsDoc();
  const live = { youtubeId: id, title, startedAt: new Date().toISOString() };
  const entry = {
    id: `live-${id}`,
    topic: 'live',
    title: { en: `🔴 Live now: ${title.en}`, hi: `🔴 अभी लाइव: ${title.hi}` },
    body: { en: 'Tap to watch in the YaduSetu app.', hi: 'YaduSetu ऐप में देखने के लिए टैप करें।' },
    link: { tab: 'posts' },
  };
  await writePosts({ items: latest.items, live }, 'live.start', title.en, entry);
  return live;
}

// Ending removes the banner; `keepAsPost` adds the recording to Posts.
export async function endLive({ keepAsPost }) {
  const latest = await getPostsDoc();
  const live = latest.live;
  const items = keepAsPost && live
    ? [{ id: `p${Date.now().toString(36)}`, module: 'posts', type: 'post', text: live.title, images: [], youtubeId: live.youtubeId, wasLive: true, date: new Date().toISOString() }, ...latest.items]
    : latest.items;
  await writePosts({ items, live: null }, 'live.end', live?.title?.en ?? '');
}

// ---------- Yadav villages (villages/{id}) ----------
// Villages where Yadav families live, with state, district, tehsil and the Yadav share as the
// source gives it (owner's request, 6 Dec 2026). Handlers add and edit; publishing the population
// module sends the published ones to phones (extras.villages). The id comes from state, district
// and village, so importing the same village again updates it instead of adding a copy.
export const slugPart = text => String(text ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const villageId = v => `vil-${slugPart(v.state)}-${slugPart(v.district)}-${slugPart(v.tehsil)}-${slugPart(v.name?.en)}`.replace(/-+/g, '-').slice(0, 140);
export const appVillage = v => ({ id: v.id, name: { en: v.name?.en ?? '', hi: v.name?.hi ?? '' }, state: v.state, district: v.district, tehsil: v.tehsil ?? '', share: v.share ?? null, source: v.source ?? '' });

export function villageProblems(v, states = []) {
  const p = [];
  if (!v.name?.en?.trim()) p.push('Village name in English');
  if (!v.state?.trim()) p.push('State');
  else if (states.length && !states.includes(v.state)) p.push(`State "${v.state}" is not in the list`);
  if (!v.district?.trim()) p.push('District');
  if (v.share !== null && v.share !== undefined && v.share !== '' && !(Number(v.share) > 0 && Number(v.share) <= 100)) p.push('Yadav share must be 1 to 100 (or empty when not known)');
  if (!v.source?.trim()) p.push('Source (who or which record gave the share)');
  return p;
}

export const listVillages = async () => rows(await getDocs(collection(db, 'villages')));

// Saves one or many villages; a batch holds at most 400 of them plus its audit entry.
export async function saveVillages(list, note = '') {
  for (let i = 0; i < list.length; i += 400) {
    const part = list.slice(i, i + 400);
    await audited(part.length === 1 ? 'village.save' : 'village.import', part.length === 1 ? `villages/${part[0].id}` : `villages (${part.length})`, (batch, auditId) => {
      part.forEach(v => {
        const share = v.share === '' || v.share === null || v.share === undefined ? null : Math.round(Number(v.share));
        batch.set(doc(db, 'villages', v.id), { ...appVillage({ ...v, share }), note: v.note ?? '', status: v.status ?? 'published', updatedBy: auth.currentUser.uid, updatedAt: serverTimestamp(), auditId });
      });
    }, note);
  }
}
export const setVillageStatus = (id, status) => audited(`village.${status}`, `villages/${id}`, (batch, auditId) => batch.update(doc(db, 'villages', id), { status, auditId }));
export const removeVillage = id => audited('village.remove', `villages/${id}`, batch => batch.delete(doc(db, 'villages', id)));

// CSV with a header row; quoted cells may hold commas, quotes ("") and line breaks.
export function parseCsv(text) {
  const out = [];
  let row = [];
  let cell = '';
  let quoted = false;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') { cell += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i += 1;
      row.push(cell); cell = '';
      if (row.some(c => c.trim())) out.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some(c => c.trim())) out.push(row);
  return out;
}

// ---------- Daily quiz (quizQuestions/{id}; functions/quiz.js in the yadusetu repo) ----------
export const newQuizId = () => `q-${doc(collection(db, 'quizQuestions')).id}`;
export function quizProblems(v) {
  const p = [];
  if (!v.q?.en?.trim() || !v.q?.hi?.trim()) p.push('Question in Hindi and English');
  const options = v.options ?? [];
  if (options.length !== 4 || options.some(o => !o?.en?.trim() || !o?.hi?.trim())) p.push('All 4 options in Hindi and English');
  else if (new Set(options.map(o => o.en.trim().toLowerCase())).size < 4) p.push('Two options are the same');
  if (!v.source?.trim()) p.push('Source');
  return p;
}
export const listQuizQuestions = async () => rows(await getDocs(collection(db, 'quizQuestions')));
export const saveQuizQuestions = (list, note = '') =>
  audited(list.length === 1 ? 'quiz.save' : 'quiz.import', list.length === 1 ? `quizQuestions/${list[0].id}` : `quizQuestions (${list.length})`, (batch, auditId) => {
    list.forEach(({ id, q, options, answer, fact, source, itemId, topic, status, usedOn }) =>
      batch.set(doc(db, 'quizQuestions', id), { q, options, answer, fact: fact?.en || fact?.hi ? fact : null, source: source ?? '', itemId: itemId ?? '', topic: topic ?? '', status, usedOn: usedOn ?? null, updatedBy: auth.currentUser.uid, updatedAt: serverTimestamp(), auditId }),
    );
  }, note);
export async function setQuizStatus(ids, status) {
  for (let i = 0; i < ids.length; i += 400) {
    const part = ids.slice(i, i + 400);
    await audited(`quiz.${status}`, part.length === 1 ? `quizQuestions/${part[0]}` : `quizQuestions (${part.length})`, (batch, auditId) => part.forEach(id => batch.update(doc(db, 'quizQuestions', id), { status, auditId })));
  }
}
export const removeQuizQuestion = id => audited('quiz.remove', `quizQuestions/${id}`, batch => batch.delete(doc(db, 'quizQuestions', id)));
export const listChampions = async () => rows(await getDocs(query(collection(db, 'quizChampions'), orderBy('date', 'desc'), limit(1))));
