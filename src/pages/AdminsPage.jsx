// Admins and their role (super admins only). Three roles: Super, Master, Handler.
import { Tr } from '../i18n';
import { useState } from 'react';
import { useSession } from '../App';
import { ROLES, ROLE_INFO, listAdmins, normalizeRole, removeAdmin, saveAdmin } from '../services/data';
import { Loadable, useLoad } from '../components/ui';
import { ask, Notice } from '../components/feedback';
import Icon from '../components/Icon';

// What each role can do (same rules as firebase/firestore.rules).
export const POWERS = [
  ['See the dashboard and analytics', true, true, true],
  ['Write and change content, send it for approval', true, true, true],
  ['Handle reports and the discovery queue, add photos', true, true, true],
  ['Approve and publish content to the app', true, true, false],
  ['Home banner, special days, send notifications', true, true, false],
  ['App texts, privacy policy and terms', true, true, false],
  ['Add, block and unblock app users', true, true, false],
  ['Remove a user account, delete content', true, false, false],
  ['App settings, branding, ads', true, false, false],
  ['Add or remove admins and change roles', true, false, false],
];
const ROLE_ICON = { super: 'key', master: 'check', handler: 'items' };

export default function AdminsPage() {
  const { user } = useSession();
  const state = useLoad(listAdmins);
  const [form, setForm] = useState({ uid: '', name: '', role: 'handler' });
  const [message, setMessage] = useState(null);
  const add = async () => {
    if (!form.uid.trim()) return;
    try {
      await saveAdmin(form.uid.trim(), { name: form.name, role: form.role, addedAt: new Date() });
      setMessage(`${form.name || form.uid} is now ${ROLE_INFO[form.role].label}.`);
      setForm({ uid: '', name: '', role: 'handler' });
      state.reload();
    } catch (e) {
      setMessage(`Not saved: ${e.message}`);
    }
  };
  const changeRole = async (a, role) => {
    if (!(await ask(`Make ${a.name || a.id} a ${ROLE_INFO[role].label}?`, { confirmLabel: 'Change role' }))) return;
    try {
      await saveAdmin(a.id, { name: a.name ?? '', role, addedAt: a.addedAt ?? new Date() });
      setMessage(`${a.name || a.id} is now ${ROLE_INFO[role].label}.`);
      state.reload();
    } catch (e) {
      setMessage(`Not saved: ${e.message}`);
    }
  };

  return (
    <>
      <h1>
        <Tr>Admins & roles</Tr>
      </h1>
      <p className="muted">Who can use this panel and what they may do. To add someone: they sign in once with Google, the login page shows their UID, and you add that UID here.</p>
      <Notice text={message} />

      <div className="role-cards">
        {ROLES.map(r => (
          <div key={r} className={`role-card role-card-${r}`}>
            <span className="role-card-icon">
              <Icon name={ROLE_ICON[r]} size={20} />
            </span>
            <b>{ROLE_INFO[r].label}</b>
            <p>{ROLE_INFO[r].text}</p>
          </div>
        ))}
      </div>

      <div className="card">
        <h2>Add an admin</h2>
        <div className="add-admin">
          <input placeholder="UID from their login page" value={form.uid} onChange={e => setForm({ ...form, uid: e.target.value })} />
          <input placeholder="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
            {ROLES.map(r => (
              <option key={r} value={r}>
                {ROLE_INFO[r].label}
              </option>
            ))}
          </select>
          <button className="btn primary" disabled={!form.uid.trim()} onClick={add}>
            <Icon name="plus" size={16} /> Add admin
          </button>
        </div>
      </div>

      <div className="card">
        <h2>Admins</h2>
        <Loadable state={state} empty="No admins.">
          {admins => (
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>UID</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {admins.map(a => {
                  const role = normalizeRole(a.role) ?? 'handler';
                  return (
                    <tr key={a.id}>
                      <td>
                        <b>{a.name || '—'}</b>
                        {a.id === user.uid ? <span className="muted small"> (you)</span> : null}
                      </td>
                      <td>
                        {a.id === user.uid ? (
                          <span className={`pill pill-role-${role}`}>{ROLE_INFO[role].label}</span>
                        ) : (
                          <select value={role} onChange={e => changeRole(a, e.target.value)} style={{ width: 'auto' }}>
                            {ROLES.map(r => (
                              <option key={r} value={r}>
                                {ROLE_INFO[r].label}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>
                      <td className="small muted mono">{a.id}</td>
                      <td>
                        {a.id !== user.uid ? (
                          <button
                            className="btn danger small"
                            onClick={async () => {
                              if (await ask(`Remove ${a.name || a.id} from the panel?`)) {
                                await removeAdmin(a.id);
                                state.reload();
                              }
                            }}>
                            Remove
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </Loadable>
      </div>

      <div className="card">
        <h2>What each role can do</h2>
        <table className="table powers">
          <thead>
            <tr>
              <th />
              {ROLES.map(r => (
                <th key={r}>{ROLE_INFO[r].label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {POWERS.map(([what, ...yes]) => (
              <tr key={what}>
                <td>{what}</td>
                {yes.map((y, i) => (
                  <td key={i} className={y ? 'yes' : 'no'}>
                    {y ? '✓' : '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
