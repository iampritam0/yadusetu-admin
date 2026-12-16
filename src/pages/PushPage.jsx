// Push notifications (Phase 12 item 18). One broadcast per day (enforced by the security rules).
// It shows at once in the app's notification inbox; phones get the system notification when the
// scheduled sender runs (GitHub Action, hourly) once Firebase Cloud Messaging is connected.
import { Tr } from '../i18n';
import { useEffect, useState } from 'react';
import { useSession } from '../App';
import { MODULES, PUSH_TOPICS, can, getTodayBroadcast, listOutbox, sendBroadcast, moduleName } from '../services/data';
import { Bilingual, Loadable, useLoad, when } from '../components/ui';
import PhonePreview from '../components/PhonePreview';
import { ask, Notice } from '../components/feedback';

const TOPIC_LABEL = { news: 'News', events: 'Events', festival: 'Festivals', regiment: 'Ahir Regiment', onThisDay: 'On this day', app: 'App updates' };
const LIMITS = { title: 65, body: 180 };
const blank = () => ({ topic: 'news', title: { en: '', hi: '' }, body: { en: '', hi: '' }, link: {} });
const pick = (text, lang) => (text ? text[lang] || text.en || text.hi || '' : '');

export function pushProblems(msg) {
  const problems = [];
  if (!msg.title.en.trim() || !msg.title.hi.trim()) problems.push('Title in Hindi and English');
  if (!msg.body.en.trim() || !msg.body.hi.trim()) problems.push('Message in Hindi and English');
  for (const lang of ['en', 'hi']) {
    if (msg.title[lang].length > LIMITS.title) problems.push(`Title (${lang}) is longer than ${LIMITS.title} characters`);
    if (msg.body[lang].length > LIMITS.body) problems.push(`Message (${lang}) is longer than ${LIMITS.body} characters`);
  }
  if (msg.link.url !== undefined && !/^https:\/\/\S+$/.test(msg.link.url)) problems.push('Web link must start with https://');
  if (msg.imageUrl && !/^https:\/\/\S+$/.test(msg.imageUrl)) problems.push('Image address must start with https://');
  if (msg.link.itemId !== undefined && !msg.link.itemId.trim()) problems.push('Item id is empty');
  return problems;
}

