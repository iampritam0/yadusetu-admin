// Gaushala verification (Phase 9). Listings come from the app's catalog; a verification records
// what was checked and when, adds contacts, and is due again after 12 months. It goes through the
// review queue (four-eyes rule) and then only the verification and contacts change in the app.
import { Tr } from '../i18n';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSession } from '../App';
import { can, getCatalog, getContent, listContent, saveContent, uploadHomeImage, verificationState } from '../services/data';
import { checklist, toAppItem } from '../services/appItem';
import { Loadable, useLoad } from '../components/ui';

const CHECKS = [
  ['registration', 'Registration checked'],
  ['phone', 'Phone checked (called)'],
  ['address', 'Address checked'],
  ['photos', 'Photos allowed by the gaushala'],
];
const STATE_LABEL = { due: 'Re-check due', soon: 'Due within 30 days', ok: 'Verified', never: 'Not verified' };
const PAGE = 50;
const MAX_PHOTOS = 6;

async function loadGaushalas() {
  const [catalog, overrides] = await Promise.all([getCatalog('gaushala'), listContent({ module: 'gaushala' })]);
  const byId = new Map(overrides.map(o => [o.id, o]));
  return catalog.rows.map(row => {
    const o = byId.get(row.id);
    const saved = o ? JSON.parse(o.json) : null;
    const form = saved?.raw ? saved.item : saved; // edited as a whole in App items
    const verifiedOn = o?.status === 'published' ? form?.verification?.on ?? row.verifiedOn : row.verifiedOn;
    return { ...row, verifiedOn, pending: o && o.status !== 'published' ? o.status : null, state: verificationState(verifiedOn) };
  });
}

