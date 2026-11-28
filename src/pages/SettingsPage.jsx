import { useSession } from '../App';
import { useLang, Tr } from '../i18n';
import { adminName } from '../services/data';

export default function SettingsPage() {
  const { lang, setLang } = useLang();
  const { admin, user } = useSession();
  return (
    <>
      <h1>
        <Tr>Settings</Tr>
      </h1>
      <div className="card form">
        <div className="field">
          <label>
            <Tr>Panel language</Tr>
          </label>
          <div className="lang-switch">
            {[
              ['en', 'English'],
              ['hi', 'हिन्दी'],
            ].map(([key, label]) => (
              <button key={key} type="button" className={lang === key ? 'on' : ''} onClick={() => setLang(key)}>
                {label}
              </button>
            ))}
          </div>
          <p className="muted small">Menus, page titles and main buttons switch language. Content is still written in both Hindi and English. Saved in this browser.</p>
        </div>
        <div className="field">
          <label>Signed in as</label>
          <p>
            {adminName(user, admin)} · <b>{admin.role}</b>
          </p>
          <p className="muted small">
            UID <code>{user.uid}</code> (a Super Admin adds this on the Roles page)
          </p>
        </div>
      </div>
    </>
  );
}
