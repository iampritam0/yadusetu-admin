// Local news (config/home → localNews). The app fetches each person's district news on the phone
// from Google News; crime and accident reports are already left out there. Here a master can take
// the Home card off, stop the 6 pm district push, and block more words. Below: the districts people
// read, and what the last evening pushes sent.
import { useEffect, useMemo, useState } from 'react';
import { useSession } from '../App';
import { can, getHomeConfig, listLocalNewsRuns, listNewsAreas, saveLocalNews } from '../services/data';
import { Skeleton, when } from '../components/ui';
import { Notice } from '../components/feedback';

const defaults = raw => ({ enabled: raw?.enabled !== false, push: raw?.push !== false, blocked: Array.isArray(raw?.blocked) ? raw.blocked : [] });
const wordsFrom = text => [...new Set(text.split(/[\n,]+/).map(w => w.trim()).filter(w => w.length >= 2))].slice(0, 200);

export default function LocalNewsPage() {
  const { admin } = useSession();
  const editable = can.publish(admin.role);
  const [saved, setSaved] = useState(undefined);
  const [form, setForm] = useState(null);
  const [words, setWords] = useState('');
  const [areas, setAreas] = useState(null);
  const [runs, setRuns] = useState(null);
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getHomeConfig()
      .then(home => {
        const current = defaults(home.localNews);
        setSaved(current);
        setForm(current);
        setWords(current.blocked.join('\n'));
      })
      .catch(e => setMessage(`Could not load: ${e.message}`));
    listNewsAreas().then(setAreas).catch(() => setAreas([]));
    listLocalNewsRuns().then(setRuns).catch(() => setRuns([]));
  }, []);

  // Districts grouped by state, most districts first.
  const byState = useMemo(() => {
    const groups = {};
    (areas ?? []).forEach(a => (groups[a.state] = [...(groups[a.state] ?? []), a]));
    return Object.entries(groups).sort((x, y) => y[1].length - x[1].length);
  }, [areas]);

  if (saved === undefined) return message ? <p className="error">{message}</p> : <Skeleton />;

  const next = { ...form, blocked: wordsFrom(words) };
  const dirty = JSON.stringify(next) !== JSON.stringify(saved);
  const save = async () => {
    setBusy(true);
    try {
      await saveLocalNews(next);
      setSaved(next);
      setWords(next.blocked.join('\n'));
      setMessage('Saved. Phones pick it up within 5 minutes; the next evening push follows it.');
    } catch (e) {
      setMessage(`Not saved: ${e.message}`);
    } finally {
      setBusy(false);
    }
  };
  const last = runs?.[0];

  return (
    <>
      <Notice text={message} />
      <h1>Local news</h1>
      <p className="muted">
        Each phone fetches the news of its own district from Google News (the district from the quiz, the Parishad form, or picked on Home). Murder, police, court, accident and
        similar reports are always left out. At 6 pm the server sends each district its newest headline, once per story, to people who have the Local news switch on.
      </p>

      <div className="card">
        <h2>Settings</h2>
        <label className="switch">
          <input type="checkbox" checked={form.enabled} disabled={!editable} onChange={e => setForm({ ...form, enabled: e.target.checked })} /> Show the Local news card on Home
        </label>
        <label className="switch">
          <input type="checkbox" checked={form.push} disabled={!editable} onChange={e => setForm({ ...form, push: e.target.checked })} /> Send the 6 pm district headline
        </label>
        <div className="field">
          <label>More words to leave out (one per line; Hindi or English)</label>
          <textarea rows={5} value={words} disabled={!editable} placeholder={'e.g.\nचुनाव प्रचार\nliquor shop'} onChange={e => setWords(e.target.value)} />
          <p className="muted small">A headline with any of these words is not shown in the app and not sent as a push. Plain words, not patterns.</p>
        </div>
        {editable ? (
          <div className="row">
            <button className="btn primary" disabled={busy || !dirty} onClick={save}>
              Save
            </button>
          </div>
        ) : (
          <p className="muted">Only admins who can publish can change these.</p>
        )}
      </div>

      <div className="card">
        <h2>Last evening push</h2>
        {runs === null ? (
          <Skeleton rows={2} />
        ) : !last ? (
          <p className="muted">No run yet. The first one is at 6 pm after the server update.</p>
        ) : (
          <>
            <p>
              {last.date}: {last.push === false ? 'switched off, nothing sent.' : `${last.sent} of ${last.areas} districts got a headline; ${last.nothingNew} had nothing new${last.failed ? `, ${last.failed} could not be fetched` : ''}.`}
            </p>
            {last.headlines?.length ? (
              <ul className="small">
                {last.headlines.map((h, i) => (
                  <li key={i}>
                    <strong>{h.district}</strong> ({h.state}): {h.title}
                  </li>
                ))}
              </ul>
            ) : null}
            {runs.length > 1 ? (
              <p className="muted small">
                Earlier: {runs.slice(1).map(r => `${r.date} · ${r.push === false ? 'off' : `${r.sent} sent`}`).join(' | ')}
              </p>
            ) : null}
          </>
        )}
      </div>

      <div className="card">
        <h2>Districts people read{areas ? ` (${areas.length})` : ''}</h2>
        <p className="muted small">Opened in the last 30 days by someone with Local news notifications on. Only the district is known, not who.</p>
        {areas === null ? (
          <Skeleton rows={3} />
        ) : !areas.length ? (
          <p className="muted">None yet.</p>
        ) : (
          byState.map(([state, list]) => (
            <p key={state} className="small">
              <strong>
                {state} ({list.length}):
              </strong>{' '}
              {list.map(a => a.district).join(', ')}
            </p>
          ))
        )}
        {areas?.length ? <p className="muted small">Latest: {when(areas[0].seenAt)}</p> : null}
      </div>
    </>
  );
}
