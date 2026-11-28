// Home screen extras the app shows live (config/home): announcement banner, hero carousel, festival hero,
// featured item and thought of the day. Open apps pick changes up within about 5 minutes.
import { Tr } from '../i18n';
import { useEffect, useState } from 'react';
import { useSession } from '../App';
import { MODULES, can, countVotes, getHomeConfig, listContent, saveHomeConfig, moduleName } from '../services/data';
import { Bilingual, Skeleton } from '../components/ui';
import PhonePreview from '../components/PhonePreview';
import { ask, Notice } from '../components/feedback';
import CarouselEditor, { carouselProblems } from '../components/CarouselEditor';

// India date (the app shows banners by IST too).
const today = () => new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10);
const newId = () => `b${Date.now().toString(36)}`;

function DateWindow({ value, onChange }) {
  return (
    <div className="grid2">
      <div className="field">
        <label>Show from (optional)</label>
        <input type="date" value={value.from ?? ''} onChange={e => onChange({ ...value, from: e.target.value || undefined })} />
      </div>
      <div className="field">
        <label>Show until (optional)</label>
        <input type="date" value={value.until ?? ''} min={value.from || undefined} onChange={e => onChange({ ...value, until: e.target.value || undefined })} />
      </div>
    </div>
  );
}

// Where a tap goes: nowhere, a module inside the app, or an https page.
export function LinkPicker({ value, onChange, label = 'On tap' }) {
  const kind = value?.module ? 'module' : value?.url !== undefined ? 'url' : 'none';
  return (
    <div className="field">
      <label>{label}</label>
      <div className="row">
        <select value={kind} onChange={e => onChange(e.target.value === 'module' ? { module: MODULES[0] } : e.target.value === 'url' ? { url: '' } : {})} style={{ width: 'auto' }}>
          <option value="none">Nothing</option>
          <option value="module">Open a section</option>
          <option value="url">Open a web page</option>
        </select>
        {kind === 'module' ? (
          <select value={value.module} onChange={e => onChange({ module: e.target.value })} style={{ width: 'auto' }}>
            {MODULES.map(m => (
              <option key={m} value={m}>{moduleName(m)}</option>
            ))}
          </select>
        ) : null}
        {kind === 'url' ? <input value={value.url} placeholder="https://…" onChange={e => onChange({ url: e.target.value })} style={{ flex: 1 }} /> : null}
      </div>
    </div>
  );
}

// A banner poster: wide image (2:1) shown above the banner text.
export function PosterField({ value, onChange }) {
  return (
    <div className="field">
      <label>Poster image (optional, https, wide 2:1)</label>
      <input value={value ?? ''} placeholder="https://… festival, Shaurya Diwas or event poster" onChange={e => onChange(e.target.value.trim() || undefined)} />
      {value ? <img src={value} alt="" className="poster-preview" /> : null}
      <span className="muted small">Use an image you own or with a free licence.</span>
    </div>
  );
}

export function homeProblems(home) {
  const problems = [];
  const https = url => !url || /^https:\/\/\S+$/.test(url);
  if (home.banner && !home.banner.text?.en && !home.banner.text?.hi && !home.banner.imageUrl) problems.push('Banner needs text in at least one language, or a poster.');
  if (home.banner && !https(home.banner.imageUrl)) problems.push('Banner poster must be an https address.');
  if (home.banner && !https(home.banner.link?.url)) problems.push('Banner link must start with https://');
  if (home.hero && !home.hero.title?.en && !home.hero.title?.hi) problems.push('Festival hero needs a title.');
  if (home.hero && !https(home.hero.imageUrl)) problems.push('Hero image must be an https address.');
  if (home.hero && !https(home.hero.cta?.url)) problems.push('Hero button link must start with https://');
  if (home.poll) {
    if (!home.poll.question?.en?.trim() || !home.poll.question?.hi?.trim()) problems.push('Poll question in Hindi and English.');
    if (home.poll.options.length < 2 || home.poll.options.some(o => !o.en?.trim() || !o.hi?.trim())) problems.push('Each poll answer in Hindi and English (2 to 4 answers).');
    if (home.poll.answer != null && !(home.poll.answer < home.poll.options.length)) problems.push('Quiz: the correct answer must be one of the answers.');
  }
  for (const entry of [home.banner, home.hero, home.poll]) {
    if (entry?.from && entry?.until && entry.until < entry.from) problems.push('"Show until" is before "Show from".');
  }
  problems.push(...carouselProblems(home.carousel));
  return problems;
}

