// Rashifal (config/home → rashifal). The app writes each sign's day by itself from the Moon's
// transit (Chandra gochar). Here an admin can see that text for a date and replace it for any sign;
// the app shows the replacement on that date only. One date is kept at a time.
import { useEffect, useMemo, useState } from 'react';
import { useSession } from '../App';
import { can, getHomeConfig, saveRashifal } from '../services/data';
import { Bilingual, Skeleton } from '../components/ui';
import { Notice } from '../components/feedback';
import panchang from '../data/panchangCore';

const istToday = () => new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10);
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const filled = t => Boolean(t?.en?.trim() || t?.hi?.trim());

export default function RashifalPage() {
  const { admin } = useSession();
  const editable = can.publish(admin.role);
  const [saved, setSaved] = useState(undefined);
  const [date, setDate] = useState(istToday());
  const [text, setText] = useState({});
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getHomeConfig()
      .then(home => {
        const current = home.rashifal ?? null;
        setSaved(current);
        if (current?.date && current.date >= istToday()) {
          setDate(current.date);
          setText(current.text ?? {});
        }
      })
      .catch(e => setMessage(`Could not load: ${e.message}`));
  }, []);

  const day = useMemo(() => (ISO.test(date) ? panchang.panchangFor(date) : null), [date]);
  if (saved === undefined) return message ? <p className="error">{message}</p> : <Skeleton />;

  const pickDate = next => {
    setDate(next);
    setText(saved?.date === next ? saved.text ?? {} : {});
  };
  const store = async (next, done) => {
    setBusy(true);
    try {
      await saveRashifal(next);
      setSaved(next);
      setMessage(done);
    } catch (e) {
      setMessage(`Not saved: ${e.message}`);
    } finally {
      setBusy(false);
    }
  };
  const save = () => {
    const clean = Object.fromEntries(Object.entries(text).filter(([, t]) => filled(t)).map(([k, t]) => [k, { en: t.en?.trim() ?? '', hi: t.hi?.trim() ?? '' }]));
    return Object.keys(clean).length ? store({ date, text: clean }, `Saved for ${date}.`) : store(null, 'Cleared: the app shows the automatic text.');
  };
  const replacing = Object.values(text).filter(filled).length;
  const oldOther = saved?.date && saved.date !== date && saved.date >= istToday();

  return (
    <>
      <Notice text={message} />
      <h1>Rashifal</h1>
      <p className="muted">
        The app writes each rashi&apos;s day by itself from where the Moon stands, counted from that rashi (Chandra gochar). Here you can read that text for a date and
        write your own for any rashi; the app shows yours on that date only. Leave a rashi empty to keep the automatic text.
      </p>
      <div className="card">
        <div className="row">
          <div className="field">
            <label>Date</label>
            <input type="date" value={date} min={istToday()} onChange={e => pickDate(e.target.value)} />
          </div>
          {day ? (
            <p className="muted small">
              {panchang.summaryLine(day)} · Moon in {day.moonRashi.rashi.en} until {panchang.istTime(day.moonRashi.ends)}
              {panchang.dayOffset(day.moonRashi.ends, date) > 0 ? ' (next day)' : ''}
            </p>
          ) : null}
        </div>
        {oldOther ? <p className="muted small">Saving replaces the text kept for {saved.date}: one date is kept at a time.</p> : null}
      </div>

      {day
        ? panchang.RASHI.map((rashi, i) => {
            const auto = panchang.rashifalOf(day, i);
            return (
              <div className="card" key={rashi.key}>
                <h2>
                  {rashi.symbol} {rashi.hi} · {rashi.en} <span className="muted small">{'★'.repeat(auto.stars)}{'☆'.repeat(5 - auto.stars)}</span>
                </h2>
                <p className="small">
                  <strong>Automatic:</strong> {auto.text.hi}
                  <br />
                  <span className="muted">{auto.text.en}</span>
                </p>
                {editable ? <Bilingual label="Your text for this date (optional)" value={text[rashi.key]} onChange={v => setText({ ...text, [rashi.key]: v })} multiline /> : null}
              </div>
            );
          })
        : null}

      {editable ? (
        <div className="row">
          <button className="btn primary" disabled={busy || !day} onClick={save}>
            {replacing ? `Save ${replacing} rashi text${replacing > 1 ? 's' : ''} for ${date}` : 'Save (use automatic text)'}
          </button>
        </div>
      ) : (
        <p className="muted">Only admins who can publish can change the rashifal.</p>
      )}
    </>
  );
}
