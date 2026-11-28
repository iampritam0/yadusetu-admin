// Firebase web SDK setup for the admin panel (settings in .env.local, see .env.example).
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, signInWithCustomToken, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';
import { connectStorageEmulator, getStorage } from 'firebase/storage';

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
// Images the panel uploads (Home carousel). Bucket: <project>.firebasestorage.app unless set.
export const storage = app ? getStorage(app, `gs://${import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || `${import.meta.env.VITE_FIREBASE_PROJECT_ID}.firebasestorage.app`}`) : null;

// `npm run dev:emulator` (.env.emulator) talks to the local Firebase emulators instead of a real project.
export const emulated = Boolean(app && import.meta.env.VITE_USE_EMULATORS);
if (emulated) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  connectStorageEmulator(storage, '127.0.0.1', 9199);
}
// Mobile number + OTP through our own Cloud Functions sendOtp / verifyOtp (yadusetu repo,
// functions/index.js), which send the SMS with HanuOTP, the same provider as SplitPe (Firebase's own
// phone SMS cost about ₹6 each). A correct OTP returns a custom token for the number's Firebase
// account, so admin roles (admins/{uid}) stay the same. Returns an object with confirm(code).
const functions = app ? getFunctions(app, 'asia-south1') : null;
// Calls one of our Cloud Functions (yadusetu repo, functions/) and returns its result.
export const callFn = async (name, data) => (await httpsCallable(functions, name)(data)).data;
export async function sendOtp(phone) {
  await httpsCallable(functions, 'sendOtp')({ phone });
  return {
    confirm: async code => {
      const { data } = await httpsCallable(functions, 'verifyOtp')({ phone, code });
      return signInWithCustomToken(auth, data.token);
    },
  };
}
export const logOut = () => signOut(auth);

// Emulator only: the test admins created by tools/firebase/emulator-seed.mjs in the yadusetu repo.
export const TEST_ACCOUNTS = emulated ? ['super', 'master', 'handler'] : [];
export const signInAsTest = role => signInWithEmailAndPassword(auth, `${role}@yadusetu.test`, 'emulator-only');
