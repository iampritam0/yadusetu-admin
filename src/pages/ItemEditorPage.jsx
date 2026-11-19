// Edit any app item as a whole, whatever its type (battle, soldier, place, festival, gaushala,
// seva, achievement, person, article…): it opens with every field the app has, filled in.
//   /items/:module/:id                     edit an app item (or a new one made here)
//   /items/:module/new?type=battle         new item, shaped like the module's first item of that type
//   /items/:module/new?from=<id>           new item copied from another one
// Saving follows the usual review rules (editor → review → reviewer approves and publishes).
import { Tr } from '../i18n';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useSession } from '../App';
import { can, getAppItem, getContent, getFullModule, hideItem, publishModule, rawForm, restoreItem, saveContent } from '../services/data';
import { checklist, toAppItem } from '../services/appItem';
import { ItemFields, JsonBox, blank } from '../components/FieldEditor';
import { Skeleton, StatusPill, useUnsavedWarning } from '../components/ui';
import { clearLocalDraft, loadLocalDraft, saveLocalDraft } from '../services/localDraft';
import { ask, Notice } from '../components/feedback';

const KEEP_ON_COPY = ['icon', 'tone', 'category', 'era', 'evidence', 'status'];
const PREFIX = { battles: 'k', history: 'h', personalities: 'p', ahirRegiment: 'ar', gaushala: 'g', culture: 'c', achievements: 'a', seva: 's', events: 'e', news: 'n' };

// A new item shaped like `template`: same fields, empty values, a few settings kept.
export function newFrom(template, { module, type, copy = false }) {
  const base = copy ? structuredClone(template) : blank(template);
  for (const k of KEEP_ON_COPY) if (template[k] !== undefined) base[k] = template[k];
  return { ...base, id: '', module, type: type ?? template.type };
}

