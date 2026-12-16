// Turns the editor's form into the item shape the Android app renders (same fields as the app's
// bundled data in app/src/data), plus the source records it cites. Used when publishing.
export const TYPES = {
  article: { label: 'Article (history, culture, seva…)', modules: ['history', 'culture', 'seva', 'ahirRegiment', 'achievements'] },
  personality: { label: 'Person', modules: ['personalities'] },
  news: { label: 'News (summary + link)', modules: ['news'] },
  event: { label: 'Event', modules: ['events'] },
};
export const EVIDENCE = { tradition: 'Tradition', record: 'Official record', scholarly: "Historian's view", epic: 'Epic narrative' };

const nonEmpty = b => b && (b.en?.trim() || b.hi?.trim());
const fill = b => ({ en: b?.en?.trim() || b?.hi?.trim() || '', hi: b?.hi?.trim() || b?.en?.trim() || '' });

const PHONE = /^\+?[0-9 -]{8,15}$/;
const fmt = (iso, locale) => new Date(`${iso}T00:00:00`).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });

// Gaushala re-verification (Phase 9): only the verification and contacts of a bundled listing change.
function verificationChecks(form) {
  const v = form.verification ?? {};
  const c = form.contacts ?? {};
  return [
    ['Verification date (not in the future)', Boolean(v.on) && v.on <= new Date().toISOString().slice(0, 10)],
    ['Registration or address checked', Boolean(v.registration || v.address)],
    ['Phone numbers look right (or empty)', [c.phone, c.whatsapp].every(n => !n || PHONE.test(n))],
    ['Website starts with https:// (or empty)', !c.website || /^https:\/\/\S+$/.test(c.website)],
    ['Contacts only after the phone was checked', !(c.phone || c.whatsapp) || Boolean(v.phone)],
    ['Photos only with the gaushala\'s permission (or none)', !(form.photos ?? []).length || Boolean(v.photos)],
    ['Every photo has a caption', (form.photos ?? []).every(ph => ph.caption?.trim())],
  ];
}

// Checks for an app item edited as a whole (any type) and for a module's categories.
function rawChecks(form) {
  const item = form.item ?? {};
  const name = item.title ?? item.name;
  const images = [];
  const walk = v => {
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') {
      if (typeof v.uri === 'string') images.push(v);
      Object.values(v).forEach(walk);
    }
  };
  walk(item);
  return [
    ['Id: lowercase letters, numbers and dashes', /^[a-z0-9][a-z0-9-]*$/.test(item.id ?? '')],
    ['Title or name in Hindi and English', Boolean(name?.en?.trim() && name?.hi?.trim())],
    ['Every new image is https', images.every(i => /^https:\/\/\S+$/.test(i.uri))],
    ['Every new image has credit and licence', images.every(i => i.credit?.trim() && i.licence?.trim())],
  ];
}
const metaChecks = form => [
  ['Every category has a key', (form.categories ?? []).every(c => /^[a-zA-Z0-9-]+$/.test(c.key ?? ''))],
  ['Category keys are unique', new Set((form.categories ?? []).map(c => c.key)).size === (form.categories ?? []).length],
  ['Every category has Hindi and English names', (form.categories ?? []).every(c => c.label?.en?.trim() && c.label?.hi?.trim())],
];

