// Firebase web SDK setup for the admin panel (settings in .env.local, see .env.example).
import { initializeApp } from 'firebase/app';
import { RecaptchaVerifier, connectAuthEmulator, getAuth, signInWithEmailAndPassword, signInWithPhoneNumber, signOut } from 'firebase/auth';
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
// Mobile number + OTP (Firebase Phone Auth). Firebase checks the browser with an invisible
// reCAPTCHA rendered into `containerId` (an element that stays on the page for the whole login).
// VITE_OTP_TEST_MODE=1 (local .env.local only) skips that check; it then works ONLY for the test
// numbers listed in Firebase console → Authentication → Phone, never for real numbers.
export const otpTestMode = Boolean(auth && import.meta.env.VITE_OTP_TEST_MODE);
if (otpTestMode) {
  auth.settings.appVerificationDisabledForTesting = true;
}
let verifier = null;
export async function sendOtp(phone, containerId) {
  if (!verifier) {
    verifier = new RecaptchaVerifier(auth, containerId, { size: 'invisible' });
  }
  try {
    return await signInWithPhoneNumber(auth, `+91${phone}`, verifier);
  } catch (e) {
    verifier.clear();
    verifier = null;
    throw e;
  }
}
export const logOut = () => signOut(auth);

// Emulator only: the test admins created by tools/firebase/emulator-seed.mjs in the yadusetu repo.
export const TEST_ACCOUNTS = emulated ? ['super', 'master', 'handler'] : [];
export const signInAsTest = role => signInWithEmailAndPassword(auth, `${role}@yadusetu.test`, 'emulator-only');