export default function ItemEditorPage() {
  const { module, id: routeId } = useParams();
  const [params] = useSearchParams();
  const isNew = routeId === 'new';
  const navigate = useNavigate();
  const { admin, user } = useSession();
  const [form, setForm] = useState(null);
  const [template, setTemplate] = useState(null);
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const [advanced, setAdvanced] = useState(false);
  const [restore, setRestore] = useState(null);
  const [dirty, setDirty] = useState(false);
  const draftKey = `item:${module}:${routeId}`;

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        if (isNew) {
          const full = await getFullModule(module);
          const from = params.get('from');
          const type = params.get('type');
          const source = from ? full.items.find(i => i.id === from) : full.items.find(i => i.type === type);
          if (!source) throw new Error(from ? `No app item "${from}" in ${module}.` : `No ${type} in ${module} to copy the fields from.`);
          if (!live) return;
          setTemplate(source);
          setForm(rawForm(newFrom(source, { module, type: source.type, copy: Boolean(from) })));
        } else {
          const [saved, appItem] = await Promise.all([getContent(routeId), getAppItem(module, routeId)]);
          if (!live) return;
          const savedForm = saved ? JSON.parse(saved.json) : null;
          const oldForm = savedForm && !savedForm.raw && saved.status !== 'removed' && saved.status !== 'archived';
          // Made in the older form editor and not in the app: keep editing it there.
          if (oldForm && !appItem) {
            navigate(`/content/${encodeURIComponent(routeId)}`, { replace: true });
            return;
          }
          // Changed earlier in the form editor or Gaushala verification: start from the app's version
          // with that change applied, so nothing is lost when it is saved from here.
          if (oldForm) setForm(rawForm({ ...appItem, ...toAppItem(savedForm).item, id: appItem.id, module, type: appItem.type }));
          else if (savedForm?.raw) setForm(savedForm);
          else if (appItem) setForm(rawForm(appItem));
          else if (saved?.previousJson && JSON.parse(saved.previousJson).raw) setForm(JSON.parse(saved.previousJson));
          else throw new Error(`No item "${routeId}" in ${module}.`);
          setTemplate(appItem);
          if (saved) setMeta({ status: saved.status, authorUid: saved.authorUid, reviewNote: saved.reviewNote, updatedAt: saved.updatedAt });
        }
        const local = loadLocalDraft(draftKey);
        const savedAt = isNew ? 0 : (await getContent(routeId))?.updatedAt?.toMillis?.() ?? 0;
        if (local && local.at > savedAt && live) setRestore(local);
      } catch (e) {
        if (live) setError(e.message);
      }
    })();
    return () => {
      live = false;
    };
  }, [module, routeId, isNew, params, navigate, draftKey]);

  useEffect(() => {
    if (!form || restore || !dirty) return undefined;
    const timer = setTimeout(() => saveLocalDraft(draftKey, form), 800);
    return () => clearTimeout(timer);
  }, [form, restore, dirty, draftKey]);

  const checks = useMemo(() => (form ? checklist(form) : []), [form]);
  useUnsavedWarning(dirty);
  if (error) return <p className="error">{error}</p>;
  if (!form)
    return (
      <>
        <p className="muted small">Loading the app's data for {module}…</p>
        <Skeleton rows={8} />
      </>
    );

  const ready = checks.every(([, ok]) => ok);
  const own = meta?.authorUid === user.uid;
  const mayApprove = can.publish(admin.role) && (!own || can.super(admin.role)) && (meta || can.super(admin.role));
  const setItem = item => {
    setDirty(true);
    setForm(f => rawForm(item, f.sources));
  };
  const setSources = sources => {
    setDirty(true);
    setForm(f => ({ ...f, sources }));
  };

  const save = async status => {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(form.item.id)) {
      setMessage('Id: lowercase letters, numbers and dashes only.');
      return;
    }
    if (isNew) {
      const full = await getFullModule(module);
      const taken = full.items.some(i => i.id === form.item.id) || (await getContent(form.item.id));
      if (taken) {
        setMessage(`Id "${form.item.id}" is already used. Choose another.`);
        return;
      }
    }
    setBusy(true);
    try {
      const out = { ...form, id: form.item.id, sources: (form.sources ?? []).map((s, i) => ({ ...s, id: s.id || `adm-${form.item.id}-${i}` })) };
      await saveContent(out, status);
      clearLocalDraft(draftKey);
      setDirty(false);
      setMeta(m => ({ ...m, status, authorUid: m?.authorUid ?? user.uid }));
      if (status === 'published') {
        const r = await publishModule(module, `Published ${form.item.id}`);
        setMessage(`Published. ${module} now has ${r.items} changed items; phones get it within about 5 minutes.`);
      } else setMessage(status === 'review' ? 'Sent to review. A reviewer approves it from the Review queue.' : 'Saved as draft.');
      if (isNew) navigate(`/items/${module}/${form.item.id}`, { replace: true });
    } catch (e) {
      setMessage(`Not saved: ${e.message}`);
    } finally {
      setBusy(false);
    }
  };

  const hidden = meta?.status === 'removed';
  return (
    <div className="editor">
      <div className="editor-main">
        <h1>
          <Tr>{isNew ? 'New item' : 'Edit item'}</Tr>
        </h1>
        <p className="muted">
          {module} · {form.type}
          {template && !isNew ? ' · every field the app has for this item is below' : ''}
        </p>
        <Notice text={message} />
        {hidden ? <p className="review-note">This item is hidden from the app. Restore it to show the app's version again.</p> : null}
        {meta?.reviewNote && meta.status === 'draft' ? (
          <div className="review-note">
            <b>Returned by reviewer:</b> {meta.reviewNote}
          </div>
        ) : null}
        {restore ? (
          <div className="review-note row between">
            <span>Unsaved changes from {new Date(restore.at).toLocaleString('en-IN')} are kept in this browser.</span>
            <span className="row">
              <button className="btn small primary" onClick={() => { setForm(restore.form); setRestore(null); }}>
                Restore
              </button>
              <button className="btn small ghost" onClick={() => { clearLocalDraft(draftKey); setRestore(null); }}>
                Discard
              </button>
            </span>
          </div>
        ) : null}

        <div className="card">
          <div className="field">
            <label>Id</label>
            <input
              value={form.item.id}
              disabled={!isNew}
              placeholder={`e.g. ${PREFIX[module] ?? 'x'}-new-item`}
              onChange={e => setItem({ ...form.item, id: e.target.value.trim().toLowerCase() })}
            />
          </div>
          <ItemFields item={form.item} template={template} onChange={setItem} />
        </div>

        <div className="card">
          <h2>New sources</h2>
          <p className="muted small">Sources the app already lists for this item stay. Add any new one you used for this change.</p>
          {(form.sources ?? []).map((s, i) => (
            <div className="grid4" key={i}>
              <input placeholder="Title" value={s.title?.en ?? ''} onChange={e => setSources(form.sources.map((x, j) => (j === i ? { ...x, title: { en: e.target.value, hi: e.target.value } } : x)))} />
              <input placeholder="https://…" value={s.url ?? ''} onChange={e => setSources(form.sources.map((x, j) => (j === i ? { ...x, url: e.target.value.trim() } : x)))} />
              <input placeholder="Publisher" value={s.publisher ?? ''} onChange={e => setSources(form.sources.map((x, j) => (j === i ? { ...x, publisher: e.target.value } : x)))} />
              <button className="btn small ghost" onClick={() => setSources(form.sources.filter((_, j) => j !== i))}>
                ✕
              </button>
            </div>
          ))}
          <button className="btn small" onClick={() => setSources([...(form.sources ?? []), { kind: 'web', title: { en: '', hi: '' }, publisher: '', year: 'Online', url: '' }])}>
            + Add source
          </button>
        </div>

        <div className="card">
          <label className="switch small">
            <input type="checkbox" checked={advanced} onChange={e => setAdvanced(e.target.checked)} /> Advanced: edit as JSON
          </label>
          {advanced ? <JsonBox key={form.item.id} item={form.item} onChange={item => setItem({ ...item, id: form.item.id, module, type: form.type })} /> : null}
        </div>
      </div>

      <aside className="editor-rail card">
        <p>
          Status: <StatusPill status={meta?.status ?? (isNew ? 'new' : 'in app')} />
        </p>
        <h3>Publish checklist</h3>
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
        {can.publish(admin.role) ? (
          <button className="btn primary" disabled={busy || !ready || !mayApprove} onClick={() => save('published')} title={!mayApprove ? 'Four-eyes rule: someone else must approve your own change' : ''}>
            Approve & publish
          </button>
        ) : null}
        {can.publish(admin.role) && !can.super(admin.role) ? <p className="muted small">Four-eyes rule: save a draft; another reviewer approves it.</p> : null}
        {!isNew ? (
          <Link className="btn ghost" to={`/items/${module}/new?from=${encodeURIComponent(form.item.id)}`}>
            Copy as new item
          </Link>
        ) : null}
        {can.publish(admin.role) && !isNew && !hidden ? (
          <button
            className="btn danger"
            disabled={busy}
            onClick={async () => {
              if (!await ask(`Remove "${form.item.id}" from the app? You can restore it later from App items → Hidden.`)) return;
              setBusy(true);
              try {
                await hideItem(form.item.id, module, 'Removed from item editor');
                await publishModule(module, `Removed ${form.item.id}`);
                setMeta(m => ({ ...m, status: 'removed' }));
                setMessage('Removed from the app. Phones drop it within about 5 minutes.');
              } catch (e) {
                setMessage(`Not removed: ${e.message}`);
              } finally {
                setBusy(false);
              }
            }}>
            Remove from app
          </button>
        ) : null}
        {can.publish(admin.role) && hidden ? (
          <button
            className="btn"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                const bundled = Boolean(template);
                await restoreItem(form.item.id, module, { bundled });
                setMeta(m => ({ ...m, status: bundled ? 'archived' : 'draft' }));
                setMessage(bundled ? "Restored: the app shows its own version again. Edit and publish to change it." : 'Restored as a draft. Approve & publish it to show it in the app again.');
              } catch (e) {
                setMessage(`Not restored: ${e.message}`);
              } finally {
                setBusy(false);
              }
            }}>
            Restore to app
          </button>
        ) : null}
      </aside>
    </div>
  );
}
