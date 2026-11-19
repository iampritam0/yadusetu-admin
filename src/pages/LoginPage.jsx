import { usePanelBrand } from '../services/brand';
import { useState } from 'react';
import { TEST_ACCOUNTS, signInAsTest, signInWithGoogle } from '../services/firebase';

export default function LoginPage({ error }) {
  const brand = usePanelBrand();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState(null);
  const signIn = async role => {
    setBusy(true);
    setFailure(null);
    try {
      await (role ? signInAsTest(role) : signInWithGoogle());
    } catch (e) {
      setFailure(e.message);
      setBusy(false);
    }
  };
  return (
    <div className="login">
      <div className="card login-card">
        <img src={brand.logo} alt={brand.name} className="login-logo" />
        <p className="login-kicker">Admin console</p>
        <h1>{brand.name} Admin</h1>
        <p className="muted">Sign in with the Google account a Super Admin has added.</p>
        {error || failure ? <p className="error">{error ?? failure}</p> : null}
        <button className="btn primary" onClick={() => signIn()} disabled={busy}>
          {busy ? 'Signing in…' : 'Continue with Google'}
        </button>
        {TEST_ACCOUNTS.length ? (
          <div className="test-accounts">
            <hr />
            <p className="muted small">Local emulator: sign in as a test admin</p>
            <div className="row" style={{ justifyContent: 'center' }}>
              {TEST_ACCOUNTS.map(role => (
                <button key={role} className="btn small" onClick={() => signIn(role)} disabled={busy}>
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
