// Vishwa Yadav Parishad members: everyone who filled in the joining form in the app's Parishad tab.
//   Posts to confirm   people who applied for a post (e.g. District President). A master or super
//                      admin confirms it, turns it down, or offers another post instead; the member
//                      accepts or declines the offer in the app.
//   Offers waiting     offers the member has not answered yet (can be withdrawn).
//   All members        search, filter by state or role, take someone off a post, download a CSV.
// One holder per post per area (posts/{slot}): a filled post cannot be confirmed or offered again,
// and the app no longer shows it to others in that area.
// Members agreed in the form that the Parishad may contact them, so masters and super admins see
// the full mobile number; handlers see the last 4 digits only.
import { Tr } from '../i18n';
import { useMemo, useState } from 'react';
import { useSession } from '../App';
import { OCCUPATIONS, POSTS, POST_LEVELS, approvePost, can, listMembers, listPosts, offerPost, postArea, postLabel, postSlotId, rejectPost, removeFromPost, removeMember, withdrawOffer } from '../services/data';
import { Loadable, useLoad, when } from '../components/ui';
import { ask, tell } from '../components/feedback';
import { maskPhone } from './UsersPage';

const STATUS = { pending: 'review', approved: 'published', rejected: 'removed', offered: 'changed' };
const STATUS_TEXT = { pending: 'to confirm', approved: 'confirmed', rejected: 'turned down', offered: 'offer sent' };
const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Posts to confirm' },
  { key: 'offered', label: 'Offers waiting' },
  { key: 'bearers', label: 'Office bearers' },
  { key: 'members', label: 'Members only' },
];

const age = m => (m.birthYear ? new Date().getFullYear() - Number(m.birthYear) : null);
const area = m => [m.village, m.block, m.district, m.state].filter(Boolean).join(', ');
const millis = ts => ts?.toMillis?.() ?? (ts ? Date.parse(ts) : 0);
const titleOf = (level, post) => `${POST_LEVELS[level] ?? level} ${POSTS[post] ?? post}`;

function PostPill({ m }) {
  const label = postLabel(m);
  if (!label) return <span className="muted small">Member</span>;
  const status = m.postStatus || 'pending';
  return (
    <span>
      <b>{label}</b>{' '}
      <span className={`pill pill-${STATUS[status]}`}>{STATUS_TEXT[status]}</span>
      {status === 'offered' ? <div className="muted small">offered: {titleOf(m.offerLevel, m.offerPost)}</div> : null}
    </span>
  );
}

// Who holds (or was offered) this slot, if anyone other than `m`.
const holderOf = (slots, m, level, post) => {
  const id = postSlotId(m, level, post);
  const s = id ? slots.get(id) : null;
  return s && s.uid !== m.id ? s : null;
};

