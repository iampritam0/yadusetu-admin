import { Tr } from '../i18n';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useSession } from '../App';
import { MODULES, can, getCatalog, getContent, hideItem, listMedia, mediaComplete, saveContent, moduleName } from '../services/data';
import PhonePreview from '../components/PhonePreview';
import { loadLocalDraft, saveLocalDraft, clearLocalDraft } from '../services/localDraft';
import { findDuplicates } from '../services/duplicates';
import { EVENT_STATUSES, EVIDENCE, TYPES, checklist } from '../services/appItem';
import { Bilingual, StatusPill } from '../components/ui';
import { ask, Notice } from '../components/feedback';

const blank = (params) => ({
  id: '',
  module: params.get('module') || 'history',
  type: params.get('module') === 'news' ? 'news' : params.get('module') === 'personalities' ? 'personality' : 'article',
  category: params.get('category') || '',
  status: params.get('status') || undefined,
  evidence: '',
  title: { en: params.get('title') || '', hi: '' },
  // A profile request (Profile requests page) also brings the one-line role, the text and its links.
  summary: { en: params.get('role') || '', hi: '' },
  body: [{ en: params.get('about') || '', hi: '' }],
  sources: params.get('links')
    ? JSON.parse(params.get('links')).map(l => ({ title: l.title, url: l.url, publisher: l.publisher || '', year: 'Online' }))
    : params.get('url') ? [{ title: params.get('source') || params.get('title') || '', url: params.get('url'), publisher: '', year: '' }] : [{ title: '', url: '', publisher: '', year: '' }],
  image: { uri: '', credit: '', licence: '', page: '' },
  originalUrl: params.get('module') === 'news' ? params.get('url') || '' : '',
});