export default function HomeScreenPage() {
  const { admin } = useSession();
  const [home, setHome] = useState(null);
  const [items, setItems] = useState([]);
  const [message, setMessage] = useState(null);
  const editable = can.publish(admin.role);

  useEffect(() => {
    getHomeConfig().then(setHome).catch(e => setMessage(`Could not load: ${e.message}`));
    listContent({ status: 'published' })
      .then(rows => setItems(rows))
      .catch(() => {});
  }, []);

  if (!home) return message ? <p className="error">{message}</p> : <Skeleton />;
  const set = (key, value) => setHome(h => ({ ...h, [key]: value }));
  const problems = homeProblems(home);

  const save = async () => {
    if (!await ask('Show these changes on every phone? Open apps update within about 5 minutes.')) return;
    try {
      await saveHomeConfig(home);
      setMessage('Saved. Phones show it the next time they check (app opened, or within 5 minutes).');
    } catch (e) {
      setMessage(`Not saved: ${e.message}`);
    }
  };

  return (
    <>
      <h1>
        <Tr>Home screen</Tr>
      </h1>
      <p className="muted">What the app's Home shows on top of its built-in content. Leave a section off to keep the default.</p>
      <div className="editor">
        <fieldset className="card form" disabled={!editable}>
          <h2>Announcement banner</h2>
          <label className="switch">
            <input type="checkbox" checked={Boolean(home.banner)} onChange={e => set('banner', e.target.checked ? { id: newId(), tone: 'info', text: { en: '', hi: '' } } : null)} /> Show a banner at the top of Home
          </label>
          {home.banner ? (
            <>
              <div className="field">
                <label>Style</label>
                <select value={home.banner.tone} onChange={e => set('banner', { ...home.banner, tone: e.target.value })}>
                  <option value="info">Information (blue)</option>
                  <option value="festival">Festival / greeting (gold)</option>
                  <option value="alert">Important (red)</option>
                  <option value="tribute">Tribute: Shaheedi / Shaurya Diwas (navy)</option>
                </select>
              </div>
              <Bilingual label="Text" value={home.banner.text} onChange={v => set('banner', { ...home.banner, text: v, id: newId() })} />
              <PosterField value={home.banner.imageUrl} onChange={imageUrl => set('banner', { ...home.banner, imageUrl, id: newId() })} />
              <LinkPicker value={home.banner.link} onChange={link => set('banner', { ...home.banner, link })} />
              <DateWindow value={home.banner} onChange={v => set('banner', v)} />
              <p className="muted small">People can close the banner; changing its text shows it to them again.</p>
            </>
          ) : null}

          <h2>Home carousel</h2>
          <CarouselEditor carousel={home.carousel} onChange={v => set('carousel', v)} LinkPicker={LinkPicker} DateWindow={DateWindow} />

          <h2>Festival hero</h2>
          <label className="switch">
            <input
              type="checkbox"
              checked={Boolean(home.hero)}
              onChange={e => set('hero', e.target.checked ? { overline: { en: '', hi: '' }, title: { en: '', hi: '' }, cta: { label: { en: '', hi: '' } }, from: today() } : null)}
            />{' '}
            Replace the Home hero (for a festival or campaign)
          </label>
          {home.hero ? (
            <>
              <Bilingual label="Small line above the title" value={home.hero.overline} onChange={v => set('hero', { ...home.hero, overline: v })} />
              <Bilingual label="Title" value={home.hero.title} onChange={v => set('hero', { ...home.hero, title: v })} required />
              <Bilingual label="Button text" value={home.hero.cta?.label} onChange={v => set('hero', { ...home.hero, cta: { ...home.hero.cta, label: v } })} />
              <LinkPicker label="Button opens" value={home.hero.cta} onChange={link => set('hero', { ...home.hero, cta: { label: home.hero.cta?.label, ...link } })} />
              <div className="field">
                <label>Artwork address (https, optional; free-licence image, shown on the right)</label>
                <input value={home.hero.imageUrl ?? ''} placeholder="https://upload.wikimedia.org/…" onChange={e => set('hero', { ...home.hero, imageUrl: e.target.value || undefined })} />
              </div>
              <DateWindow value={home.hero} onChange={v => set('hero', v)} />
            </>
          ) : null}

          <h2>Today's feature</h2>
          <div className="field">
            <label>Item id (published item or one built into the app; empty keeps the default)</label>
            <input list="home-items" value={home.featured?.itemId ?? ''} placeholder="e.g. h-krishna-dwarka" onChange={e => set('featured', e.target.value ? { itemId: e.target.value.trim() } : null)} />
            <datalist id="home-items">
              {items.map(item => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </datalist>
          </div>

          <h2>Poll or quiz</h2>
          <label className="switch">
            <input
              type="checkbox"
              checked={Boolean(home.poll)}
              onChange={e => set('poll', e.target.checked ? { id: `p${Date.now().toString(36)}`, question: { en: '', hi: '' }, options: [{ en: '', hi: '' }, { en: '', hi: '' }], answer: null, from: today() } : null)}
            />{' '}
            Ask a question on Home (one answer per phone)
          </label>
          {home.poll ? (
            <PollEditor poll={home.poll} onChange={poll => set('poll', poll)} />
          ) : null}

          <h2>Thought of the day</h2>
          <Bilingual label="Thought" value={home.thought?.text} onChange={v => set('thought', { ...home.thought, text: v })} multiline />
          <Bilingual label="By (optional)" value={home.thought?.by} onChange={v => set('thought', { ...home.thought, by: v })} />
        </fieldset>

        <div className="editor-rail">
          <PhonePreview home={home} />
          {problems.length ? (
            <ul className="checks">
              {problems.map(p => (
                <li key={p} className="no">
                  ✗ {p}
                </li>
              ))}
            </ul>
          ) : null}
          {editable ? (
            <button className="btn primary" disabled={problems.length > 0} onClick={save}>
              <Tr>Save to app</Tr>
            </button>
          ) : (
            <p className="muted small">Reviewers and super admins can change the Home screen.</p>
          )}
          <Notice text={message} />
        </div>
      </div>
    </>
  );
}

function PollEditor({ poll, onChange }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const setOption = (i, v) => onChange({ ...poll, options: poll.options.map((o, j) => (j === i ? v : o)) });
  const count = async () => {
    setBusy(true);
    setError(null);
    try {
      onChange({ ...poll, results: await countVotes(poll) });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  const results = poll.results;
  return (
    <>
      <Bilingual label="Question" value={poll.question} onChange={v => onChange({ ...poll, question: v, results: undefined })} required />
      {poll.options.map((o, i) => (
        <div key={i} className="row">
          <div style={{ flex: 1 }}>
            <Bilingual label={`Answer ${i + 1}`} value={o} onChange={v => setOption(i, v)} />
          </div>
          <label className="switch small" title="Quiz: mark the right answer">
            <input type="radio" name="poll-answer" checked={poll.answer === i} onChange={() => onChange({ ...poll, answer: i })} /> correct
          </label>
          {poll.options.length > 2 ? (
            <button className="btn small ghost" type="button" onClick={() => onChange({ ...poll, options: poll.options.filter((_, j) => j !== i), answer: null })}>
              Remove
            </button>
          ) : null}
        </div>
      ))}
      <div className="row">
        {poll.options.length < 4 ? (
          <button className="btn small" type="button" onClick={() => onChange({ ...poll, options: [...poll.options, { en: '', hi: '' }] })}>
            + Answer
          </button>
        ) : null}
        {poll.answer != null ? (
          <button className="btn small ghost" type="button" onClick={() => onChange({ ...poll, answer: null })}>
            Make it a poll (no right answer)
          </button>
        ) : null}
      </div>
      <DateWindow value={poll} onChange={v => onChange(v)} />
      <div className="row">
        <button className="btn small" type="button" disabled={busy} onClick={count}>
          {busy ? 'Counting…' : 'Count votes'}
        </button>
        <span className="muted small">Counted results are shown in the app after someone votes, once you save.</span>
      </div>
      {error ? <p className="error small">{error}</p> : null}
      {results ? (
        <ul className="checks">
          {poll.options.map((o, i) => (
            <li key={i}>
              {o.en}: {results.counts[i]} ({results.total ? Math.round((results.counts[i] / results.total) * 100) : 0}%){poll.answer === i ? ' ✓' : ''}
            </li>
          ))}
          <li className="muted small">
            {results.total} votes · counted {new Date(results.countedAt).toLocaleString('en-IN')}
          </li>
        </ul>
      ) : null}
    </>
  );
}

