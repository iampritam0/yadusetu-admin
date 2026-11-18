// App users (Phase 12 item 3). Profiles exist online once phone sign-in is live; phone numbers are
// masked here, and the region is shown only for people who chose to share it.
import { Tr } from '../i18n';
import { useMemo, useState } from 'react';
import { listUsers } from '../services/data';
import { Loadable, useLoad, when } from '../components/ui';

export const maskPhone = phone => (phone ? `•••••${String(phone).slice(-4)}` : '—');

export default function UsersPage() {
  const state = useLoad(listUsers);
  const [q, setQ] = useState('');
  return (
    <>
      <h1>
        <Tr>App users</Tr>
      </h1>
      <p className="muted">
        People who signed in to the app. Phone numbers are masked; nobody here can be contacted from the panel. Profiles appear once phone sign-in (Firebase Phone Auth) is switched on in the app.
      </p>
      <Loadable state={state} empty="No app users online yet.">
        {users => <UsersTable users={users} q={q} setQ={setQ} />}
      </Loadable>
    </>
  );
}

function UsersTable({ users, q, setQ }) {
  const stats = useMemo(() => {
    const lang = { en: 0, hi: 0 };
    let sharedRegion = 0;
    for (const u of users) {
      if (u.language in lang) lang[u.language] += 1;
      if (u.region) sharedRegion += 1;
    }
    return { lang, sharedRegion };
  }, [users]);
  const needle = q.trim().toLowerCase();
  const shown = needle ? users.filter(u => `${u.name ?? ''} ${u.region ?? ''} ${String(u.phone ?? '').slice(-4)}`.toLowerCase().includes(needle)) : users;
  return (
    <>
      <div className="tiles">
        <div className="tile">
          <b>{users.length}</b>
          <span>Users online</span>
        </div>
        <div className="tile">
          <b>
            {stats.lang.hi} / {stats.lang.en}
          </b>
          <span>Hindi / English</span>
        </div>
        <div className="tile">
          <b>{stats.sharedRegion}</b>
          <span>Shared their region (for app-user counts)</span>
        </div>
      </div>
      <div className="filters">
        <input placeholder="Search name, region or last 4 digits" value={q} onChange={e => setQ(e.target.value)} />
      </div>
      <table className="table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Phone</th>
            <th>Language</th>
            <th>Region</th>
            <th>Joined</th>
          </tr>
        </thead>
        <tbody>
          {shown.slice(0, 500).map(u => (
            <tr key={u.id}>
              <td>{u.name || <span className="muted">(no name)</span>}</td>
              <td>{maskPhone(u.phone)}</td>
              <td>{u.language ?? '—'}</td>
              <td>{u.region ?? <span className="muted">not shared</span>}</td>
              <td className="small">{when(u.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {shown.length > 500 ? <p className="muted small">Showing 500 of {shown.length}; search to narrow down.</p> : null}
    </>
  );
}