export default function PushPage() {
  const { admin } = useSession();
  const mayPush = can.publish(admin.role);
  const [msg, setMsg] = useState(blank);
  const [today, setToday] = useState(undefined);
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);
  const outbox = useLoad(listOutbox);

  useEffect(() => {
    getTodayBroadcast()
      .then(setToday)
      .catch(() => setToday(null));
  }, []);

  const problems = pushProblems(msg);
  const linkKind = msg.link.itemId !== undefined ? 'item' : msg.link.module ? 'module' : msg.link.url !== undefined ? 'url' : 'none';
  const set = (key, value) => setMsg(m => ({ ...m, [key]: value }));

  const send = async () => {
    if (!await ask('Send this notification to everyone who follows this topic? Only one broadcast is allowed per day.')) return;
    setBusy(true);
    try {
      const entry = await sendBroadcast(msg);
      setToday({ id: entry.id, json: JSON.stringify(entry), status: 'queued' });
      setMsg(blank());
      setMessage('Queued. It is in the app inbox now; phones get the notification on the next hourly send.');
      outbox.reload();
    } catch (e) {
      setMessage(e.code === 'permission-denied' ? "Not sent: today's broadcast is already used (or your role cannot send)." : `Not sent: ${e.message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <h1>
        <Tr>Push notifications</Tr>
      </h1>
      <p className="muted">
        {today === undefined ? 'Checking today…' : today ? '0 of 1 broadcast left today. The next one can go out tomorrow (India time).' : '1 of 1 broadcast left today.'}
      </p>
      <div className="editor">
        <fieldset className="card form" disabled={!mayPush || Boolean(today)}>
          <div className="field">
            <label>Topic (people choose topics in the app's notification settings)</label>
            <select value={msg.topic} onChange={e => set('topic', e.target.value)}>
              {PUSH_TOPICS.map(t => (
                <option key={t} value={t}>
                  {TOPIC_LABEL[t]}
                </option>
              ))}
            </select>
          </div>
          <Bilingual label={`Title (max ${LIMITS.title})`} value={msg.title} onChange={v => set('title', v)} required />
          <Bilingual label={`Message (max ${LIMITS.body})`} value={msg.body} onChange={v => set('body', v)} multiline required />
          <div className="field">
            <label>Image (optional, https, wide 2:1 works best, under 1 MB)</label>
            <input value={msg.imageUrl ?? ''} placeholder="https://… e.g. a festival or Shaurya Diwas poster" onChange={e => set('imageUrl', e.target.value.trim() || undefined)} />
            <span className="muted small">Shown big in the phone's notification and in the app's inbox. Use an image you own or with a free licence.</span>
          </div>
          <div className="field">
            <label>Tapping it opens</label>
            <div className="row">
              <select
                value={linkKind}
                style={{ width: 'auto' }}
                onChange={e => set('link', e.target.value === 'item' ? { itemId: '' } : e.target.value === 'module' ? { module: MODULES[0] } : e.target.value === 'url' ? { url: '' } : {})}>
                <option value="none">The notification inbox</option>
                <option value="item">An item</option>
                <option value="module">A section</option>
                <option value="url">A web page</option>
              </select>
              {linkKind === 'item' ? <input value={msg.link.itemId} placeholder="item id" onChange={e => set('link', { itemId: e.target.value.trim() })} /> : null}
              {linkKind === 'module' ? (
                <select value={msg.link.module} style={{ width: 'auto' }} onChange={e => set('link', { module: e.target.value })}>
                  {MODULES.map(m => (
                    <option key={m} value={m}>{moduleName(m)}</option>
                  ))}
                </select>
              ) : null}
              {linkKind === 'url' ? <input value={msg.link.url} placeholder="https://…" onChange={e => set('link', { url: e.target.value.trim() })} /> : null}
            </div>
          </div>
        </fieldset>
        <div className="editor-rail">
          <PhonePreview title="Notification preview">
            {lang => (
              <div className="p-push">
                <div className="p-push-head">
                  <span>YaduSetu</span>
                  <span>now</span>
                </div>
                <b>{pick(msg.title, lang) || (lang === 'hi' ? 'शीर्षक' : 'Title')}</b>
                <p>{pick(msg.body, lang) || (lang === 'hi' ? 'संदेश यहाँ दिखेगा' : 'Your message shows here')}</p>
                {msg.imageUrl ? <img src={msg.imageUrl} alt="" className="p-push-img" /> : null}
              </div>
            )}
          </PhonePreview>
          {problems.length && !today ? (
            <ul className="checks">
              {problems.map(p => (
                <li key={p} className="no">
                  ✗ {p}
                </li>
              ))}
            </ul>
          ) : null}
          {mayPush ? (
            <button className="btn primary" disabled={busy || problems.length > 0 || Boolean(today)} onClick={send}>
              {busy ? 'Sending…' : 'Send broadcast'}
            </button>
          ) : (
            <p className="muted small">Reviewers and super admins can send notifications.</p>
          )}
          <Notice text={message} />
        </div>
      </div>

      <h2>Sent and queued</h2>
      <Loadable state={outbox} empty="Nothing sent yet.">
        {rows => (
          <table className="table">
            <thead>
              <tr>
                <th>Notification</th>
                <th>Topic</th>
                <th>Status</th>
                <th>Queued</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(row => {
                const entry = JSON.parse(row.json ?? '{}');
                return (
                  <tr key={row.id}>
                    <td>
                      <b>{entry.title?.en}</b>
                      <div className="muted small">{entry.body?.en}</div>
                    </td>
                    <td>{TOPIC_LABEL[row.topic] ?? row.topic}</td>
                    <td>
                      <span className={`pill pill-${row.status === 'sent' ? 'published' : row.status === 'failed' || row.status === 'expired' ? 'removed' : 'review'}`}>{row.status}</span>
                      {row.error ? <div className="error small">{row.error}</div> : null}
                    </td>
                    <td className="small">{when(row.createdAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Loadable>
    </>
  );
}
