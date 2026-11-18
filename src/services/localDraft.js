// Editor autosave kept in this browser only (per item id). Browser storage can be unavailable
// (private window, blocked site data), so every access is guarded and failure just means no autosave.
const key = id => `yadusetu-admin.draft.${id}`;

export function saveLocalDraft(id, form) {
  try {
    localStorage.setItem(key(id), JSON.stringify({ at: Date.now(), form }));
  } catch {
    // no autosave in this browser
  }
}

export function loadLocalDraft(id) {
  try {
    const raw = localStorage.getItem(key(id));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearLocalDraft(id) {
  try {
    localStorage.removeItem(key(id));
  } catch {
    // nothing to clear
  }
}
