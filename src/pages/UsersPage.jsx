// App users: everyone signed in to the app, and control over any account by phone number.
//   Add      a number in advance with the person's name (the app fills it in at sign-up)
//   Block    with a reason: the app shows "account blocked" until it is unblocked
//   Remove   (super admins): profile deleted now, phone copy cleared on its next check, sign-in
//            account deleted by the hourly job; the number can sign up again later
// Numbers are never stored: the status is kept under a hash of the number (accountStatus/{key}).
import { Tr } from '../i18n';
import { useMemo, useState } from 'react';
import { useSession } from '../App';
import { can, deleteAccountEntry, listAccounts, listUsers, phoneDigits, setAccountStatus } from '../services/data';
import { Bilingual, Loadable, Skeleton, StatusPill, useLoad, when } from '../components/ui';
import { ask, tell, Notice } from '../components/feedback';

export const maskPhone = phone => (phone ? `•••••${String(phone).slice(-4)}` : '—');
const STATUS_LABEL = { active: 'active', blocked: 'blocked', removed: 'removed' };
const VALID = /^[6-9]\d{9}$/;

function ManageNumber({ onDone }) {
  const { admin } = useSession();
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [reason, setReason] = useState({ en: '', hi: '' });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const digits = phoneDigits(phone);
  const valid = VALID.test(digits);

  const act = async status => {
    const who = name.trim() || maskPhone(digits);
    const ask = { active: `Add ${who}?`, blocked: `Block ${who}? The app stops working for this number until you unblock it.`, removed: `Remove ${who}'s account? Their profile is deleted now and their phone's copy on its next check. This cannot be undone.` }[status];
    if (!await ask(ask)) return;
    setBusy(true);
    try {
      await setAccountStatus({ phone: digits, status, name: name.trim() || null, reason: status === 'blocked' && (reason.en.trim() || reason.hi.trim()) ? reason : null });
      setMessage(`${who}: ${STATUS_LABEL[status]}.`);
      setPhone('');
      setName('');
      setReason({ en: '', hi: '' });
      onDone();
    } catch (e) {
      setMessage(`Not done: ${e.message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card">
      <h2>Add, block or remove a number</h2>
      <Notice text={message} />
      <div className="grid2">
        <div className="field">
          <label>Mobile number</label>
          <input inputMode="numeric" placeholder="10-digit number" value={phone} onChange={e => setPhone(e.target.value)} />
          {phone && !valid ? <span className="error small">Enter a 10-digit Indian mobile number.</span> : null}
        </div>
        <div className="field">
          <label>Name (for adding; also shown in this list)</label>
          <input maxLength={60} value={name} onChange={e => setName(e.target.value)} />
        </div>
      </div>
      <Bilingual label="Reason (shown to the person when blocked, optional)" value={reason} onChange={setReason} />
      <div className="row wrap">
        <button className="btn primary" disabled={busy || !valid || name.trim().length < 2} onClick={() => act('active')}>
          Add user
        </button>
        <button className="btn" disabled={busy || !valid} onClick={() => act('blocked')}>
          Block
        </button>
        {can.super(admin.role) ? (
          <button className="btn danger" disabled={busy || !valid} onClick={() => act('removed')}>
            Remove account
          </button>
        ) : null}
      </div>
      <p className="muted small">Works before the person has ever signed in. The number itself is not saved, only a code made from it, so this list shows the last 4 digits.</p>
    </div>
  );
}

function AccountsTable({ accounts, onChange }) {
  const { admin } = useSession();
  const [busy, setBusy] = useState(null);
  const run = async (row, status) => {
    if (status === 'removed' && !await ask(`Remove ${row.label || maskPhone(row.phoneLast4)}'s account? This cannot be undone.`)) return;
    setBusy(row.id);
    try {
      const view = JSON.parse(row.json ?? '{}');
      await setAccountStatus({ key: row.id, status, name: status === 'active' ? view.name ?? row.label : null, reason: status === 'blocked' ? view.reason ?? null : null, label: row.label, phoneLast4: row.phoneLast4 });
      onChange();
    } catch (e) {
      tell(`Not done: ${e.message}`);
    } finally {
      setBusy(null);
    }
  };
  if (!accounts.length) return <p className="empty">No number added, blocked or removed yet.</p>;
  return (
    <table className="table">
      <thead>
        <tr>
          <th>Person</th>
          <th>Status</th>
          <th>Reason</th>
          <th>Changed</th>
          <th />
        </tr>
      </thead>
      <tbody>
        {accounts.map(row => {
          const view = JSON.parse(row.json ?? '{}');
          return (
            <tr key={row.id}>
              <td>
                {row.label || <span className="muted">(no name)</span>}
                <div className="muted small">{maskPhone(row.phoneLast4)}</div>
              </td>
              <td>
                <StatusPill status={STATUS_LABEL[row.status] ?? row.status} />
                {row.status === 'removed' ? <div className="muted small">{row.authDeletedAt ? 'sign-in deleted' : row.uid ? 'sign-in deletes within an hour' : ''}</div> : null}
              </td>
              <td className="small">{view.reason?.en || view.reason?.hi || '—'}</td>
              <td className="small">{when(row.updatedAt)}</td>
              <td className="row">
                {row.status === 'blocked' ? (
                  <button className="btn small" disabled={busy === row.id} onClick={() => run(row, 'active')}>
                    Unblock
                  </button>
                ) : (
                  <button className="btn small" disabled={busy === row.id} onClick={() => run(row, 'blocked')}>
                    Block
                  </button>
                )}
                {can.super(admin.role) && row.status !== 'removed' ? (
                  <button className="btn small danger" disabled={busy === row.id} onClick={() => run(row, 'removed')}>
                    Remove
                  </button>
                ) : null}
                {can.super(admin.role) ? (
                  <button
                    className="btn small ghost"
                    disabled={busy === row.id}
                    title="Delete this entry from the list (an added name or a block stops applying)"
                    onClick={async () => {
                      if (!await ask('Forget this entry? A block or an added name stops applying.')) return;
                      await deleteAccountEntry(row.id);
                      onChange();
                    }}>
                    Forget
                  </button>
                ) : null}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export default function UsersPage() {
  const { admin } = useSession();
  const users = useLoad(listUsers);
  const accounts = useLoad(listAccounts);
  const [q, setQ] = useState('');
  const mayManage = can.manageUsers(admin.role);
  const refresh = () => {
    users.reload();
    accounts.reload();
  };
  return (
    <>
      <h1>
        <Tr>App users</Tr>
      </h1>
      <p className="muted">People who use the app, and control over any account by phone number. Phone numbers are masked; nobody can be contacted from the panel.</p>
      {mayManage ? <ManageNumber onDone={accounts.reload} /> : null}
      <div className="card">
        <h2>Added, blocked and removed</h2>
        {accounts.loading ? <Skeleton rows={3} /> : accounts.error ? <p className="error">Could not load: {accounts.error}</p> : <AccountsTable accounts={[...(accounts.data ?? [])].sort((a, b) => (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0))} onChange={refresh} />}
      </div>
      <div className="card">
        <h2>Signed in to the app</h2>
        <p className="muted small">Profiles appear here once phone sign-in (Firebase Phone Auth) is switched on in the app.</p>
        <Loadable state={users} empty="No app users online yet.">
          {list => <UsersTable users={list} accounts={accounts.data ?? []} q={q} setQ={setQ} mayManage={mayManage} onChange={refresh} />}
        </Loadable>
      </div>
    </>
  );
}

function UsersTable({ users, accounts, q, setQ, mayManage, onChange }) {
  const { admin } = useSession();
  const stats = useMemo(() => {
    const lang = { en: 0, hi: 0 };
    let sharedRegion = 0;
    for (const u of users) {
      if (u.language in lang) lang[u.language] += 1;
      if (u.region) sharedRegion += 1;
    }
    return { lang, sharedRegion };
  }, [users]);
  const blockedUids = new Set(accounts.filter(a => a.status === 'blocked' && a.uid).map(a => a.uid));
  const needle = q.trim().toLowerCase();
  const shown = needle ? users.filter(u => `${u.name ?? ''} ${u.region ?? ''} ${String(u.phone ?? '').slice(-4)}`.toLowerCase().includes(needle)) : users;
  const act = async (u, status) => {
    const who = u.name || maskPhone(u.phone);
    if (!await ask(status === 'removed' ? `Remove ${who}'s account? This cannot be undone.` : `Block ${who}?`)) return;
    try {
      await setAccountStatus({ phone: u.phone, status, uid: u.id, label: u.name ?? null });
      onChange();
    } catch (e) {
      tell(`Not done: ${e.message}`);
    }
  };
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
            {mayManage ? <th /> : null}
          </tr>
        </thead>
        <tbody>
          {shown.slice(0, 500).map(u => (
            <tr key={u.id}>
              <td>
                {u.name || <span className="muted">(no name)</span>}
                {blockedUids.has(u.id) ? <StatusPill status="blocked" /> : null}
              </td>
              <td>{maskPhone(u.phone)}</td>
              <td>{u.language ?? '—'}</td>
              <td>{u.region ?? <span className="muted">not shared</span>}</td>
              <td className="small">{when(u.createdAt)}</td>
              {mayManage ? (
                <td className="row">
                  {u.phone ? (
                    <button className="btn small" onClick={() => act(u, 'blocked')}>
                      Block
                    </button>
                  ) : null}
                  {can.super(admin.role) && u.phone ? (
                    <button className="btn small danger" onClick={() => act(u, 'removed')}>
                      Remove
                    </button>
                  ) : null}
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
      {shown.length > 500 ? <p className="muted small">Showing 500 of {shown.length}; search to narrow down.</p> : null}
    </>
  );
}
