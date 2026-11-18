// Firebase web SDK setup for the admin panel (settings in .env.local, see .env.example).
import { initializeApp } from 'firebase/app';
import { GoogleAuthProvider, connectAuthEmulator, getAuth, signInWithEmailAndPassword, signInWithPopup, signOut } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';

export const configured = Boolean(import.meta.env.VITE_FIREBASE_PROJECT_ID);

const app = configured
  ? initializeApp({
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      appId: import.meta.env.VITE_FIREBASE_APP_ID,
    })
  : null;

export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;

// `npm run dev:emulator` (.env.emulator) talks to the local Firebase emulators instead of a real project.
export const emulated = Boolean(app && import.meta.env.VITE_USE_EMULATORS);
if (emulated) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}
export const signInWithGoogle = () => signInWithPopup(auth, new GoogleAuthProvider());
export const logOut = () => signOut(auth);

// Emulator only: the test admins created by tools/firebase/emulator-seed.mjs in the yadusetu repo.
export const TEST_ACCOUNTS = emulated ? ['super', 'reviewer', 'editor'] : [];
export const signInAsTest = role => signInWithEmailAndPassword(auth, `${role}@yadusetu.test`, 'emulator-only');
