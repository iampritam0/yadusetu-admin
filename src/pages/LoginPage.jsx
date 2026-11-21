import { usePanelBrand } from '../services/brand';
import { useState } from 'react';
import { TEST_ACCOUNTS, sendOtp, signInAsTest } from '../services/firebase';

// Plain-word messages for the Firebase errors people actually hit while signing in.
const MESSAGES = {
  'auth/invalid-phone-number': 'Enter a valid 10-digit mobile number.',
  'auth/too-many-requests': 'Too many tries. Please wait a few minutes and try again.',
  'auth/invalid-verification-code': 'Wrong OTP. Check the code and try again.',
  'auth/code-expired': 'This OTP has expired. Send a new one.',
  'auth/operation-not-allowed': 'Mobile sign-in is not switched on in Firebase yet.',
  'auth/billing-not-enabled': 'SMS needs the Firebase Blaze plan. Test numbers still work.',
  'auth/quota-exceeded': 'Today\'s SMS limit is reached. Try again tomorrow.',
};
const message = e => MESSAGES[e.code] ?? e.message;

export default function LoginPage({ error }) {
  const brand = usePanelBrand();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState(null);
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  const run = async action => {
    setBusy(true);
    setFailure(null);
    try {
      await action();
    } catch (e) {
      setFailure(message(e));
    }
    setBusy(false);
  };
  const requestOtp = event => {
    event.preventDefault();
    run(async () => {
      setConfirmation(await sendOtp(phone, 'recaptcha'));
      setCode('');
    });
  };
  const verify = event => {
    event.preventDefault();
    run(() => confirmation.confirm(code));
  };
  const digits = (value, max) => value.replace(/\D/g, '').slice(0, max);

  return (
    <div className="login">
      <div className="card login-card">
        <img src={brand.logo} alt={brand.name} className="login-logo" />
        <p className="login-kicker">Admin console</p>
        <h1>{brand.name} Admin</h1>
        {error || failure ? <p className="error">{failure ?? error}</p> : null}
        {confirmation ? (
          <form className="login-form" onSubmit={verify}>
            <p className="muted">Enter the 6-digit OTP sent to +91 {phone}.</p>
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="OTP"
              value={code}
              onChange={e => setCode(digits(e.target.value, 6))}
              autoFocus
              aria-label="OTP"
            />
            <button className="btn primary" type="submit" disabled={busy || code.length !== 6}>
              {busy ? 'Checking…' : 'Verify and sign in'}
            </button>
            <button className="btn ghost small" type="button" onClick={() => setConfirmation(null)} disabled={busy}>
              Change number
            </button>
          </form>
        ) : (
          <form className="login-form" onSubmit={requestOtp}>
            <p className="muted">Sign in with the mobile number a Super Admin has added.</p>
            <div className="phone-input">
              <span>+91</span>
              <input
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="Mobile number"
                value={phone}
                onChange={e => setPhone(digits(e.target.value, 10))}
                autoFocus
                aria-label="Mobile number"
              />
            </div>
            <button className="btn primary" type="submit" disabled={busy || phone.length !== 10}>
              {busy ? 'Sending OTP…' : 'Send OTP'}
            </button>
          </form>
        )}
        {TEST_ACCOUNTS.length ? (
          <div className="test-accounts">
            <hr />
            <p className="muted small">Local emulator: sign in as a test admin</p>
            <div className="row" style={{ justifyContent: 'center' }}>
              {TEST_ACCOUNTS.map(role => (
                <button key={role} className="btn small" onClick={() => run(() => signInAsTest(role))} disabled={busy}>
                  {role}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        <div id="recaptcha" />
        <p className="made">
          Made in India with <span className="heart">♥</span>
        </p>
      </div>
    </div>
  );
}
