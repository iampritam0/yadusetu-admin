import { Tr } from '../i18n';
import { Link, useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import { useSession } from '../App';
import { MODULES, can, listContent, publishModule, saveContent, moduleName } from '../services/data';
import { checklist } from '../services/appItem';
import { Loadable, StatusPill, useLoad, when } from '../components/ui';
import { ask, Notice } from '../components/feedback';

// Runs `action` on each selected row, one at a time, and reports what was done and skipped.
export async function runBulk(rows, action) {
  const done = [];
  const skipped = [];
  for (const row of rows) {
    try {
      const why = await action(row);
      if (why) skipped.push(`${row.id}: ${why}`);
      else done.push(row);
    } catch (e) {
      skipped.push(`${row.id}: ${e.message}`);
    }
  }
  return { done, skipped };
}

export default function ContentListPage() {
  const { admin, user } = useSession();
  const [params, setParams] = useSearchParams();
  const module = params.get('module') ?? '';
  const status = params.get('status') ?? '';
  const state = useLoad(() => listContent({ module: module || undefined, status: status || undefined }), [module, status]);
  const [message, setMessage] = useState(null);
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState(() => new Set());
  const [busy, setBusy] = useState(false);
  const set = (key, value) => {
    const next = new URLSearchParams(params);
    value ? next.set(key, value) : next.delete(key);
    setParams(next);
    setSelected(new Set());
  };
  const publish = async () => {
    if (!await ask(`Publish every approved item of "${module}" to the app?`)) return;
    try {
      const r = await publishModule(module, 'Published from content list');
      setMessage(`Published ${module}: ${r.items} items, ${r.removed} hidden.`);
    } catch (e) {
      setMessage(`Publish failed: ${e.message}`);
    }
  };

  const bulk = async (kind, rows) => {
    const label = kind === 'review' ? 'Send to review' : 'Approve and publish';
    if (!await ask(`${label}: ${rows.length} item(s)?`)) return;
    setBusy(true);
    const { done, skipped } = await runBulk(rows, async row => {
      const form = JSON.parse(row.json);
      if (!checklist(form).every(([, ok]) => ok)) return 'publish checklist not complete';
      if (kind === 'review') {
        if (row.status !== 'draft') return `is ${row.status}, not a draft`;
        await saveContent(form, 'review');
        return null;
      }
      if (row.status !== 'review') return `is ${row.status}, not in review`;
      if (row.authorUid === user.uid && !can.super(admin.role)) return 'four-eyes rule: your own item';
      await saveContent(form, 'published');
      return null;
    });
    if (kind === 'approve') {
      for (const m of new Set(done.map(r => r.module))) await publishModule(m, `Bulk approval (${done.length})`).catch(() => skipped.push(`${m}: publish failed`));
    }
    setMessage(`${label}: ${done.length} done${skipped.length ? `; skipped ${skipped.length} (${skipped.join('; ')})` : ''}.`);
    setSelected(new Set());
    setBusy(false);
    state.reload();
  };

  return (
    <>
      <div className="row between">
        <h1>
        <Tr>Content</Tr>
      </h1>
        <Link to="/content/new" className="btn primary">
          New item
        </Link>
      </div>
      <div className="filters">
        <input placeholder="Search title or id" value={q} onChange={e => setQ(e.target.value)} style={{ maxWidth: 260 }} />
        <select value={module} onChange={e => set('module', e.target.value)}>
          <option value="">All modules</option>
          {MODULES.map(m => (
            <option key={m} value={m}>{moduleName(m)}</option>
          ))}
        </select>
        <select value={status} onChange={e => set('status', e.target.value)}>
          <option value="">Any status</option>
          {['draft', 'review', 'published', 'removed', 'archived'].map(s => (
            <option key={s}>{s}</option>
          ))}
        </select>
        {module && can.publish(admin.role) ? (
          <button className="btn" onClick={publish}>
            Publish {module} to app
          </button>
        ) : null}
      </div>
      <Notice text={message} />
      <Loadable state={state} empty="No content matches. Items you create or override appear here.">
        {items => {
          const needle = q.trim().toLowerCase();
          const shown = needle ? items.filter(i => `${i.title} ${i.id}`.toLowerCase().includes(needle)) : items;
          const chosen = shown.filter(i => selected.has(i.id));
          const toggle = (id, on) =>
            setSelected(s => {
              const next = new Set(s);
              if (on) next.add(id);
              else next.delete(id);
              return next;
            });
          return (
            <>
              {chosen.length ? (
                <div className="bulk-bar">
                  <b>{chosen.length} selected</b>
                  {can.edit(admin.role) ? (
                    <button className="btn small" disabled={busy} onClick={() => bulk('review', chosen)}>
                      Send to review
                    </button>
                  ) : null}
                  {can.publish(admin.role) ? (
                    <button className="btn small primary" disabled={busy} onClick={() => bulk('approve', chosen)}>
                      Approve &amp; publish
                    </button>
                  ) : null}
                  <button className="btn small ghost" onClick={() => setSelected(new Set())}>
                    Clear
                  </button>
                </div>
              ) : null}
              <table className="table">
                <thead>
                  <tr>
                    <th>
                      <input
                        type="checkbox"
                        aria-label="Select all"
                        checked={shown.length > 0 && chosen.length === shown.length}
                        onChange={e => setSelected(e.target.checked ? new Set(shown.map(i => i.id)) : new Set())}
                      />
                    </th>
                    <th>Title</th>
                    <th>Module</th>
                    <th>Status</th>
                    <th>Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map(item => (
                    <tr key={item.id}>
                      <td>
                        <input type="checkbox" aria-label={`Select ${item.title}`} checked={selected.has(item.id)} onChange={e => toggle(item.id, e.target.checked)} />
                      </td>
                      <td>
                        <Link to={item.module === 'gaushala' ? '/gaushala' : `/content/${encodeURIComponent(item.id)}`}>{item.title}</Link>
                        <div className="muted small">
                          {item.id}
                          {item.autoNews ? ' · Added automatically from a news search' : ''}
                        </div>
                        {item.reviewNote && item.status === 'draft' ? <div className="small error">Returned: {item.reviewNote}</div> : null}
                      </td>
                      <td>{item.module}</td>
                      <td>
                        <StatusPill status={item.status} />
                      </td>
                      <td className="small">{when(item.updatedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          );
        }}
      </Loadable>
    </>
  );
}
