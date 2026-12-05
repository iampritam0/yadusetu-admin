// Population figures (Phase 8). Every figure names its type, year and source; there are no
// free-typed totals. "App users" rows are created only by Recalculate and appear in the app only
// at 50+ users per region. Publishing writes them into updates/population on top of the app's own.
import { Tr } from '../i18n';
import { useMemo, useState } from 'react';
import { useSession } from '../App';
import { APP_USER_THRESHOLD, can, getCatalog, listFigures, publishModule, recalculateAppUsers, saveFigure } from '../services/data';
import { Bilingual, Loadable, useLoad } from '../components/ui';
import { ask, Notice } from '../components/feedback';

const TYPE_LABEL = { official: 'Official (census / government survey)', estimate: 'Published estimate (named source)' };
const blank = () => ({ id: '', regionId: '', type: 'official', year: '', scope: { en: '', hi: '' }, value: { en: '', hi: '' }, label: { en: '', hi: '' }, source: { en: '', hi: '' }, sourceUrl: '' });

export function figureProblems(f) {
  const p = [];
  if (!/^pf-[a-z0-9-]+$/.test(f.id)) p.push('Id like pf-in-up-2023 (lowercase, starts with pf-)');
  if (!f.regionId) p.push('Region');
  if (!['official', 'estimate'].includes(f.type)) p.push('Type must be official or estimate');
  if (!/^\d{4}(–\d{2,4})?$/.test(f.year.trim())) p.push('Year like 2021 or 2022–23');
  if (!f.value.en.trim() || !f.value.hi.trim()) p.push('Value in Hindi and English');
  if (!f.source.en.trim() || !f.source.hi.trim()) p.push('Source in Hindi and English');
  if (f.sourceUrl && !/^https:\/\/\S+$/.test(f.sourceUrl)) p.push('Source link must start with https://');
  return p;
}

