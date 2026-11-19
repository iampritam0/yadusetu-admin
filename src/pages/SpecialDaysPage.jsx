// Special days calendar (config/home → specialDays): Shaurya Diwas, Kargil Vijay Diwas, national
// days and festivals. The app shows each as a Home banner (with an optional poster) on the day, or
// from a few days before, every year without anyone touching it. A day can also send the day's
// push notification by itself (the hourly sender queues it from 8 AM IST if no broadcast went out).
import { Tr } from '../i18n';
import { useEffect, useMemo, useState } from 'react';
import { useSession } from '../App';
import { PUSH_TOPICS, can, getHomeConfig, saveSpecialDays } from '../services/data';
import { Bilingual, Skeleton } from '../components/ui';
import { LinkPicker, PosterField } from './HomeScreenPage';
import { ask, Notice } from '../components/feedback';

const DAY_MS = 86_400_000;
const istToday = () => new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10);
const pad = n => String(n).padStart(2, '0');
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const TONES = { tribute: 'Tribute (navy)', festival: 'Festival / greeting (gold)', info: 'Information (blue)' };

// Same rules as the app (app/src/services/specialDays.js).
export function datesOf(entry, today) {
  if (entry.repeat === 'dates') return (entry.dates ?? []).filter(d => ISO.test(d));
  const year = Number(today.slice(0, 4));
  return [year - 1, year, year + 1].map(y => `${y}-${pad(entry.month)}-${pad(entry.day)}`).filter(d => new Date(`${d}T00:00:00Z`).getUTCDate() === Number(entry.day));
}
export const nextDate = (entry, today) => datesOf(entry, today).filter(d => d >= today).sort()[0] ?? null;
const daysUntil = (date, today) => Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / DAY_MS);

// Days most people expect; festivals by tithi need their date each year, so none is guessed here.
export const SUGGESTED = [
  { id: 'republic-day', repeat: 'yearly', month: 1, day: 26, tone: 'festival', name: { en: 'Republic Day', hi: 'गणतंत्र दिवस' }, text: { en: 'Happy Republic Day', hi: 'गणतंत्र दिवस की शुभकामनाएँ' } },
  { id: 'kargil-vijay-diwas', repeat: 'yearly', month: 7, day: 26, tone: 'tribute', name: { en: 'Kargil Vijay Diwas', hi: 'कारगिल विजय दिवस' }, text: { en: 'Kargil Vijay Diwas: salute to the heroes of 1999', hi: 'कारगिल विजय दिवस: 1999 के वीरों को सलाम' }, link: { module: 'ahirRegiment' } },
  { id: 'independence-day', repeat: 'yearly', month: 8, day: 15, tone: 'festival', name: { en: 'Independence Day', hi: 'स्वतंत्रता दिवस' }, text: { en: 'Happy Independence Day', hi: 'स्वतंत्रता दिवस की शुभकामनाएँ' } },
  { id: 'rezang-la-shaurya-diwas', repeat: 'yearly', month: 11, day: 18, tone: 'tribute', name: { en: 'Rezang La Shaurya Diwas', hi: 'रेज़ांग ला शौर्य दिवस' }, text: { en: 'Rezang La Shaurya Diwas: remembering the heroes of 13 Kumaon, 18 November 1962', hi: 'रेज़ांग ला शौर्य दिवस: 13 कुमाऊँ के वीरों को नमन, 18 नवंबर 1962' }, link: { module: 'ahirRegiment' } },
];

const blank = () => ({ id: `sd${Date.now().toString(36)}`, enabled: true, repeat: 'yearly', month: 1, day: 1, showFrom: 0, tone: 'festival', name: { en: '', hi: '' }, text: { en: '', hi: '' } });

export function dayProblems(entry) {
  const out = [];
  if (!entry.name?.en?.trim() || !entry.name?.hi?.trim()) out.push('Name in Hindi and English');
  if (!entry.text?.en?.trim() && !entry.text?.hi?.trim() && !entry.imageUrl) out.push('Banner text or a poster');
  if (entry.imageUrl && !/^https:\/\/\S+$/.test(entry.imageUrl)) out.push('Poster must be an https address');
  if (entry.repeat === 'yearly' && !(entry.day >= 1 && entry.day <= new Date(Date.UTC(2024, entry.month, 0)).getUTCDate())) out.push('A day that exists in that month');
  if (entry.repeat === 'dates' && !(entry.dates ?? []).some(d => ISO.test(d))) out.push('At least one date');
  if (entry.link?.url !== undefined && !/^https:\/\/\S+$/.test(entry.link.url)) out.push('Web link must start with https://');
  if (entry.push?.enabled && (!entry.push.title?.en?.trim() || !entry.push.title?.hi?.trim() || !entry.push.body?.en?.trim() || !entry.push.body?.hi?.trim())) out.push('Notification title and message in Hindi and English');
  return out;
}

