// Vishwa Yadav Parishad members: everyone who filled in the joining form in the app's Parishad tab.
//   Posts to confirm   people who applied for a post (e.g. District President). A master or super
//                      admin confirms or turns it down; the app shows it on the next start.
//   All members        search, filter by state or role, download as a spreadsheet (CSV).
// Members agreed in the form that the Parishad may contact them, so masters and super admins see
// the full mobile number; handlers see the last 4 digits only.
import { Tr } from '../i18n';
import { useMemo, useState } from 'react';
import { useSession } from '../App';
import { OCCUPATIONS, can, decidePost, listMembers, postLabel, removeMember } from '../services/data';
import { Loadable, useLoad, when } from '../components/ui';
import { ask, tell } from '../components/feedback';
import { maskPhone } from './UsersPage';

const STATUS = { pending: 'review', approved: 'published', rejected: 'removed' };
const STATUS_TEXT = { pending: 'to confirm', approved: 'confirmed', rejected: 'turned down' };
const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Posts to confirm' },
  { key: 'bearers', label: 'Office bearers' },
  { key: 'members', label: 'Members only' },
];

const age = m => (m.birthYear ? new Date().getFullYear() - Number(m.birthYear) : null);
const area = m => [m.village, m.district, m.state].filter(Boolean).join(', ');
const millis = ts => ts?.toMillis?.() ?? (ts ? Date.parse(ts) : 0);

function PostPill({ m }) {
  const label = postLabel(m);
  if (!label) return <span className="muted small">Member</span>;
  const status = m.postStatus || 'pending';
  return (
    <span>
      <b>{label}</b>{' '}
      <span className={`pill pill-${STATUS[status]}`}>{STATUS_TEXT[status]}</span>
    </span>
  );
}

function PendingPosts({ list, mayDecide, onChange }) {
  const [busy, setBusy] = useState(null);
  const decide = async (m, status) => {
    const label = postLabel(m);
    if (status === 'rejected' && !(await ask(`Turn down ${m.name} as ${label}? They stay a member and can apply again.`))) return;
    setBusy(m.id);
    try {
      await decidePost(m, status);
      tell(status === 'approved' ? `${m.name} is now ${label}.` : `${m.name}'s application was turned down.`);
      onChange();
    } catch (e) {
      tell(`Not done: ${e.message}`);
    } finally {
      setBusy(null);
    }
  };
  if (!list.length) return <p className="empty">No post is waiting. New applications appear here.</p>;
  return (
    <div className="member-apps">
      {list.map(m => (
        <div key={m.id} className="member-app">
          <div className="member-app-head">
            <div>
              <b className="member-app-name">{m.name}</b>
              <div className="muted small">
                {m.memberId} · {area(m) || '—'}
              </div>
            </div>
            <span className="member-app-post">{postLabel(m)}</span>
          </div>
          {m.postNote ? <p className="member-app-note">“{m.postNote}”</p> : null}
          <div className="muted small">
            {[m.gender, age(m) ? `${age(m)} years` : null, OCCUPATIONS[m.occupation] ?? m.occupation].filter(Boolean).join(' · ')}
            {mayDecide && m.phone ? ` · +91 ${m.phone}` : ''}
          </div>
          {mayDecide ? (
            <div className="row">
              <button className="btn primary small" disabled={busy === m.id} onClick={() => decide(m, 'approved')}>
                Confirm post
              </button>
              <button className="btn small" disabled={busy === m.id} onClick={() => decide(m, 'rejected')}>
                Turn down
              </button>
            </div>
          ) : (
            <p className="muted small">A master or super admin confirms posts.</p>
          )}
        </div>
      ))}
    </div>
  );
}

