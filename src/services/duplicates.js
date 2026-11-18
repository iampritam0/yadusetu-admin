// Duplicate checks against the app's bundled catalog (and the review queue): same id, or a very
// similar title. Titles are compared as word sets so word order and punctuation do not matter.
// Words that appear in most titles here and so say nothing about a match.
const COMMON = new Set(['yadav', 'yadava', 'yadavs', 'yaduvanshi', 'ahir', 'shri', 'sri', 'the', 'and', 'for', 'with', 'from', 'india', 'indian']);
const words = text =>
  new Set(
    String(text ?? '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .filter(w => w.length > 2 && !COMMON.has(w)),
  );

export function similarity(a, b) {
  const A = words(a);
  const B = words(b);
  if (!A.size || !B.size) return 0;
  let shared = 0;
  A.forEach(w => B.has(w) && (shared += 1));
  return shared / Math.min(A.size, B.size);
}

export function findDuplicates(form, catalog, threshold = 0.8) {
  const sameId = catalog.find(row => row.id === form.id) ?? null;
  const title = form.title?.en ?? '';
  const similar = title.trim().split(/\s+/).length >= 2 ? catalog.filter(row => row.id !== form.id && similarity(row.title?.en, title) >= threshold).slice(0, 3) : [];
  return { sameId, similar };
}