export function checklist(form) {
  if (form.raw) return rawChecks(form);
  if (form.type === 'moduleMeta') return metaChecks(form);
  if (form.type === 'gaushalaVerification') return verificationChecks(form);
  const checks = [
    ['Title in Hindi and English', Boolean(form.title?.en?.trim() && form.title?.hi?.trim())],
    ['At least one source with a link', (form.sources ?? []).some(s => s.title?.trim() && /^https?:\/\//.test(s.url ?? ''))],
    ['Evidence label chosen', form.type !== 'article' || Boolean(form.evidence)],
    ['Body has at least one paragraph', (form.body ?? []).some(nonEmpty)],
    ['Image has credit and licence (or no image)', !form.image?.uri || Boolean(form.image.credit?.trim() && form.image.licence?.trim())],
  ];
  if (form.type === 'personality') {
    checks.push(['Community stated by a cited source (or left untagged)', !form.identityTagged || Boolean(form.identitySourceIndex !== '' && form.sources?.[form.identitySourceIndex])]);
  }
  if (form.type === 'news') checks.push(['Original article link', /^https?:\/\//.test(form.originalUrl ?? '')]);
  if (form.type === 'event') checks.push(['Event date', Boolean(form.eventDate)]);
  return checks;
}

// The app turns 'upcoming' into 'completed' by itself once the day is over (India time), so the
// panel stores only what a date cannot tell: postponed or cancelled. (It used to store 'past' for
// a date already gone, which the app had no label for.)
export const EVENT_STATUSES = { upcoming: 'Scheduled (shows Upcoming, then Completed after the day)', postponed: 'Postponed', cancelled: 'Cancelled' };
export const eventStatusOf = form => (form.eventStatus === 'postponed' || form.eventStatus === 'cancelled' ? form.eventStatus : 'upcoming');

// What the app shows for an event today, the same rule as the app's utils/eventStatus.js: after
// its last day (India time) an upcoming event is completed; postponed and cancelled stay.
const IST_DAY = ms => Math.floor((ms + 330 * 60 * 1000) / 86400000);
// A yearly event (event.repeat === 'yearly', same date each year) is never completed: the app shows
// its next date (app utils/eventStatus.js currentOccurrence).
export function eventWhen(event, now = new Date()) {
  const raw = event?.status ?? 'upcoming';
  if (raw === 'postponed' || raw === 'cancelled' || raw === 'completed') return raw;
  if (event?.repeat === 'yearly') return 'upcoming';
  const last = Date.parse(event?.end ?? event?.start ?? '');
  if (Number.isNaN(last)) return 'upcoming';
  return IST_DAY(last) < IST_DAY(now.getTime()) ? 'completed' : 'upcoming';
}
export const EVENT_WHEN = { upcoming: 'Upcoming', completed: 'Completed', postponed: 'Postponed', cancelled: 'Cancelled' };

export function toAppItem(form) {
  if (form.raw) {
    const sources = (form.sources ?? []).filter(s => s.url);
    const item = { ...form.item, module: form.module, verified: form.item.verified ?? true };
    return { item: sources.length ? { ...item, sourceIds: [...new Set([...(item.sourceIds ?? []), ...sources.map(s => s.id)])] } : item, sources };
  }
  if (form.type === 'gaushalaVerification') {
    const v = form.verification;
    const clean = n => (n ? String(n).replace(/[ -]/g, '') : null);
    // A partial item: the app merges it onto the bundled listing with the same id.
    const item = {
      id: form.id,
      module: 'gaushala',
      verified: true,
      verification: { on: v.on, at: { en: fmt(v.on, 'en-IN'), hi: fmt(v.on, 'hi-IN') }, registration: Boolean(v.registration), phone: Boolean(v.phone), address: Boolean(v.address), photos: Boolean(v.photos) },
      contacts: { phone: clean(form.contacts?.phone), whatsapp: clean(form.contacts?.whatsapp), website: form.contacts?.website || null },
    };
    // Photos the gaushala allowed: the first is the top picture, all of them are in the gallery.
    const credit = `Photo: ${form.title?.en ?? 'the gaushala'}, with permission`;
    const creditHi = `फ़ोटो: ${form.title?.hi || form.title?.en || 'गौशाला'}, अनुमति से`;
    const photos = v.photos ? (form.photos ?? []).filter(ph => ph.uri) : [];
    item.photos = photos.map(ph => ({ uri: ph.uri, caption: { en: ph.caption.trim(), hi: ph.caption.trim() }, credit: { en: credit, hi: creditHi } }));
    item.image = photos.length ? { uri: photos[0].uri, credit, licence: 'With permission', page: photos[0].uri } : null;
    return { item, sources: [] };
  }
  const sources = (form.sources ?? [])
    .filter(s => s.title?.trim() && s.url?.trim())
    .map((s, i) => ({ id: `adm-${form.id}-${i}`, kind: s.kind || 'web', title: { en: s.title, hi: s.title }, publisher: s.publisher || '', year: s.year || 'Online', url: s.url }));
  const body = (form.body ?? []).filter(nonEmpty).map(fill);
  const common = { id: form.id, module: form.module, category: form.category || undefined, tone: 'warm', minutes: Math.max(1, Math.round(body.reduce((n, p) => n + p.en.length, 0) / 1100)), sourceIds: sources.map(s => s.id), relatedIds: [], verified: true };
  const image = form.image?.uri ? { uri: form.image.uri, credit: form.image.credit, licence: form.image.licence, page: form.image.page || form.image.uri, isIllustration: Boolean(form.image.isIllustration) } : undefined;
  let item;
  if (form.type === 'personality') {
    item = { ...common, type: 'personality', status: form.status || null, name: fill(form.title), role: fill(form.summary), bio: body, photo: image ?? null, identitySourceId: form.identityTagged ? sources[form.identitySourceIndex]?.id ?? null : null, knownFor: [], career: [], awards: [], officialLinks: [] };
  } else if (form.type === 'news') {
    item = { ...common, type: 'news', icon: 'news', title: fill(form.title), summary: fill(form.summary), time: fill(form.time), body, original: { publisher: form.originalPublisher || '', title: form.title?.en || '', url: form.originalUrl, publishedAt: fill(form.time), addedAt: { en: new Date().toDateString(), hi: new Date().toDateString() } } };
  } else if (form.type === 'event') {
    item = { ...common, type: 'event', icon: 'calendar', title: fill(form.title), summary: fill(form.summary), body, event: { start: form.eventDate, ...(form.eventRepeat ? { repeat: 'yearly' } : {}), status: eventStatusOf(form), venue: fill(form.venue), organiser: fill(form.organiser), query: form.venue?.en || '' } };
  } else {
    item = { ...common, type: 'article', icon: 'scroll', era: 'modern', evidence: form.evidence, title: fill(form.title), summary: fill(form.summary), body, image };
  }
  return { item, sources };
}
