// All Firestore reads and writes of the panel. Every write goes in a batch with an auditLogs
// entry, because the security rules (firebase/firestore.rules) reject unaudited writes.
import { collection, doc, getDoc, getDocs, limit, orderBy, query, serverTimestamp, where, writeBatch } from 'firebase/firestore';
import { auth, db } from './firebase';
import { toAppItem } from './appItem';

export const MODULES = ['history', 'personalities', 'ahirRegiment', 'population', 'gaushala', 'culture', 'achievements', 'seva', 'events', 'news'];
export const ROLES = ['super', 'reviewer', 'editor', 'moderator', 'viewer'];
export const can = {
  edit: role => ['super', 'reviewer', 'editor'].includes(role),
  publish: role => ['super', 'reviewer'].includes(role),
  moderate: role => ['super', 'reviewer', 'moderator'].includes(role),
  super: role => role === 'super',
};

const rows = snap => snap.docs.map(d => ({ id: d.id, ...d.data() }));

// Runs `write(batch, auditId)` together with the audit entry describing it.
async function audited(action, target, write, note = '') {
  const batch = writeBatch(db);
  const auditRef = doc(collection(db, 'auditLogs'));
  batch.set(auditRef, { actorUid: auth.currentUser.uid, actorName: auth.currentUser.displayName ?? auth.currentUser.email, action, target, note, at: serverTimestamp() });
  await write(batch, auditRef.id);
  await batch.commit();
}

export async function getAdmin(uid) {
  const snap = await getDoc(doc(db, 'admins', uid));
  return snap.exists() ? snap.data() : null;
}

export async function counts() {
  const [reports, queue, review] = await Promise.all([
    getDocs(query(collection(db, 'reports'), where('status', '==', 'open'), limit(500))),
    getDocs(query(collection(db, 'reviewQueue'), where('status', '==', 'open'), limit(500))),
    getDocs(query(collection(db, 'content'), where('status', '==', 'review'), limit(500))),
  ]);
  const removals = reports.docs.filter(d => d.data().mode === 'removal').length;
  const [broadcast, gaushala] = await Promise.all([getDoc(doc(db, 'outbox', istDayKey())).catch(() => null), gaushalaDue().catch(() => null)]);
  return { reports: reports.size, removals, queue: queue.size, review: review.size, broadcastUsed: Boolean(broadcast?.exists()), gaushalaDue: gaushala };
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
  return publishModule(item.module, `Approved ${item.id}`);
}
export const returnToAuthor = (item, note) => saveContent(item, 'draft', { note });

// Rebuilds updates/{module} from every published (and removed) content document of that module.
// The app reads that one document; large modules are split into parts below Firestore's 1 MiB limit.
const PART = 900_000;
export async function publishModule(module, note) {
  const docs = rows(await getDocs(query(collection(db, 'content'), where('module', '==', module), where('status', 'in', ['published', 'removed']))));
  const built = docs.filter(d => d.status === 'published').map(d => toAppItem(JSON.parse(d.json)));
  const items = built.map(b => b.item);
  const sources = Object.fromEntries(built.flatMap(b => b.sources).map(src => [src.id, src]));
  const removedIds = docs.filter(d => d.status === 'removed').map(d => d.id);
  const updatedAt = new Date().toISOString();
  const extras = module === 'population' ? await populationExtras() : undefined;
  const json = JSON.stringify({ items, sources, removedIds, updatedAt, ...(extras ? { extras } : {}) });
  await audited('publish', `updates/${module}`, (batch, auditId) => {
    // Open apps compare this index every few minutes and re-read only the modules that changed.
    batch.set(doc(db, 'updates', '_index'), { [module]: updatedAt, auditId }, { merge: true });
    if (json.length <= PART) {
      batch.set(doc(db, 'updates', module), { json, auditId });
      return;
    }
    const parts = Math.ceil(json.length / PART);
    for (let i = 0; i < parts; i += 1) {
      batch.set(doc(db, 'updates', `${module}-p${i}`), { json: json.slice(i * PART, (i + 1) * PART), auditId });
    }
    batch.set(doc(db, 'updates', module), { parts, auditId });
  }, note);
  return { items: items.length, removed: removedIds.length };
}

// ---------- Review queue (scheduled discovery) ----------
export const listQueue = async () => rows(await getDocs(query(collection(db, 'reviewQueue'), where('status', '==', 'open'), orderBy('foundAt', 'desc'), limit(200))));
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
export async function getHomeConfig() {
  const snap = await getDoc(doc(db, 'config', 'home'));
  return snap.exists() ? JSON.parse(snap.data().json) : {};
}
export const saveHomeConfig = home => audited('home.update', 'config/home', (batch, auditId) => batch.set(doc(db, 'config', 'home'), { json: JSON.stringify(home), auditId }));

// ---------- Push notifications ----------
// One broadcast per India day: the outbox document id is the IST day number and the security
// rules only allow creating that id, so a second broadcast the same day is refused.
export const PUSH_TOPICS = ['news', 'events', 'regiment', 'onThisDay', 'app'];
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

// ---------- App users ----------
export const listUsers = async () => rows(await getDocs(query(collection(db, 'users'), limit(2000))));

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
  const figures = await listFigures();
  const parse = f => JSON.parse(f.json);
  return {
    figures: figures.filter(f => f.status === 'published').map(parse),
    removedFigureIds: figures.filter(f => f.status === 'removed').map(f => f.id),
    regions: figures.filter(f => f.status === 'published').map(parse).map(f => f.newRegion).filter(Boolean),
  };
}

// Counts users who chose to share their region and stores one "app users" figure per region.
// Counts under the threshold are stored as 0 so a small district never shows how many people use the app.
export function countByRegion(users, threshold = APP_USER_THRESHOLD) {
  const counts = {};
  for (const user of users) if (user.region) counts[user.region] = (counts[user.region] ?? 0) + 1;
  return Object.entries(counts).map(([regionId, count]) => ({ regionId, count: count >= threshold ? count : 0, belowThreshold: count < threshold }));
}
export async function recalculateAppUsers() {
  const counted = countByRegion(await listUsers());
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
export async function hideItem(id, module, note) {
  await audited('content.removed', `content/${id}`, (batch, auditId) =>
    batch.set(doc(db, 'content', id), { module, status: 'removed', title: id, json: JSON.stringify({ id, module, type: 'hidden' }), authorUid: auth.currentUser.uid, updatedBy: auth.currentUser.uid, updatedAt: serverTimestamp(), auditId }),
  note);
}
