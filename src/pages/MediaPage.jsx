// Media library (Phase 12 item 14): every image with its credit and licence. An image can be
// attached to content only when both are filled; "AI illustration" makes the app label it as an
// illustration (चित्रांकन) so it is never mistaken for a photograph.
import { Tr } from '../i18n';
import { useState } from 'react';
import { useSession } from '../App';
import { can, listMedia, mediaComplete, removeMedia, saveMedia } from '../services/data';
import { Bilingual, Loadable, useLoad } from '../components/ui';
import { ask } from '../components/feedback';

const LICENCES = ['CC0', 'Public domain', 'CC BY 4.0', 'CC BY-SA 4.0', 'CC BY 3.0', 'CC BY-SA 3.0', 'CC BY 2.0', 'CC BY-SA 2.0', 'GODL-India', 'Own work (YaduSetu)'];
const blank = () => ({ url: '', page: '', credit: '', licence: '', isIllustration: false, alt: { en: '', hi: '' } });

// Turns a Wikimedia Commons file page into the direct image address when possible.
export function commonsImageUrl(input) {
  const m = String(input).match(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:(.+)$/);
  return m ? `https://commons.wikimedia.org/wiki/Special:FilePath/${m[1]}?width=1200` : input;
}

function MediaForm({ initial, onSaved, onCancel }) {
  const [m, setM] = useState(initial);
  const [message, setMessage] = useState(null);
  const set = (key, value) => setM(x => ({ ...x, [key]: value }));
  const urlOk = /^https:\/\/\S+$/.test(m.url);
  const save = async () => {
    try {
      await saveMedia(m);
      onSaved();
    } catch (e) {
      setMessage(`Not saved: ${e.message}`);
    }
  };
  return (
    <div className="card form">
      <div className="grid2">
        <div className="field">
          <label>Image address (https) *</label>
          <input value={m.url} placeholder="https://upload.wikimedia.org/…" onChange={e => set('url', e.target.value.trim())} onBlur={e => set('url', commonsImageUrl(e.target.value.trim()))} />
          {m.url && !urlOk ? <span className="error small">Must start with https://</span> : null}
        </div>
        <div className="field">
          <label>Source / file page</label>
          <input value={m.page} placeholder="https://commons.wikimedia.org/wiki/File:…" onChange={e => set('page', e.target.value.trim())} />
        </div>
        <div className="field">
          <label>Credit (author / owner) *</label>
          <input value={m.credit} onChange={e => set('credit', e.target.value)} />
        </div>
        <div className="field">
          <label>Licence *</label>
          <input list="licences" value={m.licence} onChange={e => set('licence', e.target.value)} />
          <datalist id="licences">
            {LICENCES.map(l => (
              <option key={l} value={l} />
            ))}
          </datalist>
        </div>
      </div>
      <Bilingual label="Description for screen readers" value={m.alt} onChange={v => set('alt', v)} />
      <label className="switch">
        <input type="checkbox" checked={m.isIllustration} onChange={e => set('isIllustration', e.target.checked)} /> AI illustration or artwork (the app labels it "Illustration / चित्रांकन")
      </label>
      {m.url && urlOk ? <img src={m.url} alt="" className="media-preview" /> : null}
      <div className="row">
        <button className="btn primary" disabled={!urlOk} onClick={save}>
          {m.id ? 'Save changes' : 'Add to library'}
        </button>
        {onCancel ? (
          <button className="btn ghost" onClick={onCancel}>
            Cancel
          </button>
        ) : null}
        {!mediaComplete(m) && urlOk ? <span className="muted small">Saved without credit/licence it stays in "Missing credit" and cannot be used yet.</span> : null}
      </div>
      {message ? <p className="error">{message}</p> : null}
    </div>
  );
}

export default function MediaPage() {
  const { admin } = useSession();
  const state = useLoad(listMedia);
  const [filter, setFilter] = useState('all');
  const [editing, setEditing] = useState(null);
  const [adding, setAdding] = useState(false);
  const done = () => {
    setEditing(null);
    setAdding(false);
    state.reload();
  };
  return (
    <>
      <div className="row between">
        <h1>
        <Tr>Media library</Tr>
      </h1>
        {can.edit(admin.role) && !adding ? (
          <button className="btn primary" onClick={() => setAdding(true)}>
            Add image
          </button>
        ) : null}
      </div>
      <p className="muted">Only free-licence images (Wikimedia Commons, government GODL, your own). The app shows the credit under every photo.</p>
      {adding ? <MediaForm initial={blank()} onSaved={done} onCancel={() => setAdding(false)} /> : null}
      <div className="tabs">
        {[
          ['all', 'All'],
          ['missing', 'Missing credit'],
          ['illustration', 'Illustrations'],
        ].map(([key, label]) => (
          <button key={key} className={filter === key ? 'tab on' : 'tab'} onClick={() => setFilter(key)}>
            {label}
          </button>
        ))}
      </div>
      <Loadable state={state} empty="No images yet. Add one with its credit and licence.">
        {rows => {
          const shown = rows.filter(m => (filter === 'missing' ? !mediaComplete(m) : filter === 'illustration' ? m.isIllustration : true));
          if (!shown.length) return <p className="empty">Nothing here.</p>;
          return (
            <div className="media-grid">
              {shown.map(m =>
                editing === m.id ? (
                  <MediaForm key={m.id} initial={{ ...blank(), ...m }} onSaved={done} onCancel={() => setEditing(null)} />
                ) : (
                  <div key={m.id} className={`media-tile ${mediaComplete(m) ? '' : 'incomplete'}`}>
                    <img src={m.url} alt={m.alt?.en ?? ''} loading="lazy" />
                    {m.isIllustration ? <span className="pill pill-review media-flag">Illustration</span> : null}
                    <div className="media-meta">
                      <b>{m.credit || 'No credit'}</b>
                      <span>{m.licence || 'No licence'}</span>
                      <code className="small">{m.id}</code>
                    </div>
                    {can.edit(admin.role) ? (
                      <div className="row">
                        <button className="btn small" onClick={() => setEditing(m.id)}>
                          Edit
                        </button>
                        {can.publish(admin.role) ? (
                          <button
                            className="btn small danger"
                            onClick={async () => {
                              if (await ask('Remove this image from the library? Items that already use it keep their copy.')) {
                                await removeMedia(m.id);
                                state.reload();
                              }
                            }}>
                            Remove
                          </button>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                ),
              )}
            </div>
          );
        }}
      </Loadable>
    </>
  );
}