function downloadCsv(list, showPhone) {
  const head = ['Member no.', 'Name', "Father's / husband's name", 'Gender', 'Year of birth', 'Mobile', 'Village / town', 'District', 'State', 'Occupation', 'Post', 'Post status', 'Joined'];
  const cell = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = list.map(m =>
    [m.memberId, m.name, m.fatherName, m.gender, m.birthYear, showPhone ? m.phone : maskPhone(m.phone), m.village, m.district, m.state, OCCUPATIONS[m.occupation] ?? m.occupation, postLabel(m) ?? '', m.role === 'post' ? STATUS_TEXT[m.postStatus || 'pending'] : '', m.joinedAt ? new Date(millis(m.joinedAt)).toLocaleDateString('en-IN') : '']
      .map(cell)
      .join(','),
  );
  const blob = new Blob([`﻿${[head.map(cell).join(','), ...lines].join('\n')}`], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `parishad-members-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function MembersView({ members, onChange }) {
  const { admin } = useSession();
  const mayDecide = can.manageUsers(admin.role);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [state, setState] = useState('');

  const sorted = useMemo(() => [...members].sort((a, b) => millis(b.joinedAt) - millis(a.joinedAt)), [members]);
  const pending = sorted.filter(m => m.role === 'post' && (m.postStatus || 'pending') === 'pending');
  const bearers = sorted.filter(m => m.role === 'post' && m.postStatus === 'approved');
  const states = useMemo(() => [...new Set(sorted.map(m => m.state).filter(Boolean))].sort(), [sorted]);
  const thisMonth = sorted.filter(m => Date.now() - millis(m.joinedAt) < 30 * 86_400_000).length;

  const needle = q.trim().toLowerCase();
  const shown = sorted.filter(m => {
    if (filter === 'pending' && !pending.includes(m)) return false;
    if (filter === 'bearers' && !bearers.includes(m)) return false;
    if (filter === 'members' && m.role === 'post') return false;
    if (state && m.state !== state) return false;
    if (!needle) return true;
    return `${m.name} ${m.fatherName} ${m.memberId} ${m.district} ${m.village} ${String(m.phone ?? '').slice(-4)} ${postLabel(m) ?? ''}`.toLowerCase().includes(needle);
  });

  const remove = async m => {
    if (!(await ask(`Remove ${m.name} (${m.memberId}) from the Parishad? Their member card disappears from the app on its next start. This cannot be undone.`))) return;
    try {
      await removeMember(m);
      onChange();
    } catch (e) {
      tell(`Not done: ${e.message}`);
    }
  };

  return (
    <>
      <div className="tiles">
        <div className="tile">
          <b>{sorted.length.toLocaleString('en-IN')}</b>
          <span>Members</span>
        </div>
        <div className="tile">
          <b>{thisMonth}</b>
          <span>Joined in the last 30 days</span>
        </div>
        <div className="tile">
          <b>{pending.length}</b>
          <span>Posts to confirm</span>
        </div>
        <div className="tile">
          <b>{bearers.length}</b>
          <span>Office bearers</span>
        </div>
        <div className="tile">
          <b>{states.length}</b>
          <span>States</span>
        </div>
      </div>

      <div className="card">
        <h2>
          Posts to confirm {pending.length ? <span className="member-count">{pending.length}</span> : null}
        </h2>
        <PendingPosts list={pending} mayDecide={mayDecide} onChange={onChange} />
      </div>

      <div className="card">
        <h2>All members</h2>
        <div className="filters">
          <input placeholder="Search name, member no., district, post or last 4 digits" value={q} onChange={e => setQ(e.target.value)} />
          <select value={state} onChange={e => setState(e.target.value)}>
            <option value="">All states</option>
            {states.map(s => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          {mayDecide ? (
            <button className="btn" onClick={() => downloadCsv(shown, mayDecide)} disabled={!shown.length}>
              Download list (CSV)
            </button>
          ) : null}
        </div>
        <div className="row wrap">
          {FILTERS.map(f => (
            <button key={f.key} className={`btn small ${filter === f.key ? 'primary' : 'ghost'}`} onClick={() => setFilter(f.key)}>
              {f.label}
            </button>
          ))}
        </div>
        {shown.length ? (
          <table className="table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Post</th>
                <th>Area</th>
                <th>Details</th>
                <th>Mobile</th>
                <th>Joined</th>
                {can.super(admin.role) ? <th /> : null}
              </tr>
            </thead>
            <tbody>
              {shown.slice(0, 500).map(m => (
                <tr key={m.id}>
                  <td>
                    <b>{m.name}</b>
                    <div className="muted small">{m.memberId}</div>
                    {m.fatherName ? <div className="muted small">s/o, w/o {m.fatherName}</div> : null}
                  </td>
                  <td>
                    <PostPill m={m} />
                  </td>
                  <td className="small">{area(m) || '—'}</td>
                  <td className="small">{[m.gender, age(m) ? `${age(m)} yrs` : null, OCCUPATIONS[m.occupation] ?? m.occupation].filter(Boolean).join(' · ')}</td>
                  <td className="small">{mayDecide && m.phone ? `+91 ${m.phone}` : maskPhone(m.phone)}</td>
                  <td className="small">{when(m.joinedAt)}</td>
                  {can.super(admin.role) ? (
                    <td>
                      <button className="btn small danger" onClick={() => remove(m)}>
                        Remove
                      </button>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="empty">No member matches.</p>
        )}
        {shown.length > 500 ? <p className="muted small">Showing 500 of {shown.length}; search or filter to narrow down. The CSV has all of them.</p> : null}
      </div>
    </>
  );
}

export default function MembersPage() {
  const members = useLoad(listMembers);
  return (
    <>
      <h1>
        <Tr>Parishad members</Tr>
      </h1>
      <p className="muted">Everyone who joined Vishwa Yadav Parishad from the app, and applications for posts. Members agreed that the Parishad may contact them.</p>
      <Loadable state={members} empty="Nobody has joined yet. Members appear here as soon as they fill in the form in the app's Parishad tab.">
        {list => <MembersView members={list} onChange={members.reload} />}
      </Loadable>
    </>
  );
}