function DayForm({ entry, onChange, onSave, onCancel, busy }) {
  const set = (k, v) => onChange({ ...entry, [k]: v });
  const problems = dayProblems(entry);
  return (
    <div className="card">
      <h2>{entry.name?.en || 'New special day'}</h2>
      <label className="switch small">
        <input type="checkbox" checked={entry.enabled !== false} onChange={e => set('enabled', e.target.checked)} /> Switched on
      </label>
      <Bilingual label="Name (for this list and the notification)" value={entry.name} onChange={v => set('name', v)} required />
      <div className="field">
        <label>When</label>
        <select value={entry.repeat} onChange={e => set('repeat', e.target.value)} style={{ width: 'auto' }}>
          <option value="yearly">Same date every year</option>
          <option value="dates">Different date each year (festival by tithi)</option>
        </select>
      </div>
      {entry.repeat === 'yearly' ? (
        <div className="grid2">
          <div className="field">
            <label>Day</label>
            <input type="number" min={1} max={31} value={entry.day} onChange={e => set('day', Number(e.target.value))} />
          </div>
          <div className="field">
            <label>Month</label>
            <select value={entry.month} onChange={e => set('month', Number(e.target.value))}>
              {MONTHS.map((m, i) => (
                <option key={m} value={i + 1}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>
      ) : (
        <div className="field">
          <label>Dates (one per year; check each in the panchang)</label>
          {(entry.dates ?? []).map((d, i) => (
            <div className="row" key={i}>
              <input type="date" value={d} onChange={e => set('dates', entry.dates.map((x, j) => (j === i ? e.target.value : x)))} />
              <button type="button" className="btn small ghost" onClick={() => set('dates', entry.dates.filter((_, j) => j !== i))}>
                ✕
              </button>
            </div>
          ))}
          <button type="button" className="btn small" onClick={() => set('dates', [...(entry.dates ?? []), ''])}>
            + Add a date
          </button>
        </div>
      )}
      <div className="grid2">
        <div className="field">
          <label>Show the banner from</label>
          <select value={entry.showFrom ?? 0} onChange={e => set('showFrom', Number(e.target.value))}>
            {[0, 1, 2, 3, 5, 7].map(n => (
              <option key={n} value={n}>
                {n === 0 ? 'Only on the day' : `${n} day${n > 1 ? 's' : ''} before`}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Style</label>
          <select value={entry.tone} onChange={e => set('tone', e.target.value)}>
            {Object.entries(TONES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
      </div>
      <Bilingual label="Banner text" value={entry.text} onChange={v => set('text', v)} />
      <PosterField value={entry.imageUrl} onChange={v => set('imageUrl', v)} />
      <LinkPicker value={entry.link} onChange={link => set('link', link)} />

      <fieldset className="fe-group">
        <legend>Notification on the day</legend>
        <label className="switch small">
          <input type="checkbox" checked={Boolean(entry.push?.enabled)} onChange={e => set('push', e.target.checked ? { enabled: true, topic: 'app', title: entry.push?.title ?? { ...entry.name }, body: entry.push?.body ?? { ...entry.text } } : { ...entry.push, enabled: false })} /> Send a push notification
          on the day (from 8 AM; skipped if a broadcast already went out that day)
        </label>
        {entry.push?.enabled ? (
          <>
            <div className="field">
              <label>Topic</label>
              <select value={entry.push.topic} onChange={e => set('push', { ...entry.push, topic: e.target.value })} style={{ width: 'auto' }}>
                {PUSH_TOPICS.map(t => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </div>
            <Bilingual label="Title (max 65)" value={entry.push.title} onChange={v => set('push', { ...entry.push, title: v })} required />
            <Bilingual label="Message (max 180)" value={entry.push.body} onChange={v => set('push', { ...entry.push, body: v })} multiline required />
            <p className="muted small">The poster above goes with it as the notification image.</p>
          </>
        ) : null}
      </fieldset>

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
        <button className="btn primary" disabled={busy || problems.length > 0} onClick={onSave}>
          Save day
        </button>
        <button className="btn ghost" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}

export default function SpecialDaysPage() {
  const { admin } = useSession();
  const editable = can.publish(admin.role);
  const [days, setDays] = useState(null);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);
  const today = istToday();

  useEffect(() => {
    getHomeConfig()
      .then(home => setDays(home.specialDays ?? []))
      .catch(e => setMessage(`Could not load: ${e.message}`));
  }, []);
  const sorted = useMemo(() => (days ?? []).map(d => ({ d, next: nextDate(d, today) })).sort((a, b) => (a.next ?? '9999').localeCompare(b.next ?? '9999')), [days, today]);
  if (!days) return message ? <p className="error">{message}</p> : <Skeleton />;

  const store = async (next, done) => {
    setBusy(true);
    try {
      const clean = next.map(d => ({ ...d, dates: d.repeat === 'dates' ? (d.dates ?? []).filter(x => ISO.test(x)).sort() : undefined }));
      await saveSpecialDays(clean);
      setDays(clean);
      setEditing(null);
      setMessage(done);
    } catch (e) {
      setMessage(`Not saved: ${e.message}`);
    } finally {
      setBusy(false);
    }
  };
  const missing = SUGGESTED.filter(s => !days.some(d => d.id === s.id));

  return (
    <>
      <h1>
        <Tr>Special days</Tr>
      </h1>
      <p className="muted">
        Days the app marks on Home every year: a banner (and poster) on the day, without anyone having to put it up. Phones pick up changes within about 5 minutes.
      </p>
      <Notice text={message} />
      {editing ? (
        <DayForm
          entry={editing}
          busy={busy}
          onChange={setEditing}
          onCancel={() => setEditing(null)}
          onSave={() => store([...days.filter(d => d.id !== editing.id), editing], `Saved "${editing.name.en}".`)}
        />
      ) : editable ? (
        <div className="row wrap">
          <button className="btn primary" onClick={() => setEditing(blank())}>
            + Add a special day
          </button>
          {missing.length ? (
            <button className="btn" disabled={busy} onClick={() => store([...days, ...missing.map(s => ({ ...s, enabled: true, showFrom: 0 }))], `Added ${missing.map(s => s.name.en).join(', ')}.`)}>
              Add common days ({missing.map(s => s.name.en).join(', ')})
            </button>
          ) : null}
        </div>
      ) : null}
      <p className="muted small">Festivals by tithi (Janmashtami, Govardhan Puja…) fall on a different date each year: add them with "Different date each year" and enter each year's date.</p>
      <table className="table">
        <thead>
          <tr>
            <th>Day</th>
            <th>Next</th>
            <th>Banner</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {sorted.length === 0 ? (
            <tr>
              <td colSpan={4} className="empty">
                No special days yet.
              </td>
            </tr>
          ) : null}
          {sorted.map(({ d, next }) => {
            const inDays = next ? daysUntil(next, today) : null;
            return (
              <tr key={d.id}>
                <td>
                  <b>{d.name?.en}</b>
                  <div className="muted small">
                    {d.name?.hi} · {d.repeat === 'yearly' ? `every ${d.day} ${MONTHS[d.month - 1]}` : `${(d.dates ?? []).length} date${(d.dates ?? []).length === 1 ? '' : 's'}`}
                    {d.push?.enabled ? ' · 🔔 notification' : ''}
                  </div>
                </td>
                <td>
                  {d.enabled === false ? <span className="pill">off</span> : next ? (inDays === 0 ? <span className="pill pill-published">today</span> : `${next} · in ${inDays} days`) : <span className="error small">no date ahead</span>}
                </td>
                <td>
                  {d.imageUrl ? <img src={d.imageUrl} alt="" className="brand-thumb" /> : null}
                  <span className="small">{d.text?.en}</span>
                </td>
                <td className="row">
                  {editable ? (
                    <>
                      <button className="btn small" onClick={() => setEditing(structuredClone(d))}>
                        Edit
                      </button>
                      <button className="btn small ghost" disabled={busy} onClick={async () => await ask(`Delete "${d.name?.en}"?`) && store(days.filter(x => x.id !== d.id), `Deleted "${d.name?.en}".`)}>
                        Delete
                      </button>
                    </>
                  ) : null}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}