function OfferForm({ m, slots, onSend, busy }) {
  const [level, setLevel] = useState(m.postLevel || 'district');
  const [post, setPost] = useState('');
  const open = Object.keys(POSTS).filter(p => postArea(m, level) && !holderOf(slots, m, level, p) && !(level === m.postLevel && p === m.post));
  return (
    <div className="member-offer">
      <div className="row wrap">
        <select value={level} onChange={e => { setLevel(e.target.value); setPost(''); }}>
          {Object.entries(POST_LEVELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        <select value={post} onChange={e => setPost(e.target.value)} disabled={!open.length}>
          <option value="">{open.length ? 'Choose a post' : postArea(m, level) ? 'All filled here' : 'Address incomplete'}</option>
          {open.map(p => (
            <option key={p} value={p}>{POSTS[p]}</option>
          ))}
        </select>
        <button className="btn primary small" disabled={busy || !post} onClick={() => onSend(level, post)}>
          Send offer
        </button>
      </div>
      {postArea(m, level) ? <span className="muted small">For {postArea(m, level).label}. Only open posts are listed.</span> : null}
    </div>
  );
}

function PendingPosts({ list, slots, mayDecide, onChange }) {
  const [busy, setBusy] = useState(null);
  const [offering, setOffering] = useState(null);
  const run = async (m, action, done) => {
    setBusy(m.id);
    try {
      await action();
      tell(done);
      setOffering(null);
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
      {list.map(m => {
        const label = postLabel(m);
        const holder = holderOf(slots, m, m.postLevel, m.post);
        return (
          <div key={m.id} className="member-app">
            <div className="member-app-head">
              <div>
                <b className="member-app-name">{m.name}</b>
                <div className="muted small">
                  {m.memberId} · {area(m) || '—'}
                </div>
              </div>
              <span className="member-app-post">{label}</span>
            </div>
            {m.postNote ? <p className="member-app-note">“{m.postNote}”</p> : null}
            <div className="muted small">
              {[m.gender, age(m) ? `${age(m)} years` : null, OCCUPATIONS[m.occupation] ?? m.occupation].filter(Boolean).join(' · ')}
              {mayDecide && m.phone ? ` · +91 ${m.phone}` : ''}
            </div>
            {holder ? (
              <p className="error small">
                Already {holder.status === 'offered' ? 'offered to' : 'held by'} {holder.name || 'another member'} ({holder.memberId}). Offer another post instead.
              </p>
            ) : null}
            {mayDecide ? (
              <>
                <div className="row wrap">
                  <button className="btn primary small" disabled={busy === m.id || Boolean(holder)} onClick={() => run(m, () => approvePost(m), `${m.name} is now ${label}.`)}>
                    Confirm post
                  </button>
                  <button className="btn small" disabled={busy === m.id} onClick={() => setOffering(offering === m.id ? null : m.id)}>
                    Offer another post
                  </button>
                  <button
                    className="btn small ghost"
                    disabled={busy === m.id}
                    onClick={async () => {
                      if (await ask(`Turn down ${m.name} as ${label}? They stay a member and can apply again.`)) run(m, () => rejectPost(m), `${m.name}'s application was turned down.`);
                    }}>
                    Turn down
                  </button>
                </div>
                {offering === m.id ? (
                  <OfferForm m={m} slots={slots} busy={busy === m.id} onSend={(level, post) => run(m, () => offerPost(m, level, post), `Offer sent: ${titleOf(level, post)}. ${m.name} answers in the app.`)} />
                ) : null}
              </>
            ) : (
              <p className="muted small">A master or super admin confirms posts.</p>
            )}
          </div>
        );
      })}
    </div>
  );
}

function OffersWaiting({ list, mayDecide, onChange }) {
  if (!list.length) return <p className="empty">No offer is waiting for an answer.</p>;
  return (
    <table className="table">
      <thead>
        <tr>
          <th>Member</th>
          <th>Asked for</th>
          <th>Offered</th>
          <th>Sent</th>
          {mayDecide ? <th /> : null}
        </tr>
      </thead>
      <tbody>
        {list.map(m => (
          <tr key={m.id}>
            <td>
              <b>{m.name}</b>
              <div className="muted small">{m.memberId} · {area(m)}</div>
            </td>
            <td>{postLabel(m)}</td>
            <td>
              <b>{titleOf(m.offerLevel, m.offerPost)}</b>
            </td>
            <td className="small">{when(m.reviewedAt)}</td>
            {mayDecide ? (
              <td>
                <button
                  className="btn small ghost"
                  onClick={async () => {
                    if (!(await ask(`Withdraw the offer to ${m.name}? Their application goes back to "Posts to confirm".`))) return;
                    try {
                      await withdrawOffer(m);
                      onChange();
                    } catch (e) {
                      tell(`Not done: ${e.message}`);
                    }
                  }}>
                  Withdraw
                </button>
              </td>
            ) : null}
          </tr>
        ))}
      </tbody>
    </table>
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

function MembersView({ members, slots, onChange }) {
  const { admin } = useSession();
  const mayDecide = can.manageUsers(admin.role);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [state, setState] = useState('');

  const sorted = useMemo(() => [...members].sort((a, b) => millis(b.joinedAt) - millis(a.joinedAt)), [members]);
  const pending = sorted.filter(m => m.role === 'post' && (m.postStatus || 'pending') === 'pending');
  const offered = sorted.filter(m => m.postStatus === 'offered');
  const bearers = sorted.filter(m => m.role === 'post' && m.postStatus === 'approved');
  const states = useMemo(() => [...new Set(sorted.map(m => m.state).filter(Boolean))].sort(), [sorted]);
  const thisMonth = sorted.filter(m => Date.now() - millis(m.joinedAt) < 30 * 86_400_000).length;

  const needle = q.trim().toLowerCase();
  const shown = sorted.filter(m => {
    if (filter === 'pending' && !pending.includes(m)) return false;
    if (filter === 'offered' && !offered.includes(m)) return false;
    if (filter === 'bearers' && !bearers.includes(m)) return false;
    if (filter === 'members' && m.role === 'post') return false;
    if (state && m.state !== state) return false;
    if (!needle) return true;
    return `${m.name} ${m.fatherName} ${m.memberId} ${m.district} ${m.village} ${String(m.phone ?? '').slice(-4)} ${postLabel(m) ?? ''}`.toLowerCase().includes(needle);
  });

  const takeOff = async m => {
    if (!(await ask(`Take ${m.name} off as ${postLabel(m)}? The post opens for others in ${postArea(m, m.postLevel)?.label ?? 'their area'}; they stay a member.`))) return;
    try {
      await removeFromPost(m);
      onChange();
    } catch (e) {
      tell(`Not done: ${e.message}`);
    }
  };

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
        <PendingPosts list={pending} slots={slots} mayDecide={mayDecide} onChange={onChange} />
      </div>

      <div className="card">
        <h2>
          Offers waiting for an answer {offered.length ? <span className="member-count">{offered.length}</span> : null}
        </h2>
        <p className="muted small">The member sees the offer in the app's Parishad tab. Accepting makes them the holder; declining frees the post and they stay a member.</p>
        <OffersWaiting list={offered} mayDecide={mayDecide} onChange={onChange} />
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
                {mayDecide ? <th /> : null}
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
                  {mayDecide ? (
                    <td className="row">
                      {m.postStatus === 'approved' ? (
                        <button className="btn small" onClick={() => takeOff(m)}>
                          Remove from post
                        </button>
                      ) : null}
                      {can.super(admin.role) ? (
                        <button className="btn small danger" onClick={() => remove(m)}>
                          Remove
                        </button>
                      ) : null}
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
  const members = useLoad(async () => {
    const [list, posts] = await Promise.all([listMembers(), listPosts().catch(() => [])]);
    return { list, slots: new Map(posts.map(p => [p.id, p])) };
  });
  return (
    <>
      <h1>
        <Tr>Parishad members</Tr>
      </h1>
      <p className="muted">Everyone who joined Vishwa Yadav Parishad from the app, and applications for posts. Members agreed that the Parishad may contact them.</p>
      <Loadable state={members} empty="Nobody has joined yet. Members appear here as soon as they fill in the form in the app's Parishad tab.">
        {data => <MembersView members={data.list} slots={data.slots} onChange={members.reload} />}
      </Loadable>
    </>
  );
}

