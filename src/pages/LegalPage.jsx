// Privacy policy and terms of use shown in the app (Profile → Privacy & terms). Starts from the
// app's own text; published to updates/texts with the app texts. "Final" removes the app's
// "draft" note once someone qualified has reviewed the text.
import { Tr } from '../i18n';
import { useEffect, useState } from 'react';
import { useSession } from '../App';
import { can, getFullModule, getTextsDoc, saveTexts } from '../services/data';
import { FieldEditor } from '../components/FieldEditor';
import { Bilingual, Skeleton } from '../components/ui';
import { ask, Notice } from '../components/feedback';

const complete = list => list.length > 0 && list.every(s => (s.h?.en?.trim() || s.h?.hi?.trim()) && (s.p?.en?.trim() || s.p?.hi?.trim()));

export default function LegalPage() {
  const { admin } = useSession();
  const [base, setBase] = useState(null);
  const [legal, setLegal] = useState(null);
  const [tab, setTab] = useState('privacy');
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([getFullModule('_texts'), getTextsDoc()])
      .then(([full, current]) => {
        const own = full.legal ?? { privacy: [], terms: [] };
        setBase(own);
        setLegal({ updated: current.legal?.updated ?? own.updated, privacy: current.legal?.privacy ?? own.privacy, terms: current.legal?.terms ?? own.terms, final: Boolean(current.legal?.final) });
      })
      .catch(e => setMessage(`Could not load: ${e.message}`));
  }, []);
  if (!legal) return message ? <p className="error">{message}</p> : <Skeleton />;
  const ok = complete(legal.privacy) && complete(legal.terms);

  const publish = async reset => {
    if (!await ask(reset ? "Go back to the app's own privacy policy and terms?" : 'Publish the privacy policy and terms to every phone?')) return;
    setBusy(true);
    try {
      await saveTexts({ legal: reset ? null : legal }, reset ? 'Legal pages reset' : 'Legal pages');
      if (reset) setLegal({ ...base, final: false });
      setMessage(reset ? "Back to the app's own text." : 'Published. Phones show it within about 5 minutes.');
    } catch (e) {
      setMessage(`Not published: ${e.message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <h1>
        <Tr>Privacy & terms</Tr>
      </h1>
      <p className="muted">The privacy policy and terms of use in the app. Each part has a heading and a paragraph in Hindi and English. Have someone qualified review the text before marking it final.</p>
      <Notice text={message} />
      <div className="card">
        <Bilingual label="Last updated (shown under the text)" value={legal.updated} onChange={updated => setLegal(l => ({ ...l, updated }))} />
        <label className="switch small">
          <input type="checkbox" checked={legal.final} onChange={e => setLegal(l => ({ ...l, final: e.target.checked }))} /> Final, reviewed text (removes the app's "draft" note)
        </label>
      </div>
      <div className="row">
        {['privacy', 'terms'].map(k => (
          <button key={k} className={`btn small ${tab === k ? 'primary' : ''}`} onClick={() => setTab(k)}>
            {k === 'privacy' ? 'Privacy policy' : 'Terms of use'} ({legal[k].length})
          </button>
        ))}
      </div>
      <div className="card">
        <FieldEditor key={tab} name={tab === 'privacy' ? 'Privacy policy parts' : 'Terms parts'} value={legal[tab]} template={base[tab]} onChange={list => setLegal(l => ({ ...l, [tab]: list }))} />
      </div>
      {can.publish(admin.role) ? (
        <div className="row">
          <button className="btn primary" disabled={busy || !ok} onClick={() => publish(false)}>
            Publish
          </button>
          <button className="btn ghost" disabled={busy} onClick={() => publish(true)}>
            Reset to the app's own
          </button>
          {!ok ? <span className="error small">Every part needs a heading and a paragraph.</span> : null}
        </div>
      ) : null}
    </>
  );
}
