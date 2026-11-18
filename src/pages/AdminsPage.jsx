import { Tr } from '../i18n';
import { useState } from 'react';
import { useSession } from '../App';
import { ROLES, listAdmins, removeAdmin, saveAdmin } from '../services/data';
import { Loadable, useLoad } from '../components/ui';

export default function AdminsPage() {
  const { user } = useSession();
  const state = useLoad(listAdmins);
  const [form, setForm] = useState({ uid: '', name: '', role: 'editor' });
  const [message, setMessage] = useState(null);
  const add = async () => {
    if (!form.uid.trim()) return;
    try {
      await saveAdmin(form.uid.trim(), { name: form.name, role: form.role, addedAt: new Date() });
      setForm({ uid: '', name: '', role: 'editor' });
      state.reload();
    } catch (e) {
      setMessage(e.message);
    }
  };
  return (
    <>
      <h1>
        <Tr>Roles</Tr>
      </h1>
      <p className="muted">The person signs in once with Google (they will see their UID on the login page), then you add that UID here.</p>
      <div className="card form row">
        <input placeholder="Firebase UID" value={form.uid} onChange={e => setForm({ ...form, uid: e.target.value })} />
        <input placeholder="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
        <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
          {ROLES.map(r => (
            <option key={r}>{r}</option>
          ))}
        </select>
        <button className="btn primary" onClick={add}>
          Add / update
        </button>
      </div>
      {message ? <p className="error">{message}</p> : null}
      <Loadable state={state} empty="No admins.">
        {admins => (
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>UID</th>
                <th>Role</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {admins.map(a => (
                <tr key={a.id}>
                  <td>{a.name}</td>
                  <td className="small">{a.id}</td>
                  <td>{a.role}</td>
                  <td>
                    {a.id !== user.uid ? (
                      <button
                        className="btn ghost small"
                        onClick={async () => {
                          if (window.confirm(`Remove ${a.name || a.id}?`)) {
                            await removeAdmin(a.id);
                            state.reload();
                          }
                        }}>
                        Remove
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Loadable>
      <h2>Permissions</h2>
      <table className="table small">
        <tbody>
          <tr><th /><th>super</th><th>reviewer</th><th>editor</th><th>moderator</th><th>viewer</th></tr>
          <tr><td>Create / edit drafts</td><td>✓</td><td>✓</td><td>✓</td><td>–</td><td>–</td></tr>
          <tr><td>Approve and publish</td><td>✓</td><td>✓</td><td>–</td><td>–</td><td>–</td></tr>
          <tr><td>Handle reports</td><td>✓</td><td>✓</td><td>–</td><td>✓</td><td>–</td></tr>
          <tr><td>App config, roles</td><td>✓</td><td>–</td><td>–</td><td>–</td><td>–</td></tr>
          <tr><td>View, audit log</td><td>✓</td><td>✓</td><td>✓</td><td>✓</td><td>✓</td></tr>
        </tbody>
      </table>
    </>
  );
}
