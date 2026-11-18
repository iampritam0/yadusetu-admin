// Review and approval (Phase 12 items 16–17): items sent to review, what changed against the
// published version, the publish checklist, and Approve & publish / Return with a note.
import { Tr } from '../i18n';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSession } from '../App';
import { approveAndPublish, can, listInReview, returnToAuthor } from '../services/data';
import { checklist } from '../services/appItem';
import { compareForms, diffWords } from '../services/diff';
import { Loadable, useLoad, when } from '../components/ui';

function Diff({ before, after }) {
  return (
    <p className="diff">
      {diffWords(before, after).map((part, i) =>
        part.op === 'same' ? <span key={i}>{part.text}</span> : part.op === 'add' ? <ins key={i}>{part.text}</ins> : <del key={i}>{part.text}</del>,
      )}
    </p>
  );
}

function ReviewDetail({ row, onDone }) {
  const { admin, user } = useSession();
  const form = useMemo(() => JSON.parse(row.json), [row.json]);
  const published = useMemo(() => (row.publishedJson ? JSON.parse(row.publishedJson) : null), [row.publishedJson]);
  const fields = useMemo(() => compareForms(published, form), [published, form]);
  const checks = checklist(form);
  const ready = checks.every(([, ok]) => ok);
  const own = row.authorUid === user.uid;
  const mayApprove = can.publish(admin.role) && (!own || can.super(admin.role));
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const [showAll, setShowAll] = useState(!published);

  const act = async kind => {
    if (kind === 'approve' && !window.confirm(`Approve "${form.title?.en}" and publish ${form.module} to every phone?`)) return;
    setBusy(true);
    try {
      if (kind === 'approve') {
        const r = await approveAndPublish(form);
        onDone(`"${form.title?.en}" approved. Published ${form.module}: ${r.items} items; phones get it within about 5 minutes.`);
      } else {
        await returnToAuthor(form, note.trim());
        onDone(`"${form.title?.en}" returned to the author with your note.`);
      }
    } catch (e) {
      setMessage(`Not done: ${e.message}`);
    } finally {
      setBusy(false);
    }
  };

  const shown = showAll ? fields : fields.filter(f => f.changed);
  return (
    <div className="editor">
      <div className="card">
        <div className="row between">
          <h2>{form.title?.en || form.id}</h2>
          <Link to={form.type === 'gaushalaVerification' ? '/gaushala' : `/content/${encodeURIComponent(form.id)}`} className="btn small">
            Open in editor
          </Link>
        </div>
        <p className="muted small">
          {published ? 'Edit of a published item: changes are highlighted.' : 'New item: nothing published before.'} Last saved {when(row.updatedAt)}.
        </p>
        {published ? (
          <label className="switch small">
            <input type="checkbox" checked={showAll} onChange={e => setShowAll(e.target.checked)} /> Show unchanged fields too
          </label>
        ) : null}
        {shown.length === 0 ? <p className="empty">No field differs from the published version.</p> : null}
        {shown.map(f => (
          <div key={f.label} className={`diff-field ${f.changed ? 'changed' : ''}`}>
            <div className="diff-label">
              {f.label}
              {f.changed && published ? <span className="pill pill-review">changed</span> : null}
            </div>
            {published ? <Diff before={f.before} after={f.after} /> : <p className="diff">{f.after || <span className="muted">—</span>}</p>}
          </div>
        ))}
      </div>
      <aside className="editor-rail card">
        <h3>Publish checklist</h3>
        <ul className="checks">
          {checks.map(([label, ok]) => (
            <li key={label} className={ok ? 'yes' : 'no'}>
              {ok ? '✓' : '✗'} {label}
            </li>
          ))}
        </ul>
        {can.publish(admin.role) ? (
          <>
            <button className="btn primary" disabled={busy || !ready || !mayApprove} onClick={() => act('approve')}>
              <Tr>{'Approve & publish'}</Tr>
            </button>
            {!mayApprove && own ? <p className="muted small">Four-eyes rule: another reviewer must approve your own item.</p> : null}
            <div className="field">
              <label>Note for the author</label>
              <textarea rows={4} value={note} onChange={e => setNote(e.target.value)} placeholder="What needs fixing before it can go out" />
            </div>
            <button className="btn" disabled={busy || !note.trim()} onClick={() => act('return')}>
              <Tr>Return with note</Tr>
            </button>
          </>
        ) : (
          <p className="muted small">Reviewers and super admins approve items.</p>
        )}
        {message ? <p className="ok">{message}</p> : null}
      </aside>
    </div>
  );
}

export default function ReviewPage() {
  const state = useLoad(listInReview);
  const [selected, setSelected] = useState(null);
  const [flash, setFlash] = useState(null);
  return (
    <>
      <h1>
        <Tr>Review queue</Tr>
      </h1>
      <p className="muted">Items editors sent for review. Approving publishes the module to the app straight away.</p>
      {flash ? <p className="ok">{flash}</p> : null}
      <Loadable state={state} empty="Nothing waiting for review.">
        {rows => {
          const row = rows.find(r => r.id === selected) ?? rows[0];
          return (
            <>
              <div className="tabs wrap">
                {rows.map(r => (
                  <button key={r.id} className={r.id === row.id ? 'tab on' : 'tab'} onClick={() => setSelected(r.id)}>
                    {r.title} <span className="muted small">· {r.module}</span>
                  </button>
                ))}
              </div>
              <ReviewDetail key={row.id + String(row.updatedAt?.seconds)} row={row} onDone={msg => { setFlash(msg); setSelected(null); state.reload(); }} />
            </>
          );
        }}
      </Loadable>
    </>
  );
}
