// Yadav villages (owner's request, 6 Dec 2026): villages where Yadav families live, by state,
// district and tehsil, with the Yadav share of the village and where that share comes from.
// Handlers add one at a time or import a CSV; "Publish villages" sends the shown ones to phones
// (they travel with the population module). Hidden villages stay here but leave the app.
import { useMemo, useRef, useState } from 'react';
import { useSession } from '../App';
import { can, listVillages, parseCsv, publishModule, removeVillage, saveVillages, setVillageStatus, villageId, villageProblems } from '../services/data';
import { DISTRICTS } from '../data/indiaDistricts';
import { Bilingual, Loadable, useLoad } from '../components/ui';
import { ask, Notice } from '../components/feedback';

const STATES = Object.keys(DISTRICTS).sort();
const COLUMNS = ['village', 'village_hi', 'tehsil', 'district', 'state', 'yadav_percent', 'source', 'note'];
const blank = () => ({ id: '', name: { en: '', hi: '' }, state: '', district: '', tehsil: '', share: '', source: '', note: '', status: 'published' });
const knownDistrict = (state, district) => (DISTRICTS[state] ?? []).some(([en]) => en === district);
const shareText = share => (share ? `${share}%` : '—');

function download(name, lines) {
  const cell = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const blob = new Blob([`﻿${lines.map(l => l.map(cell).join(',')).join('\n')}`], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

// CSV rows → villages, with each row's problems. Header names may be in any order and case.
function fromCsv(text) {
  const [head, ...body] = parseCsv(text);
  if (!head) return { rows: [], missing: COLUMNS };
  const at = Object.fromEntries(head.map((h, i) => [h.trim().toLowerCase().replace(/\s+/g, '_'), i]));
  const missing = ['village', 'district', 'state', 'source'].filter(c => !(c in at));
  const get = (r, c) => (c in at ? String(r[at[c]] ?? '').trim() : '');
  const rows = body.map((r, i) => {
    const stateTyped = get(r, 'state');
    const state = STATES.find(s => s.toLowerCase() === stateTyped.toLowerCase()) ?? stateTyped;
    const v = { name: { en: get(r, 'village'), hi: get(r, 'village_hi') }, tehsil: get(r, 'tehsil'), district: get(r, 'district'), state, share: get(r, 'yadav_percent').replace('%', ''), source: get(r, 'source'), note: get(r, 'note'), status: 'published' };
    return { line: i + 2, village: { ...v, id: villageId(v) }, problems: villageProblems(v, STATES) };
  });
  return { rows, missing };
}

function VillageForm({ initial, onDone }) {
  const [v, setV] = useState(initial);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k, value) => setV(x => ({ ...x, [k]: value }));
  const problems = villageProblems(v, STATES);
  const districts = DISTRICTS[v.state] ?? [];
  const typedDistrict = v.district && !knownDistrict(v.state, v.district);
  const save = async () => {
    setBusy(true);
    try {
      const id = initial.id || villageId(v);
      await saveVillages([{ ...v, id }]);
      onDone(`Saved ${v.name.en}. Press "Publish villages" to send it to phones.`);
    } catch (e) {
      setError(`Not saved: ${e.message}`);
      setBusy(false);
    }
  };
  return (
    <div className="card form">
      <h2>{initial.id ? `Edit ${initial.name.en}` : 'Add a village'}</h2>
      <Bilingual label="Village name" value={v.name} onChange={value => set('name', value)} required />
      <div className="grid2">
        <div className="field">
          <label>State *</label>
          <select value={v.state} onChange={e => setV(x => ({ ...x, state: e.target.value, district: '' }))}>
            <option value="">Choose…</option>
            {STATES.map(s => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>District *</label>
          {districts.length && !typedDistrict ? (
            <select value={v.district} onChange={e => set('district', e.target.value === '__other' ? ' ' : e.target.value)}>
              <option value="">Choose…</option>
              {districts.map(([en, hi]) => (
                <option key={en} value={en}>
                  {en}
                  {hi ? ` · ${hi}` : ''}
                </option>
              ))}
              <option value="__other">Not in the list – type it</option>
            </select>
          ) : (
            <input value={v.district.trimStart()} placeholder="District name" onChange={e => set('district', e.target.value)} disabled={!v.state} />
          )}
        </div>
        <div className="field">
          <label>Tehsil / block</label>
          <input value={v.tehsil} placeholder="e.g. Kosli" onChange={e => set('tehsil', e.target.value)} />
        </div>
        <div className="field">
          <label>Yadav share of the village (%)</label>
          <input type="number" min="1" max="100" value={v.share ?? ''} placeholder="100 if every family is Yadav; empty if not known" onChange={e => set('share', e.target.value)} />
        </div>
      </div>
      <div className="field">
        <label>Source *</label>
        <input value={v.source} placeholder="e.g. Gram panchayat record 2025, or Sarpanch (phone check, Dec 2026)" onChange={e => set('source', e.target.value)} />
        <p className="muted small">Shown in the app under the village. Write who or which record gave the share, never a guess.</p>
      </div>
      <div className="field">
        <label>Note for admins (not shown in the app)</label>
        <input value={v.note ?? ''} onChange={e => set('note', e.target.value)} />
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
        <button className="btn primary" disabled={busy || problems.length > 0} onClick={save}>
          Save village
        </button>
        <button className="btn ghost" onClick={() => onDone(null)}>
          Cancel
        </button>
      </div>
      {error ? <p className="error">{error}</p> : null}
    </div>
  );
}

function ImportPreview({ result, existing, onDone }) {
  const [busy, setBusy] = useState(false);
  const good = result.rows.filter(r => !r.problems.length);
  const bad = result.rows.filter(r => r.problems.length);
  const save = async () => {
    setBusy(true);
    try {
      // An empty Hindi name or note in the CSV keeps the one already saved.
      const before = new Map(existing.map(v => [v.id, v]));
      const merged = good.map(({ village: v }) => {
        const old = before.get(v.id);
        return old ? { ...v, name: { en: v.name.en, hi: v.name.hi || old.name?.hi || '' }, note: v.note || old.note || '', status: old.status } : v;
      });
      await saveVillages(merged, `CSV import, ${good.length} villages`);
      onDone(`Imported ${good.length} villages. Press "Publish villages" to send them to phones.`);
    } catch (e) {
      onDone(`Import stopped: ${e.message}`);
    }
  };
  return (
    <div className="card form">
      <h2>Import from CSV</h2>
      {result.missing.length ? (
        <p className="error">The first row must name the columns. Missing: {result.missing.join(', ')}. Download the sample CSV to see the layout.</p>
      ) : (
        <>
          <p>
            <b>{good.length}</b> villages ready{bad.length ? `, ${bad.length} rows with problems (they are skipped)` : ''}. A village already in the list (same state, district, tehsil and name) is updated, not added twice.
          </p>
          {bad.length ? (
            <ul className="checks">
              {bad.slice(0, 20).map(r => (
                <li key={r.line} className="no">
                  ✗ Row {r.line} ({r.village.name.en || 'no name'}): {r.problems.join('; ')}
                </li>
              ))}
              {bad.length > 20 ? <li className="muted">…and {bad.length - 20} more</li> : null}
            </ul>
          ) : null}
        </>
      )}
      <div className="row">
        <button className="btn primary" disabled={busy || !good.length || result.missing.length > 0} onClick={save}>
          Save {good.length} villages
        </button>
        <button className="btn ghost" onClick={() => onDone(null)}>
          Cancel
        </button>
      </div>
    </div>
  );
}

export default function VillagesPage() {
  const { admin } = useSession();
  const villages = useLoad(listVillages);
  const [editing, setEditing] = useState(null);
  const [preview, setPreview] = useState(null);
  const [flash, setFlash] = useState(null);
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState('');
  const [q, setQ] = useState('');
  const fileRef = useRef(null);
  const all = useMemo(() => [...(villages.data ?? [])].sort((a, b) => a.state.localeCompare(b.state) || a.district.localeCompare(b.district) || a.name.en.localeCompare(b.name.en)), [villages.data]);
  const shown = all.filter(v => (!state || v.state === state) && (!q.trim() || `${v.name.en} ${v.name.hi} ${v.tehsil} ${v.district}`.toLowerCase().includes(q.trim().toLowerCase())));
  const published = all.filter(v => v.status === 'published');
  const states = [...new Set(all.map(v => v.state))].sort();

  const done = msg => {
    setEditing(null);
    setPreview(null);
    if (msg) setFlash(msg);
    villages.reload();
  };
  const pickFile = async e => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setEditing(null);
    setPreview(fromCsv(await file.text()));
  };
  const publish = async () => {
    if (!(await ask(`Send ${published.length} villages to every phone? (They go out with the population figures.)`))) return;
    setBusy(true);
    try {
      await publishModule('population', 'Yadav villages');
      setFlash(`Published ${published.length} villages. Phones get them within about 5 minutes.`);
    } catch (e) {
      setFlash(`Publish failed: ${e.message}`);
    } finally {
      setBusy(false);
    }
  };
  const toggle = async v => {
    try {
      await setVillageStatus(v.id, v.status === 'published' ? 'hidden' : 'published');
      villages.reload();
    } catch (e) {
      setFlash(`Not done: ${e.message}`);
    }
  };
  const remove = async v => {
    if (!(await ask(`Delete ${v.name.en} (${v.district}, ${v.state}) from the list? To keep it but take it out of the app, use Hide instead.`))) return;
    try {
      await removeVillage(v.id);
      villages.reload();
    } catch (e) {
      setFlash(`Not done: ${e.message}`);
    }
  };
  const exportAll = () =>
    download(`yadav-villages-${new Date().toISOString().slice(0, 10)}.csv`, [COLUMNS, ...all.map(v => [v.name.en, v.name.hi, v.tehsil, v.district, v.state, v.share ?? '', v.source, v.note ?? ''])]);
  const sample = () => download('yadav-villages-sample.csv', [COLUMNS, ['Example Village', 'उदाहरण गाँव', 'Kosli', 'Rewari', 'Haryana', '100', 'Gram panchayat record 2025', 'delete this row']]);

  return (
    <>
      <div className="row between">
        <h1>Yadav villages</h1>
        <div className="row wrap">
          {can.edit(admin.role) ? (
            <>
              <button className="btn" onClick={() => { setPreview(null); setEditing(blank()); }}>
                Add village
              </button>
              <button className="btn" onClick={() => fileRef.current?.click()}>
                Import CSV
              </button>
              <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={pickFile} />
            </>
          ) : null}
          {can.publish(admin.role) ? (
            <button className="btn primary" disabled={busy || !villages.data} onClick={publish}>
              Publish villages
            </button>
          ) : null}
        </div>
      </div>
      <p className="muted">
        Villages where Yadav families live, with their tehsil, district and the Yadav share of the village. Every village names its source (a panchayat record, a survey, or who confirmed it). Shown in the app under Population → Yadav villages after you press Publish.
      </p>
      <Notice text={flash} />

      <div className="tiles">
        <div className="tile">
          <b>{all.length}</b>
          <span>Villages in the list</span>
        </div>
        <div className="tile">
          <b>{published.length}</b>
          <span>Shown in the app</span>
        </div>
        <div className="tile">
          <b>{states.length}</b>
          <span>States</span>
        </div>
        <div className="tile">
          <b>{all.filter(v => v.share === 100).length}</b>
          <span>100% Yadav villages</span>
        </div>
      </div>

      {editing ? <VillageForm initial={editing} onDone={done} /> : null}
      {preview ? <ImportPreview result={preview} existing={all} onDone={done} /> : null}

      <div className="card">
        <div className="filters">
          <input placeholder="Search village, tehsil or district" value={q} onChange={e => setQ(e.target.value)} />
          <select value={state} onChange={e => setState(e.target.value)}>
            <option value="">All states</option>
            {states.map(s => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button className="btn" onClick={exportAll} disabled={!all.length}>
            Download list (CSV)
          </button>
          <button className="btn ghost" onClick={sample}>
            Sample CSV
          </button>
        </div>
        <Loadable state={villages} empty="No villages yet. Add one, or import a CSV (download the sample to see the columns).">
          {() =>
            shown.length ? (
              <table className="table">
                <thead>
                  <tr>
                    <th>Village</th>
                    <th>Tehsil</th>
                    <th>District</th>
                    <th>State</th>
                    <th>Yadav share</th>
                    <th>Source</th>
                    <th>In app</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {shown.slice(0, 500).map(v => (
                    <tr key={v.id}>
                      <td>
                        <b>{v.name.en}</b>
                        {v.name.hi ? <div className="muted small">{v.name.hi}</div> : null}
                      </td>
                      <td>{v.tehsil || '—'}</td>
                      <td>{v.district}</td>
                      <td>{v.state}</td>
                      <td>{shareText(v.share)}</td>
                      <td className="small">{v.source}</td>
                      <td>
                        <span className={`pill pill-${v.status === 'published' ? 'published' : 'removed'}`}>{v.status === 'published' ? 'shown' : 'hidden'}</span>
                      </td>
                      <td className="actions">
                        {can.edit(admin.role) ? (
                          <>
                            <button className="btn small" onClick={() => { setPreview(null); setEditing({ ...v, share: v.share ?? '', note: v.note ?? '' }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
                              Edit
                            </button>
                            <button className="btn small ghost" onClick={() => toggle(v)}>
                              {v.status === 'published' ? 'Hide' : 'Show'}
                            </button>
                          </>
                        ) : null}
                        {can.publish(admin.role) ? (
                          <button className="btn small danger" onClick={() => remove(v)}>
                            Delete
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="muted">No village matches this search.</p>
            )
          }
        </Loadable>
        {shown.length > 500 ? <p className="muted small">Showing 500 of {shown.length}; search or pick a state to narrow down. The CSV has all of them.</p> : null}
      </div>
    </>
  );
}
