import logo from '../assets/logo.png';
export default function SetupPage() {
  return (
    <div className="login">
      <div className="card login-card">
        <img src={logo} alt="YaduSetu" className="login-logo" />
        <h1>YaduSetu Admin</h1>
        <p>Firebase is not configured yet.</p>
        <ol className="steps">
          <li>Create a Firebase project (Spark plan) and add a Web app.</li>
          <li>
            Copy <code>.env.example</code> to <code>.env.local</code> and fill in the values.
          </li>
          <li>Enable Google sign-in under Authentication.</li>
          <li>
            In the yadusetu repo, run <code>node tools/firebase/bootstrap.mjs &lt;your uid&gt;</code> to become Super Admin.
          </li>
        </ol>
        <p className="muted">Full guide: yadusetu repo → docs/firebase/SETUP.md</p>
      </div>
    </div>
  );
}
