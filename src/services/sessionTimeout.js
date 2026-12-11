// Admin sessions end on their own (pre-launch audit H7, 11 Dec 2026): after 30 minutes with no
// mouse, key or touch activity, and 12 hours after signing in whatever happens. Activity is kept in
// localStorage, so every open tab of the panel counts as one session. Editors keep unsaved work in
// local drafts (localDraft.js), so signing out loses nothing.
import { useEffect } from 'react';

export const IDLE_MS = 30 * 60 * 1000;
export const MAX_MS = 12 * 60 * 60 * 1000;
const KEY = 'yadusetu-admin:lastActive';
const EVENTS = ['pointerdown', 'keydown', 'wheel', 'touchstart'];

const now = () => Date.now();
const lastActive = () => Number(localStorage.getItem(KEY)) || 0;

// Why the session should end now, or null. signedInAt: ms of the last sign-in.
export function expiredReason(signedInAt, last, at = now()) {
  if (signedInAt && at - signedInAt > MAX_MS) return 'Signed out: 12 hours since sign-in. Please sign in again.';
  if (last && at - last > IDLE_MS) return 'Signed out after 30 minutes without activity. Please sign in again.';
  return null;
}

export function useSessionTimeout(user, onExpire) {
  useEffect(() => {
    if (!user) return undefined;
    const signedInAt = Date.parse(user.metadata?.lastSignInTime ?? '') || 0;
    // A fresh sign-in starts a new idle clock; a reopened tab keeps the old one.
    if (!lastActive() || (signedInAt && lastActive() < signedInAt)) localStorage.setItem(KEY, String(now()));

    let written = 0;
    const touch = () => {
      if (now() - written < 15000) return;
      written = now();
      localStorage.setItem(KEY, String(written));
    };
    const check = () => {
      const reason = expiredReason(signedInAt, lastActive());
      if (reason) {
        localStorage.removeItem(KEY);
        onExpire(reason);
      }
    };
    check();
    EVENTS.forEach(e => window.addEventListener(e, touch, { passive: true }));
    const timer = setInterval(check, 30000);
    document.addEventListener('visibilitychange', check);
    return () => {
      EVENTS.forEach(e => window.removeEventListener(e, touch));
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, [user, onExpire]);
}