function FigureForm({ initial, regions, onDone }) {
  const [f, setF] = useState(initial);
  const [message, setMessage] = useState(null);
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));
  const problems = figureProblems(f);
  const save = async () => {
    try {
      await saveFigure(f, 'published');
      onDone(`Saved ${f.id}. Publish population to send it to phones.`);
    } catch (e) {
      setMessage(`Not saved: ${e.message}`);
    }
  };
  return (
    <div className="card form">
      <div className="grid2">
        <div className="field">
          <label>Figure id *</label>
          <input value={f.id} placeholder="pf-in-up-2023" onChange={e => set('id', e.target.value.trim())} disabled={Boolean(initial.id)} />
        </div>
        <div className="field">
          <label>Region *</label>
          <select value={f.regionId} onChange={e => set('regionId', e.target.value)}>
            <option value="">Choose…</option>
            {regions.map(r => (
              <option key={r.id} value={r.id}>
                {'  '.repeat(['world', 'country', 'state', 'district'].indexOf(r.level))}
                {r.name?.en} ({r.id})
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Type *</label>
          <select value={f.type} onChange={e => set('type', e.target.value)}>
            {Object.entries(TYPE_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Year of the data *</label>
          <input value={f.year} placeholder="2021" onChange={e => set('year', e.target.value)} />
        </div>
      </div>
      <Bilingual label="Scope (what was counted)" value={f.scope} onChange={v => set('scope', v)} />
      <Bilingual label="Value (as published, e.g. 14.26% of the state population)" value={f.value} onChange={v => set('value', v)} required />
      <Bilingual label="Note under the value (optional)" value={f.label} onChange={v => set('label', v)} />
      <Bilingual label="Source (publisher, title, date)" value={f.source} onChange={v => set('source', v)} required />
      <div className="field">
        <label>Source link (https, optional)</label>
        <input value={f.sourceUrl ?? ''} onChange={e => set('sourceUrl', e.target.value.trim())} />
      </div>
      {problems.length ? (
        <ul className="checks">
          {problems.map(p => (
            <li key={p} className="no">
              ✗ {p}
            </li>
          ))}
        </ul>
      ) : null}
      <div className="row">
        <button className="btn primary" disabled={problems.length > 0} onClick={save}>
          Save figure
        </button>
        <button className="btn ghost" onClick={() => onDone(null)}>
          Cancel
        </button>
      </div>
      {message ? <p className="error">{message}</p> : null}
    </div>
  );
}

export default function PopulationPage() {
  const { admin } = useSession();
  const catalog = useLoad(() => getCatalog('population-extras'));
  const figures = useLoad(listFigures);
  const [editing, setEditing] = useState(null);
  const [flash, setFlash] = useState(null);
  const [busy, setBusy] = useState(false);
  const extras = catalog.data?.rows ?? { regions: [], figures: [] };
  const regions = extras.regions ?? [];
  const regionName = useMemo(() => Object.fromEntries(regions.map(r => [r.id, r.name?.en ?? r.id])), [regions]);

  const done = msg => {
    setEditing(null);
    if (msg) setFlash(msg);
    figures.reload();
  };
  const recalc = async () => {
    if (!await ask('Count users who shared their region and update the "app users" figures?')) return;
    setBusy(true);
    try {
      const counted = await recalculateAppUsers(regions);
      setFlash(`Recalculated ${counted.length} regions (${counted.filter(c => c.belowThreshold).length} under ${APP_USER_THRESHOLD}, shown as "fewer than ${APP_USER_THRESHOLD}"). Publish population to send it.`);
      figures.reload();
    } catch (e) {
      setFlash(`Not done: ${e.message}`);
    } finally {
      setBusy(false);
    }
  };
  const publish = async () => {
    if (!await ask('Publish population figures to every phone?')) return;
    setBusy(true);
    try {
      await publishModule('population', 'Population figures');
      setFlash('Published population. Phones get it within about 5 minutes.');
    } catch (e) {
      setFlash(`Publish failed: ${e.message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="row between">
        <h1>
        <Tr>Population figures</Tr>
      </h1>
        <div className="row">
          {can.edit(admin.role) ? (
            <button className="btn" onClick={() => setEditing(blank())}>
              Add figure
            </button>
          ) : null}
          {can.edit(admin.role) ? (
            <button className="btn" disabled={busy || !catalog.data} onClick={recalc}>
              Recalculate app users
            </button>
          ) : null}
          {can.publish(admin.role) ? (
            <button className="btn primary" disabled={busy} onClick={publish}>
              Publish population
            </button>
          ) : null}
        </div>
      </div>
      <p className="muted">Only official figures and named, published estimates. No in-house estimates. App-user counts are not population counts and show only at {APP_USER_THRESHOLD}+ users.</p>
      <Notice text={flash} />
      {editing ? <FigureForm initial={editing} regions={regions} onDone={done} /> : null}

      <h2>Added or changed in the panel</h2>
      <Loadable state={figures} empty="No figures added from the panel yet.">
        {rows => (
          <table className="table">
            <thead>
              <tr>
                <th>Region</th>
                <th>Type</th>
                <th>Year</th>
                <th>Value</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map(row => {
                const f = JSON.parse(row.json);
                return (
                  <tr key={row.id}>
                    <td>{regionName[f.regionId] ?? f.regionId}</td>
                    <td>{f.type}</td>
                    <td>{f.year}</td>
                    <td>{f.type === 'appUsers' ? (f.count ? `${f.count} users` : `fewer than ${APP_USER_THRESHOLD}`) : f.value?.en}</td>
                    <td>
                      <span className={`pill pill-${row.status}`}>{row.status}</span>
                    </td>
                    <td className="actions">
                      {can.edit(admin.role) && f.type !== 'appUsers' ? (
                        <button className="btn small" onClick={() => setEditing({ ...blank(), ...f })}>
                          Edit
                        </button>
                      ) : null}
                      {can.publish(admin.role) && row.status !== 'removed' ? (
                        <button
                          className="btn small danger"
                          onClick={async () => {
                            if (await ask(`Hide ${row.id} at the next publish?`)) {
                              await saveFigure(f, 'removed');
                              figures.reload();
                            }
                          }}>
                          Hide
                        </button>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Loadable>

      <h2>Built into the app</h2>
      <p className="muted small">To correct one of these, add a figure with the same id; it replaces the built-in one at the next publish.</p>
      <Loadable state={catalog} empty="Catalog not uploaded yet (tools/catalog/build.mjs in the yadusetu repo).">
        {() => (
          <table className="table small">
            <thead>
              <tr>
                <th>Id</th>
                <th>Region</th>
                <th>Type</th>
                <th>Year</th>
                <th>Value</th>
              </tr>
            </thead>
            <tbody>
              {(extras.figures ?? []).map(f => (
                <tr key={f.id}>
                  <td>
                    <code>{f.id}</code>
                  </td>
                  <td>{regionName[f.regionId] ?? f.regionId}</td>
                  <td>{f.type}</td>
                  <td>{f.year}</td>
                  <td>
                    {f.value?.en ?? <span className="muted">no figure</span>}{' '}
                    {can.edit(admin.role) ? (
                      <button className="btn small ghost" onClick={() => setEditing({ ...blank(), ...f, value: f.value ?? { en: '', hi: '' }, label: f.label ?? { en: '', hi: '' }, scope: f.scope ?? { en: '', hi: '' } })}>
                        Correct
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Loadable>
    </>
  );
}
