// Word-level difference between two texts (longest common subsequence), for the review page.
// Texts here are short (titles, summaries, paragraphs), so the O(n·m) table is fine; very long
// inputs fall back to "whole text replaced".
const MAX_CELLS = 400_000;

export function diffWords(before = '', after = '') {
  const a = String(before ?? '').split(/(\s+)/).filter(Boolean);
  const b = String(after ?? '').split(/(\s+)/).filter(Boolean);
  if (a.join('') === b.join('')) return [{ op: 'same', text: b.join('') }];
  if (a.length * b.length > MAX_CELLS) return [{ op: 'del', text: a.join('') }, { op: 'add', text: b.join('') }].filter(p => p.text);
  const table = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  const parts = [];
  const push = (op, text) => {
    const last = parts[parts.length - 1];
    if (last && last.op === op) last.text += text;
    else parts.push({ op, text });
  };
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      push('same', a[i]);
      i += 1;
      j += 1;
    } else if (table[i + 1][j] >= table[i][j + 1]) {
      push('del', a[i]);
      i += 1;
    } else {
      push('add', b[j]);
      j += 1;
    }
  }
  while (i < a.length) push('del', a[i++]);
  while (j < b.length) push('add', b[j++]);
  return parts;
}

// Flattens an editor form into labelled text fields so two versions can be compared field by field.
// Every text in an item, by its path ("body 2 · en"), for items edited as a whole.
export function flatten(value, path = '', out = {}) {
  if (Array.isArray(value)) value.forEach((v, i) => flatten(v, path ? `${path} ${i + 1}` : String(i + 1), out));
  else if (value && typeof value === 'object') {
    if (typeof value.bundled === 'string' && Object.keys(value).length === 1) out[path] = '(photo inside the app)';
    else Object.entries(value).forEach(([k, v]) => flatten(v, path ? `${path} · ${k}` : k, out));
  } else if (value !== null && value !== undefined && value !== '') out[path] = String(value);
  return out;
}

export function reviewFields(form) {
  if (!form) return {};
  if (form.raw) {
    const out = flatten(form.item);
    (form.sources ?? []).forEach((s, i) => (out[`New source ${i + 1}`] = `${s.title} — ${s.url}`));
    return out;
  }
  if (form.type === 'moduleMeta') {
    const out = {};
    (form.categories ?? []).forEach((c, i) => (out[`Category ${i + 1}`] = `${c.key} · ${c.icon ?? ''} · ${c.label?.en ?? ''} / ${c.label?.hi ?? ''}`));
    Object.assign(out, flatten(form.timeline ?? [], 'Timeline'));
    return out;
  }
  if (form.type === 'gaushalaVerification') {
    const v = form.verification ?? {};
    const c = form.contacts ?? {};
    return {
      Gaushala: `${form.title?.en ?? ''} (${form.id})`,
      'Verified on': v.on ?? '',
      Checked: ['registration', 'phone', 'address', 'photos'].filter(k => v[k]).join(', '),
      Phone: c.phone ?? '',
      WhatsApp: c.whatsapp ?? '',
      Website: c.website ?? '',
      'Verifier note': form.note ?? '',
    };
  }
  const out = {
    'Module / type': `${form.module} / ${form.type}`,
    Category: form.category ?? '',
    Evidence: form.evidence ?? '',
    'Title (English)': form.title?.en ?? '',
    'Title (Hindi)': form.title?.hi ?? '',
    'Summary (English)': form.summary?.en ?? '',
    'Summary (Hindi)': form.summary?.hi ?? '',
  };
  (form.body ?? []).forEach((p, i) => {
    out[`Paragraph ${i + 1} (English)`] = p?.en ?? '';
    out[`Paragraph ${i + 1} (Hindi)`] = p?.hi ?? '';
  });
  out.Sources = (form.sources ?? []).map(s => `${s.title} — ${s.url}`).join('\n');
  out.Image = form.image?.uri ? `${form.image.uri} (${form.image.credit || 'no credit'}, ${form.image.licence || 'no licence'})` : '';
  if (form.originalUrl) out['Original article'] = form.originalUrl;
  if (form.eventDate) out['Event date'] = form.eventDate;
  if (form.type === 'event') out['Event status'] = form.eventStatus ?? 'upcoming';
  if (form.type === 'event' && form.eventRepeat) out['Repeats'] = 'Every year';
  return out;
}

// [{ label, before, after, changed }] for every field present in either version.
export function compareForms(before, after) {
  const a = reviewFields(before);
  const b = reviewFields(after);
  const labels = [...new Set([...Object.keys(a), ...Object.keys(b)])];
  return labels.map(label => ({ label, before: a[label] ?? '', after: b[label] ?? '', changed: (a[label] ?? '') !== (b[label] ?? '') }));
}
