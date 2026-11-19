// A section's categories (name, icon, order) and, for History, its timeline. Starts from what the
// app has; saved like content (draft → review → approve & publish) and sent with the section.
import { Tr } from '../i18n';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useSession } from '../App';
import { MODULES, can, getFullModule, getModuleMeta, publishModule, saveModuleMeta } from '../services/data';
import { checklist } from '../services/appItem';
import { FieldEditor, label } from '../components/FieldEditor';
import { StatusPill, Skeleton } from '../components/ui';
import { Notice } from '../components/feedback';

const ITEM_MODULES = MODULES.filter(m => m !== 'population');

export default function CategoriesPage() {
  const [params, setParams] = useSearchParams();
  const module = params.get('module') || 'history';
  return (
    <>
      <h1>
        <Tr>Sections & categories</Tr>
      </h1>
      <p className="muted">Rename, reorder, add or remove the categories of a section. Items keep their category key, so give a new category's items that key in App items.</p>
      <div className="filters">
        <select value={module} onChange={e => setParams({ module: e.target.value })}>
          {ITEM_MODULES.map(m => (
            <option key={m} value={m}>
              {label(m)}
            </option>
          ))}
        </select>
      </div>
      <MetaEditor key={module} module={module} />
    </>
  );
}

function MetaEditor({ module }) {
  const { admin } = useSession();
  const [base, setBase] = useState(null);
  const [form, setForm] = useState(null);
  const [status, setStatus] = useState(null);
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    Promise.all([getFullModule(module), getModuleMeta(module)])
      .then(([full, saved]) => {
        if (!live) return;
        setBase(full);
        setStatus(saved?.status ?? null);
        setForm({ id: `meta-${module}`, module, type: 'moduleMeta', categories: saved?.categories ?? full.categories ?? [], timeline: saved?.timeline ?? full.timeline ?? [] });
      })
      .catch(e => live && setMessage(`Could not load: ${e.message}`));
    return () => {
      live = false;
    };
  }, [module]);

  const counts = useMemo(() => {
    const out = {};
    (base?.items ?? []).forEach(i => (out[i.category] = (out[i.category] ?? 0) + 1));
    return out;
  }, [base]);
  if (!form) return message ? <p className="error">{message}</p> : <Skeleton />;
  const checks = checklist(form);
  const ready = checks.every(([, ok]) => ok);
  const orphan = Object.keys(counts).filter(k => k && k !== 'undefined' && !form.categories.some(c => c.key === k));

  const save = async next => {
    setBusy(true);
    try {
      await saveModuleMeta(module, { categories: form.categories, timeline: form.timeline }, next);
      setStatus(next);
      if (next === 'published') {
        await publishModule(module, `Categories of ${module}`);
        setMessage('Published. Phones show the new categories within about 5 minutes.');
      } else setMessage(next === 'review' ? 'Sent to review.' : 'Saved as draft.');
    } catch (e) {
      setMessage(`Not saved: ${e.message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="editor">
      <div className="editor-main">
        <Notice text={message} />
        <div className="card">
          <h2>Categories</h2>
          {form.categories.length === 0 ? <p className="muted small">This section has no categories in the app.</p> : null}
          <FieldEditor name="categories" value={form.categories} template={base.categories} onChange={categories => setForm(f => ({ ...f, categories }))} />
          <p className="muted small">
            Items per category key: {Object.entries(counts).filter(([k]) => k && k !== 'undefined').map(([k, n]) => `${k} ${n}`).join(' · ') || 'none'}
          </p>
          {orphan.length ? <p className="error small">Items with these keys would have no category: {orphan.join(', ')}</p> : null}
        </div>
        {form.timeline.length || base.timeline?.length ? (
          <div className="card">
            <h2>Timeline</h2>
            <FieldEditor name="timeline" value={form.timeline} template={base.timeline} onChange={timeline => setForm(f => ({ ...f, timeline }))} />
          </div>
        ) : null}
      </div>
      <aside className="editor-rail card">
        <p>
          Status: <StatusPill status={status ?? 'in app'} />
        </p>
        <ul className="checks">
          {checks.map(([text, ok]) => (
            <li key={text} className={ok ? 'yes' : 'no'}>
              {ok ? '✓' : '✗'} {text}
            </li>
          ))}
        </ul>
        {can.edit(admin.role) ? (
          <>
            <button className="btn" disabled={busy} onClick={() => save('draft')}>
              <Tr>Save draft</Tr>
            </button>
            <button className="btn" disabled={busy || !ready} onClick={() => save('review')}>
              <Tr>Send to review</Tr>
            </button>
          </>
        ) : null}
        {can.super(admin.role) ? (
          <button className="btn primary" disabled={busy || !ready} onClick={() => save('published')}>
            Approve & publish
          </button>
        ) : null}
        {can.publish(admin.role) && !can.super(admin.role) ? <p className="muted small">Send it for approval: another Master or the Super admin approves it in the Review queue.</p> : null}
      </aside>
    </div>
  );
}
