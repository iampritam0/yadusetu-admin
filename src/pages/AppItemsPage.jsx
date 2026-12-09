// Every item the app has, per section: search, open any item with all its fields, add a new item
// of any type the section has, and see or restore removed items.
import { Tr } from '../i18n';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CONTENT_MODULES, getCatalog, getFullModule, listContent, moduleName } from '../services/data';
import { EVENT_WHEN, eventStatusOf, eventWhen } from '../services/appItem';
import { Loadable, StatusPill, useLoad } from '../components/ui';
import { label } from '../components/FieldEditor';

const SHOWN = 200;
const ITEM_MODULES = CONTENT_MODULES;

// An event's date and status from a saved panel edit: a whole-item edit or the event form.
function savedEvent(json) {
  try {
    const form = JSON.parse(json);
    if (form.raw) return form.item?.event ?? null;
    return form.eventDate ? { start: form.eventDate, status: eventStatusOf(form) } : null;
  } catch {
    return null;
  }
}

async function loadSection(module) {
  const [catalog, saved, full] = await Promise.all([getCatalog(module), listContent({ module }), module === 'events' ? getFullModule('events') : null]);
  const status = new Map(saved.filter(d => !d.id.startsWith('meta-')).map(d => [d.id, d.status]));
  const rows = catalog.rows.map(r => ({ ...r, status: status.get(r.id) ?? null, inApp: true }));
  const known = new Set(rows.map(r => r.id));
  // Items made in the panel that the app does not have yet.
  for (const d of saved) {
    if (known.has(d.id) || d.id.startsWith('meta-')) continue;
    const form = JSON.parse(d.json);
    if (!form.raw) continue;
    rows.unshift({ id: d.id, type: form.type, category: form.item.category ?? '', title: form.title ?? { en: d.id, hi: '' }, status: d.status, inApp: false });
  }
  // Events: the date and the status the app shows, panel edits first, then the bundled item.
  if (module === 'events') {
    const bundled = new Map((full?.items ?? []).map(i => [i.id, i.event]));
    const edited = new Map(saved.map(d => [d.id, savedEvent(d.json)]));
    for (const r of rows) {
      const event = edited.get(r.id) ?? bundled.get(r.id) ?? null;
      r.start = event?.start ?? '';
      r.when = event ? eventWhen(event) : '';
    }
  }
  return { rows, builtAt: catalog.builtAt };
}

export default function AppItemsPage() {
  const [params, setParams] = useSearchParams();
  const module = params.get('module') || 'history';
  const state = useLoad(() => loadSection(module), [module]);
  return (
    <>
      <h1>
        <Tr>App items</Tr>
      </h1>
      <p className="muted">Everything the app shows in a section. Open any item to change every field, copy it as a new one, or remove it from the app.</p>
      <div className="filters">
        <select value={module} onChange={e => setParams({ module: e.target.value })}>
          {ITEM_MODULES.map(m => (
            <option key={m} value={m}>
              {moduleName(m)}
            </option>
          ))}
        </select>
        <Link className="btn small ghost" to={`/categories?module=${module}`}>
          Categories of this section
        </Link>
      </div>
      <Loadable state={state} empty="The app catalog is not uploaded yet (node tools/catalog/build.mjs --upload in the yadusetu repo).">
        {data => <Section module={module} data={data} />}
      </Loadable>
    </>
  );
}

function Section({ module, data }) {
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [show, setShow] = useState('all');
  const [when, setWhen] = useState('');
  const isEvents = module === 'events';
  const types = useMemo(() => [...new Set(data.rows.map(r => r.type))].filter(Boolean), [data.rows]);
  const needle = q.trim().toLowerCase();
  const filtered = data.rows.filter(
    r =>
      (!type || r.type === type) &&
      (show === 'all' || (show === 'changed' ? r.status && r.status !== 'removed' && r.status !== 'archived' : r.status === 'removed')) &&
      (!when || r.when === when) &&
      (!needle || `${r.id} ${r.title?.en ?? ''} ${r.title?.hi ?? ''} ${r.category ?? ''} ${r.place?.en ?? ''}`.toLowerCase().includes(needle)),
  );
  // Upcoming soonest first; completed (and the rest) newest first.
  if (isEvents && when) filtered.sort((a, b) => (when === 'upcoming' ? 1 : -1) * String(a.start).localeCompare(String(b.start)));
  const counts = isEvents ? data.rows.reduce((acc, r) => ({ ...acc, [r.when]: (acc[r.when] ?? 0) + 1 }), {}) : {};
  return (
    <>
      <div className="row wrap">
        {types.map(t => (
          <Link key={t} className="btn small primary" to={`/items/${module}/new?type=${t}`}>
            + New {label(t).toLowerCase()}
          </Link>
        ))}
      </div>
      <div className="filters">
        <input placeholder="Search title, id or category" value={q} onChange={e => setQ(e.target.value)} />
        <select value={type} onChange={e => setType(e.target.value)}>
          <option value="">All types</option>
          {types.map(t => (
            <option key={t} value={t}>
              {label(t)}
            </option>
          ))}
        </select>
        <select value={show} onChange={e => setShow(e.target.value)}>
          <option value="all">All items</option>
          <option value="changed">Changed in the panel</option>
          <option value="removed">Removed from the app</option>
        </select>
        {isEvents ? (
          <select value={when} onChange={e => setWhen(e.target.value)} aria-label="Upcoming or completed">
            <option value="">Upcoming and completed</option>
            {Object.entries(EVENT_WHEN).map(([key, name]) => (
              <option key={key} value={key}>
                {name} ({counts[key] ?? 0})
              </option>
            ))}
          </select>
        ) : null}
      </div>
      <p className="muted small">
        {filtered.length} of {data.rows.length} items{filtered.length > SHOWN ? `, first ${SHOWN} shown. Search to narrow down.` : ''}
      </p>
      <table className="table">
        <thead>
          <tr>
            <th>Title</th>
            <th>Type</th>
            <th>Category</th>
            {isEvents ? <th>Date</th> : null}
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {filtered.slice(0, SHOWN).map(r => (
            <tr key={r.id}>
              <td>
                <Link to={`/items/${module}/${encodeURIComponent(r.id)}`}>{r.title?.en || r.title?.hi || r.id}</Link>
                <div className="muted small">
                  {r.id}
                  {r.title?.hi ? ` · ${r.title.hi}` : ''}
                </div>
              </td>
              <td>{label(r.type ?? '')}</td>
              <td>{r.category}</td>
              {isEvents ? (
                <td className="small">
                  {r.start ? new Date(r.start).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                  {r.when ? <div className={`event-when ${r.when}`}>{EVENT_WHEN[r.when]}</div> : null}
                </td>
              ) : null}
              <td>{r.status ? <StatusPill status={r.status} /> : <span className="muted small">{r.inApp ? 'in app' : ''}</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