function VerifyForm({ row, onDone }) {
  const [form, setForm] = useState({
    id: row.id,
    module: 'gaushala',
    type: 'gaushalaVerification',
    title: row.title,
    verification: { on: new Date().toISOString().slice(0, 10), registration: false, phone: false, address: false, photos: false },
    contacts: { phone: '', whatsapp: '', website: '' },
    photos: [],
    note: '',
  });
  const [message, setMessage] = useState(null);
  const [uploading, setUploading] = useState(false);

  // A re-check starts from the last verification's contacts and photos, so nothing is lost by
  // re-verifying; the date and the checks are done again.
  useEffect(() => {
    let live = true;
    getContent(row.id)
      .then(existing => {
        if (!live || !existing) return;
        const saved = JSON.parse(existing.json);
        const last = saved?.raw ? null : saved;
        const item = saved?.raw ? saved.item : null;
        const contacts = last?.contacts ?? item?.contacts;
        const photos = last?.photos ?? (item?.photos ?? []).filter(ph => ph.uri).map(ph => ({ uri: ph.uri, caption: ph.caption?.en ?? '' }));
        setForm(f => ({
          ...f,
          contacts: { phone: contacts?.phone ?? '', whatsapp: contacts?.whatsapp ?? '', website: contacts?.website ?? '' },
          photos: photos ?? [],
        }));
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [row.id]);

  const addPhotos = async files => {
    const room = MAX_PHOTOS - form.photos.length;
    const chosen = [...files].slice(0, room);
    if (!chosen.length) return;
    setUploading(true);
    setMessage(null);
    try {
      for (const file of chosen) {
        const uri = await uploadHomeImage(file, 'gaushala');
        setForm(f => ({ ...f, photos: [...f.photos, { uri, caption: '' }] }));
      }
    } catch (e) {
      setMessage(`Photo not uploaded: ${e.message}`);
    } finally {
      setUploading(false);
    }
  };
  const setPhoto = (i, patch) => setForm(f => ({ ...f, photos: f.photos.map((ph, j) => (j === i ? { ...ph, ...patch } : ph)) }));
  const movePhoto = i => setForm(f => ({ ...f, photos: [f.photos[i], ...f.photos.filter((_, j) => j !== i)] }));
  const removePhoto = i => setForm(f => ({ ...f, photos: f.photos.filter((_, j) => j !== i) }));
  const checks = checklist(form);
  const ready = checks.every(([, ok]) => ok);
  const setV = (k, v) => setForm(f => ({ ...f, verification: { ...f.verification, [k]: v } }));
  const setC = (k, v) => setForm(f => ({ ...f, contacts: { ...f.contacts, [k]: v } }));
  const send = async () => {
    try {
      // A listing already edited as a whole (App items) keeps those edits; only the verification
      // and contacts change.
      const existing = await getContent(row.id);
      const raw = existing ? JSON.parse(existing.json) : null;
      if (raw?.raw) {
        const { id: _id, module: _module, ...verified } = toAppItem(form).item;
        await saveContent({ ...raw, item: { ...raw.item, ...verified } }, 'review');
      } else await saveContent(form, 'review');
      onDone(`${row.title.en}: verification sent to the review queue.`);
    } catch (e) {
      setMessage(`Not saved: ${e.message}`);
    }
  };
  return (
    <div className="card form">
      <h3>
        Verify {row.title.en} <span className="muted small">{row.place?.en}</span>
      </h3>
      <div className="grid2">
        <div className="field">
          <label>Verified on *</label>
          <input type="date" value={form.verification.on} max={new Date().toISOString().slice(0, 10)} onChange={e => setV('on', e.target.value)} />
        </div>
        <div className="field">
          <label>What was checked</label>
          {CHECKS.map(([key, label]) => (
            <label key={key} className="switch">
              <input type="checkbox" checked={form.verification[key]} onChange={e => setV(key, e.target.checked)} /> {label}
            </label>
          ))}
        </div>
        <div className="field">
          <label>Phone (shown in the app)</label>
          <input value={form.contacts.phone} placeholder="+91 …" onChange={e => setC('phone', e.target.value)} />
        </div>
        <div className="field">
          <label>WhatsApp</label>
          <input value={form.contacts.whatsapp} placeholder="+91 …" onChange={e => setC('whatsapp', e.target.value)} />
        </div>
        <div className="field">
          <label>Website</label>
          <input value={form.contacts.website} placeholder="https://…" onChange={e => setC('website', e.target.value.trim())} />
        </div>
        <div className="field">
          <label>
            Photos ({form.photos.length}/{MAX_PHOTOS}) {form.verification.photos ? '' : '— tick "Photos allowed by the gaushala" first'}
          </label>
          {form.photos.map((ph, i) => (
            <div key={ph.uri} className="row" style={{ alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <img src={ph.uri} alt="" style={{ width: 64, height: 48, objectFit: 'cover', borderRadius: 6 }} />
              <input value={ph.caption} placeholder="Caption, e.g. Cows at the main shed" onChange={e => setPhoto(i, { caption: e.target.value })} style={{ flex: 1 }} />
              {i > 0 ? (
                <button type="button" className="btn small ghost" onClick={() => movePhoto(i)} title="Use as the top picture">
                  Make first
                </button>
              ) : (
                <span className="muted small">Top picture</span>
              )}
              <button type="button" className="btn small ghost" onClick={() => removePhoto(i)}>
                Remove
              </button>
            </div>
          ))}
          {form.verification.photos && form.photos.length < MAX_PHOTOS ? (
            <input type="file" accept="image/*" multiple disabled={uploading} onChange={e => addPhotos(e.target.files).then(() => (e.target.value = ''))} />
          ) : null}
          {uploading ? <p className="muted small">Uploading…</p> : null}
        </div>
        <div className="field">
          <label>Note for the reviewer (who you spoke to, document seen)</label>
          <textarea rows={3} value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} />
        </div>
      </div>
      <p className="muted small">No bank or UPI numbers: donations stay a link on the gaushala's own website (Phase 9 rule).</p>
      <ul className="checks">
        {checks.map(([label, ok]) => (
          <li key={label} className={ok ? 'yes' : 'no'}>
            {ok ? '✓' : '✗'} {label}
          </li>
        ))}
      </ul>
      <div className="row">
        <button className="btn primary" disabled={!ready || uploading} onClick={send}>
          Send to review
        </button>
        <button className="btn ghost" onClick={() => onDone(null)}>
          Cancel
        </button>
      </div>
      {message ? <p className="error">{message}</p> : null}
    </div>
  );
}

export default function GaushalaPage() {
  const { admin } = useSession();
  const state = useLoad(loadGaushalas);
  const [tab, setTab] = useState('due');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const [verifying, setVerifying] = useState(null);
  const [flash, setFlash] = useState(null);

  const counts = useMemo(() => {
    const c = { due: 0, soon: 0, ok: 0, never: 0 };
    (state.data ?? []).forEach(r => (c[r.state] += 1));
    return c;
  }, [state.data]);

  return (
    <>
      <h1>
        <Tr>Gaushala verification</Tr>
      </h1>
      <p className="muted">Verified listings show what was checked and when; they are due again after 12 months. Contacts appear only on verified listings.</p>
      {flash ? (
        <p className="ok">
          {flash} <Link to="/review">Open review queue</Link>
        </p>
      ) : null}
      {verifying ? (
        <VerifyForm
          row={verifying}
          onDone={msg => {
            setVerifying(null);
            if (msg) setFlash(msg);
            state.reload();
          }}
        />
      ) : null}
      <div className="tabs wrap">
        {[
          ['due', `Re-check due · ${counts.due + counts.soon}`],
          ['ok', `Verified · ${counts.ok}`],
          ['never', `Not verified · ${counts.never}`],
        ].map(([key, label]) => (
          <button key={key} className={tab === key ? 'tab on' : 'tab'} onClick={() => { setTab(key); setPage(0); }}>
            {label}
          </button>
        ))}
        <input placeholder="Search name or place" value={q} onChange={e => { setQ(e.target.value); setPage(0); }} style={{ maxWidth: 280 }} />
      </div>
      <Loadable state={state} empty="Catalog not uploaded yet (tools/catalog/build.mjs in the yadusetu repo).">
        {rows => {
          const needle = q.trim().toLowerCase();
          const inTab = rows.filter(r => (tab === 'due' ? r.state === 'due' || r.state === 'soon' : r.state === tab));
          const shown = needle ? inTab.filter(r => `${r.title.en} ${r.title.hi} ${r.place?.en ?? ''}`.toLowerCase().includes(needle)) : inTab;
          if (!shown.length) return <p className="empty">{tab === 'due' ? 'Nothing due for re-verification.' : 'Nothing here.'}</p>;
          return (
            <>
              <table className="table">
                <thead>
                  <tr>
                    <th>Gaushala</th>
                    <th>Place</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {shown.slice(page * PAGE, (page + 1) * PAGE).map(r => (
                    <tr key={r.id}>
                      <td>
                        {r.title.en}
                        <div className="muted small">{r.title.hi}</div>
                      </td>
                      <td className="small">{r.place?.en}</td>
                      <td>
                        <span className={`pill pill-${r.state === 'ok' ? 'published' : r.state === 'never' ? 'draft' : 'removed'}`}>{STATE_LABEL[r.state]}</span>
                        {r.verifiedOn ? <div className="muted small">{r.verifiedOn}</div> : null}
                        {r.pending ? <div className="muted small">verification in {r.pending}</div> : null}
                      </td>
                      <td className="actions">
                        {can.edit(admin.role) && !r.pending ? (
                          <button className="btn small" onClick={() => setVerifying(r)}>
                            {r.verifiedOn ? 'Re-verify' : 'Verify'}
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="row">
                <button className="btn small" disabled={page === 0} onClick={() => setPage(p => p - 1)}>
                  ← Previous
                </button>
                <span className="muted small">
                  {page * PAGE + 1}–{Math.min(shown.length, (page + 1) * PAGE)} of {shown.length}
                </span>
                <button className="btn small" disabled={(page + 1) * PAGE >= shown.length} onClick={() => setPage(p => p + 1)}>
                  Next →
                </button>
              </div>
            </>
          );
        }}
      </Loadable>
    </>
  );
}