export default function ContentEditorPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { admin, user } = useSession();
  const [form, setForm] = useState(() => blank(params));
  const [meta, setMeta] = useState(null); // stored status and author
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);
  const [media, setMedia] = useState([]);
  useEffect(() => {
    listMedia()
      .then(rows => setMedia(rows.filter(mediaComplete)))
      .catch(() => {});
  }, []);

  const [restore, setRestore] = useState(null); // unsaved local copy offered after a reload
  const [loaded, setLoaded] = useState(!id);
  const [catalog, setCatalog] = useState([]);
  useEffect(() => {
    if (!id) {
      const local = loadLocalDraft('new');
      if (local) setRestore(local);
      return;
    }
    getContent(id).then(doc => {
      const saved = doc ? JSON.parse(doc.json) : null;
      // Whole-item edits, verifications and hidden items open in the item editor instead.
      if (saved && (saved.raw || saved.type === 'gaushalaVerification' || saved.type === 'hidden' || saved.type === 'moduleMeta')) {
        navigate(saved.type === 'moduleMeta' ? `/categories?module=${doc.module}` : `/items/${doc.module}/${encodeURIComponent(id)}`, { replace: true });
        return;
      }
      if (doc) {
        setForm(saved);
        setMeta({ status: doc.status, authorUid: doc.authorUid, reviewNote: doc.reviewNote });
      }
      const local = loadLocalDraft(id);
      const savedAt = doc?.updatedAt?.toMillis?.() ?? 0;
      if (local && local.at > savedAt) setRestore(local);
      setLoaded(true);
    });
  }, [id]);

  // Autosave: every change is kept in this browser (not online) until it is saved, so a closed
  // tab or a lost connection does not lose the work.
  useEffect(() => {
    if (!loaded || restore) return undefined;
    const timer = setTimeout(() => saveLocalDraft(id ?? 'new', form), 800);
    return () => clearTimeout(timer);
  }, [form, id, loaded, restore]);

  useEffect(() => {
    getCatalog(form.module)
      .then(c => setCatalog(c.rows))
      .catch(() => setCatalog([]));
  }, [form.module]);
  const duplicates = useMemo(() => (id ? { sameId: null, similar: [] } : findDuplicates(form, catalog)), [form, catalog, id]);

  const set = (key, value) => setForm(f => ({ ...f, [key]: value }));
  const checks = useMemo(() => checklist(form), [form]);
  const ready = checks.every(([, ok]) => ok);
  const own = meta?.authorUid === user.uid;
  const mayApprove = can.publish(admin.role) && (!own || can.super(admin.role));

  const save = async status => {
    if (!/^[a-z0-9-]+$/.test(form.id)) {
      setMessage('Id: lowercase letters, numbers and dashes only (use the app item id to replace an existing item).');
      return;
    }
    setBusy(true);
    try {
      await saveContent(form, status);
      clearLocalDraft(id ?? 'new');
      setMeta(m => ({ ...m, status, authorUid: m?.authorUid ?? user.uid }));
      setMessage(status === 'published' ? 'Approved. Use "Publish <module> to app" on the content list to send it to phones.' : `Saved as ${status}.`);
      if (!id) navigate(`/content/${form.id}`, { replace: true });
    } catch (e) {
      setMessage(`Not saved: ${e.message}`);
    } finally {
      setBusy(false);
    }
  };

  const listEdit = (key, index, value) => set(key, form[key].map((x, i) => (i === index ? value : x)));

  return (
    <div className="editor">
      <div className="editor-main">
        <h1>
          <Tr>{id ? 'Edit item' : 'New item'}</Tr>
        </h1>
        <Notice text={message} />
        {form.type === 'gaushalaVerification' ? (
          <p className="review-note">
            This is a gaushala verification. Change it from <a href="/gaushala">Gaushala verification</a> instead of here.
          </p>
        ) : null}
        {restore ? (
          <div className="review-note row between">
            <span>Unsaved changes from {new Date(restore.at).toLocaleString('en-IN')} are kept in this browser.</span>
            <span className="row">
              <button className="btn small primary" onClick={() => { setForm(restore.form); setRestore(null); }}>
                Restore
              </button>
              <button className="btn small ghost" onClick={() => { clearLocalDraft(id ?? 'new'); setRestore(null); }}>
                Discard
              </button>
            </span>
          </div>
        ) : null}
        {duplicates.sameId ? (
          <p className="review-note">
            <b>{form.id}</b> is already in the app ("{duplicates.sameId.title?.en}"). Saving this replaces that item's fields at the next publish.
          </p>
        ) : null}
        {duplicates.similar.length ? (
          <p className="review-note">
            Possible duplicate in the app: {duplicates.similar.map(d => `"${d.title?.en}" (${d.id})`).join(', ')}. Use that id to correct it instead of adding a new item.
          </p>
        ) : null}
        <div className="grid2">
          <div className="field">
            <label>Item id *</label>
            <input value={form.id} disabled={Boolean(id)} onChange={e => set('id', e.target.value.trim())} placeholder="e.g. h-new-article or an existing app id" />
          </div>
          <div className="field">
            <label>Module</label>
            <select value={form.module} onChange={e => set('module', e.target.value)}>
              {MODULES.map(m => (
                <option key={m} value={m}>{moduleName(m)}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Type</label>
            <select value={form.type} onChange={e => set('type', e.target.value)}>
              {Object.entries(TYPES).map(([key, t]) => (
                <option key={key} value={key}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Category key</label>
            <input value={form.category} onChange={e => set('category', e.target.value)} placeholder="as in the app, e.g. temples, politicians" />
          </div>
          {form.type === 'article' ? (
            <div className="field">
              <label>Evidence label *</label>
              <select value={form.evidence} onChange={e => set('evidence', e.target.value)}>
                <option value="">Choose…</option>
                {Object.entries(EVIDENCE).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          {form.type === 'personality' ? (
            <div className="field">
              <label>Status</label>
              <select value={form.status ?? ''} onChange={e => set('status', e.target.value || null)}>
                <option value="">Not stated</option>
                <option value="living">Living</option>
                <option value="historical">Historical</option>
              </select>
            </div>
          ) : null}
        </div>

        <Bilingual label={form.type === 'personality' ? 'Name' : 'Title'} value={form.title} onChange={v => set('title', v)} required />
        <Bilingual label={form.type === 'personality' ? 'Role' : 'Summary'} value={form.summary} onChange={v => set('summary', v)} />

        {form.type === 'news' ? (
          <div className="grid2">
            <div className="field">
              <label>Original article link *</label>
              <input value={form.originalUrl ?? ''} onChange={e => set('originalUrl', e.target.value)} />
            </div>
            <div className="field">
              <label>Publisher</label>
              <input value={form.originalPublisher ?? ''} onChange={e => set('originalPublisher', e.target.value)} />
            </div>
          </div>
        ) : null}
        {form.type === 'event' ? (
          <>
            <div className="field">
              <label>Date and time *</label>
              <input type="datetime-local" value={form.eventDate ?? ''} onChange={e => set('eventDate', e.target.value)} />
              <label className="small">
                <input type="checkbox" checked={Boolean(form.eventRepeat)} onChange={e => set('eventRepeat', e.target.checked)} /> Every year on this date (the app moves it to next year after the day)
              </label>
            </div>
            <div className="field">
              <label>Status</label>
              <select value={form.eventStatus ?? 'upcoming'} onChange={e => set('eventStatus', e.target.value)}>
                {Object.entries(EVENT_STATUSES).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <Bilingual label="Venue" value={form.venue} onChange={v => set('venue', v)} />
            <Bilingual label="Organiser" value={form.organiser} onChange={v => set('organiser', v)} />
          </>
        ) : null}

        <h2>{form.type === 'news' ? 'Summary paragraphs (keep it short; no copied article text)' : 'Body'}</h2>
        {form.body.map((p, i) => (
          <div key={i} className="repeat">
            <Bilingual label={`Paragraph ${i + 1}`} value={p} onChange={v => listEdit('body', i, v)} multiline />
            {form.body.length > 1 ? (
              <button className="btn ghost small" onClick={() => set('body', form.body.filter((_, j) => j !== i))}>
                Remove
              </button>
            ) : null}
          </div>
        ))}
        <button className="btn ghost" onClick={() => set('body', [...form.body, { en: '', hi: '' }])}>
          + Paragraph
        </button>

        <h2>Sources *</h2>
        {form.sources.map((s, i) => (
          <div key={i} className="grid4 repeat">
            <input placeholder="Title" value={s.title} onChange={e => listEdit('sources', i, { ...s, title: e.target.value })} />
            <input placeholder="https://…" value={s.url} onChange={e => listEdit('sources', i, { ...s, url: e.target.value })} />
            <input placeholder="Publisher" value={s.publisher} onChange={e => listEdit('sources', i, { ...s, publisher: e.target.value })} />
            <input placeholder="Year" value={s.year} onChange={e => listEdit('sources', i, { ...s, year: e.target.value })} />
          </div>
        ))}
        <button className="btn ghost" onClick={() => set('sources', [...form.sources, { title: '', url: '', publisher: '', year: '' }])}>
          + Source
        </button>

        {form.type === 'personality' ? (
          <div className="field">
            <label>
              <input type="checkbox" checked={Boolean(form.identityTagged)} onChange={e => set('identityTagged', e.target.checked)} /> A cited source states this person is Yadav/Ahir
            </label>
            {form.identityTagged ? (
              <select value={form.identitySourceIndex ?? ''} onChange={e => set('identitySourceIndex', e.target.value === '' ? '' : Number(e.target.value))}>
                <option value="">Which source says so?</option>
                {form.sources.map((s, i) => (
                  <option key={i} value={i}>
                    {s.title || `Source ${i + 1}`}
                  </option>
                ))}
              </select>
            ) : null}
            <p className="muted small">A surname alone is never proof of community.</p>
          </div>
        ) : null}

        <h2>Image (optional, free licence only)</h2>
        {media.length ? (
          <div className="field">
            <label>Pick from the media library (only images with credit and licence)</label>
            <select
              value=""
              onChange={e => {
                const m = media.find(x => x.id === e.target.value);
                if (m) set('image', { uri: m.url, credit: m.credit, licence: m.licence, page: m.page || m.url, isIllustration: Boolean(m.isIllustration), mediaId: m.id });
              }}>
              <option value="">Choose an image…</option>
              {media.map(m => (
                <option key={m.id} value={m.id}>
                  {m.credit} · {m.licence}
                  {m.isIllustration ? ' · illustration' : ''} · {m.url.split('/').pop().slice(0, 40)}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        {form.image?.uri ? <img src={form.image.uri} alt="" className="media-preview" /> : null}
        <label className="switch small">
          <input type="checkbox" checked={Boolean(form.image?.isIllustration)} onChange={e => set('image', { ...form.image, isIllustration: e.target.checked })} /> This image is an illustration / artwork (labelled in the app)
        </label>
        <div className="grid4">
          <input placeholder="Image URL (Wikimedia Commons)" value={form.image?.uri ?? ''} onChange={e => set('image', { ...form.image, uri: e.target.value })} />
          <input placeholder="Credit" value={form.image?.credit ?? ''} onChange={e => set('image', { ...form.image, credit: e.target.value })} />
          <input placeholder="Licence (CC BY-SA 4.0…)" value={form.image?.licence ?? ''} onChange={e => set('image', { ...form.image, licence: e.target.value })} />
          <input placeholder="File page URL" value={form.image?.page ?? ''} onChange={e => set('image', { ...form.image, page: e.target.value })} />
        </div>
      </div>

      <aside className="editor-rail card">
        <PhonePreview title="Card preview">
          {lang => <ItemPreview form={form} lang={lang} />}
        </PhonePreview>
        <p>
          Status: <StatusPill status={meta?.status ?? 'new'} />
        </p>
        {meta?.reviewNote && meta.status === 'draft' ? (
          <div className="review-note">
            <b>Returned by reviewer:</b> {meta.reviewNote}
          </div>
        ) : null}
        <h3>Publish checklist</h3>
        <ul className="checks">
          {checks.map(([label, ok]) => (
            <li key={label} className={ok ? 'yes' : 'no'}>
              {ok ? '✓' : '✗'} {label}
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
          <button className="btn primary" disabled={busy || !ready || !mayApprove} onClick={() => save('published')} title={!mayApprove ? 'Four-eyes rule: someone else must approve your own item' : ''}>
            <Tr>Approve</Tr>
          </button>
        ) : null}
        {own && can.publish(admin.role) && !can.super(admin.role) ? <p className="muted small">Four-eyes rule: another reviewer must approve your own item.</p> : null}
        {can.publish(admin.role) && form.id ? (
          <button
            className="btn danger"
            disabled={busy}
            onClick={async () => {
              if (await ask(`Hide "${form.id}" from the app at the next publish?`)) {
                await hideItem(form.id, form.module, 'Hidden from editor');
                setMeta(m => ({ ...m, status: 'removed' }));
              }
            }}>
            Hide from app
          </button>
        ) : null}
      </aside>
    </div>
  );
}

const pickLang = (text, lang) => (text ? text[lang] || text.en || text.hi || '' : '');

// Roughly how the item shows in the app: list card, then the opening of the detail page.
function ItemPreview({ form, lang }) {
  const title = pickLang(form.title, lang) || (lang === 'hi' ? 'शीर्षक' : 'Title');
  const first = (form.body ?? []).map(p => pickLang(p, lang)).find(Boolean);
  return (
    <>
      <div className="p-card p-row">
        {form.image?.uri ? <img src={form.image.uri} alt="" /> : <i />}
        <div>
          <b>{title}</b>
          <p>{pickLang(form.summary, lang)}</p>
        </div>
      </div>
      <div className="p-card">
        {form.image?.uri ? (
          <div className="p-hero-img" style={{ backgroundImage: `url("${form.image.uri}")` }}>
            {form.image.isIllustration ? <span>{lang === 'hi' ? 'चित्रांकन' : 'Illustration'}</span> : null}
            {form.image.credit ? <em>{form.image.credit} · {form.image.licence}</em> : null}
          </div>
        ) : null}
        <b>{title}</b>
        {first ? <p>{first}</p> : null}
        <small>{(form.sources ?? []).filter(x => x.url).length} {lang === 'hi' ? 'स्रोत' : 'sources'}</small>
      </div>
    </>
  );
}

