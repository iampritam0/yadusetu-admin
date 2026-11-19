// Every text in the app (buttons, titles, messages, section names), in English and Hindi. Leave a
// field empty to keep the app's own text. Published to updates/texts; phones pick it up within
// about 5 minutes and keep it offline.
import { Tr } from '../i18n';
import { useEffect, useMemo, useState } from 'react';
import { useSession } from '../App';
import { can, getFullModule, getTextsDoc, saveTexts } from '../services/data';
import { ask, Notice } from '../components/feedback';
import { Skeleton, useUnsavedWarning } from '../components/ui';

const SHOWN = 120;
const placeholders = text => [...String(text ?? '').matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(',');

// A replaced text must keep the same {placeholders} as the app's text, or the app would show "{count}".
export function textProblems(defaults, overrides) {
  const out = [];
  for (const lang of ['en', 'hi']) {
    for (const [key, value] of Object.entries(overrides[lang] ?? {})) {
      const base = defaults[lang]?.[key] ?? defaults.en?.[key];
      if (base !== undefined && value.trim() && placeholders(value) !== placeholders(base)) out.push(`${key} (${lang}): keep ${placeholders(base) ? `{${placeholders(base).split(',').join('}, {')}}` : 'no {…} parts'}`);
    }
  }
  return out;
}

export default function TextsPage() {
  const { admin } = useSession();
  const [defaults, setDefaults] = useState(null);
  const [overrides, setOverrides] = useState({ en: {}, hi: {} });
  const [saved, setSaved] = useState('{}');
  const [q, setQ] = useState('');
  const [onlyChanged, setOnlyChanged] = useState(false);
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([getFullModule('_texts'), getTextsDoc()])
      .then(([full, current]) => {
        setDefaults({ en: full.en ?? {}, hi: full.hi ?? {} });
        const o = { en: { ...(current.overrides?.en ?? {}) }, hi: { ...(current.overrides?.hi ?? {}) } };
        setOverrides(o);
        setSaved(JSON.stringify(o));
      })
      .catch(e => setMessage(`Could not load: ${e.message}`));
  }, []);
  const keys = useMemo(() => (defaults ? Object.keys(defaults.en) : []), [defaults]);
  useUnsavedWarning(JSON.stringify(overrides) !== saved);
  if (!defaults) return message ? <p className="error">{message}</p> : <Skeleton />;
  if (!keys.length) return <p className="empty">The app texts are not uploaded yet (node tools/catalog/build.mjs --upload in the yadusetu repo).</p>;

  const editable = can.publish(admin.role);
  const needle = q.trim().toLowerCase();
  const changed = key => Boolean(overrides.en[key] || overrides.hi[key]);
  const shown = keys.filter(k => (!onlyChanged || changed(k)) && (!needle || `${k} ${defaults.en[k]} ${defaults.hi[k] ?? ''} ${overrides.en[k] ?? ''} ${overrides.hi[k] ?? ''}`.toLowerCase().includes(needle)));
  const problems = textProblems(defaults, overrides);
  const dirty = JSON.stringify(overrides) !== saved;
  const count = Object.keys(overrides.en).length + Object.keys(overrides.hi).length;
  const setText = (lang, key, value) =>
    setOverrides(o => {
      const next = { ...o[lang] };
      if (value.trim()) next[key] = value;
      else delete next[key];
      return { ...o, [lang]: next };
    });

  const publish = async () => {
    if (!await ask('Publish these texts to every phone?')) return;
    setBusy(true);
    try {
      await saveTexts({ overrides }, `${count} replaced texts`);
      setSaved(JSON.stringify(overrides));
      setMessage('Published. Phones show the new texts within about 5 minutes.');
    } catch (e) {
      setMessage(`Not published: ${e.message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <h1>
        <Tr>Texts</Tr>
      </h1>
      <p className="muted">
        Every text in the app, in English and Hindi: buttons, titles, messages and section names. Type a new text to replace the app's own; empty keeps the app's. Parts in {'{curly brackets}'} are filled in by the app and must stay.
      </p>
      <Notice text={message} />
      <div className="filters">
        <input placeholder="Search a text or its key (e.g. Rezang, home.)" value={q} onChange={e => setQ(e.target.value)} />
        <label className="switch small">
          <input type="checkbox" checked={onlyChanged} onChange={e => setOnlyChanged(e.target.checked)} /> Only replaced ({count})
        </label>
        {editable ? (
          <button className="btn primary" disabled={busy || !dirty || problems.length > 0} onClick={publish}>
            Publish texts
          </button>
        ) : null}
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
      <p className="muted small">
        {shown.length} of {keys.length} texts{shown.length > SHOWN ? `, first ${SHOWN} shown. Search to narrow down.` : ''}
      </p>
      <table className="table texts-table">
        <thead>
          <tr>
            <th>Text</th>
            <th>English</th>
            <th>हिन्दी</th>
          </tr>
        </thead>
        <tbody>
          {shown.slice(0, SHOWN).map(key => (
            <tr key={key} className={changed(key) ? 'changed' : ''}>
              <td className="small mono">{key}</td>
              {['en', 'hi'].map(lang => (
                <td key={lang}>
                  <div className="muted small">{defaults[lang]?.[key] ?? '—'}</div>
                  <textarea
                    rows={1}
                    disabled={!editable}
                    className={lang === 'hi' ? 'hi' : ''}
                    placeholder="(app's own)"
                    value={overrides[lang][key] ?? ''}
                    onChange={e => setText(lang, key, e.target.value)}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
