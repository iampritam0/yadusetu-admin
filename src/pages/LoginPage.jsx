import { usePanelBrand } from '../services/brand';
import { useState } from 'react';
import { TEST_ACCOUNTS, sendOtp, signInAsTest } from '../services/firebase';

// The OTP functions already answer in plain words (wrong OTP, expired, wait 42s…); these cover the rest.
const MESSAGES = {
  'functions/unavailable': 'Could not reach the server. Check your internet and try again.',
  'functions/internal': 'Something went wrong on the server. Please try again.',
  'auth/network-request-failed': 'Could not reach the server. Check your internet and try again.',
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
      setConfirmation(await sendOtp(phone));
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
        <p className="made">
          Made in India with <span className="heart">♥</span>
        </p>
      </div>
    </div>
  );
}
