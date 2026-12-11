import { Tr } from '../i18n';
import { useEffect, useState } from 'react';
import { MODULES, getAppConfig, saveAppConfig, moduleName, uploadSponsorVideo } from '../services/data';
import { Bilingual, Skeleton } from '../components/ui';
import { ask, Notice } from '../components/feedback';

const EXPLORE = MODULES.filter(k => k !== 'news');
const DEFAULT_HOME = ['history', 'personalities', 'ahirRegiment', 'population', 'gaushala', 'culture'];

// Official links shown on the app's About screen; every one is optional.
const LINKS = [
  ['website', 'Website', 'https://…'],
  ['youtube', 'YouTube', 'https://youtube.com/@…'],
  ['instagram', 'Instagram', 'https://instagram.com/…'],
  ['facebook', 'Facebook', 'https://facebook.com/…'],
  ['x', 'X (Twitter)', 'https://x.com/…'],
  ['telegram', 'Telegram', 'https://t.me/…'],
  ['whatsapp', 'WhatsApp channel', 'https://whatsapp.com/channel/…'],
  ['email', 'Email', 'contact@…'],
  ['phone', 'Helpline number', '+91 …'],
];

export function linkProblem(key, value) {
  const v = String(value ?? '').trim();
  if (!v) return null;
  if (key === 'email') return /^[^@\s]+@[^@\s]+$/.test(v) ? null : 'Email looks wrong';
  if (key === 'phone') return /^\+?[0-9 -]{6,15}$/.test(v) ? null : 'Phone: digits, spaces, + only';
  return /^https:\/\/\S+$/.test(v) ? null : 'Must start with https://';
}

export default function AppConfigPage() {
  const [config, setConfig] = useState(null);
  const [message, setMessage] = useState(null);
  const [uploading, setUploading] = useState(false);
  useEffect(() => {
    getAppConfig().then(setConfig).catch(e => setMessage(e.message));
  }, []);
  if (!config) return message ? <p className="error">{message}</p> : <Skeleton />;
  const set = (key, value) => setConfig(c => ({ ...c, [key]: value }));
  const hidden = config.hiddenModules ?? [];
  const toggleModule = (key, show) => set('hiddenModules', show ? hidden.filter(k => k !== key) : [...hidden, key]);
  // Explore sections (news lives in Updates); default order and Home shortcuts match the app.
  const order = [...(config.moduleOrder ?? []).filter(k => MODULES.includes(k)), ...MODULES.filter(k => !(config.moduleOrder ?? []).includes(k))];
  const home = config.homeModules ?? DEFAULT_HOME;
  const move = (i, d) => {
    const next = [...order];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    set('moduleOrder', next);
  };
  const links = config.links ?? {};
  const linkErrors = LINKS.map(([key]) => linkProblem(key, links[key])).filter(Boolean);
  const save = async () => {
    if (!await ask('Apply these settings to every phone?')) return;
    try {
      await saveAppConfig(config);
      setMessage('Saved. Phones pick it up the next time the app opens.');
    } catch (e) {
      setMessage(`Not saved: ${e.message}`);
    }
  };
  return (
    <>
      <h1>
        <Tr>App config</Tr>
      </h1>
      <div className="card form">
        <label className="switch">
          <input type="checkbox" checked={Boolean(config.maintenance)} onChange={e => set('maintenance', e.target.checked)} /> Maintenance mode (app shows the maintenance screen)
        </label>
        <label className="switch">
          <input type="checkbox" checked={config.adsEnabled !== false} onChange={e => set('adsEnabled', e.target.checked)} /> Show ads in the app
        </label>
        <div className="grid2">
          <div className="field">
            <label>Sponsor video (MP4, up to 8 MB, about 15 seconds). It plays silently in the bottom-left corner, can be closed, and moves aside for Google ads.</label>
            <input type="file" accept="video/mp4" disabled={uploading} onChange={async e => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              setUploading(true);
              try {
                const url = await uploadSponsorVideo(file);
                set('sponsorVideo', { ...config.sponsorVideo, url });
                setMessage('Video uploaded. Press Save to show it in the app.');
              } catch (err) {
                setMessage(`Not uploaded: ${err.message}`);
              } finally {
                setUploading(false);
              }
            }} />
            {uploading ? <small>Uploading…</small> : null}
            <input value={config.sponsorVideo?.url ?? ''} onChange={e => set('sponsorVideo', e.target.value ? { ...config.sponsorVideo, url: e.target.value } : null)} placeholder="or paste an https://…/video.mp4 address" />
            {config.sponsorVideo?.url ? (
              <>
                <video src={config.sponsorVideo.url} muted loop autoPlay playsInline style={{ width: 240, borderRadius: 8, marginTop: 8 }} />
                <button type="button" className="btn ghost" onClick={() => set('sponsorVideo', null)}>Remove video</button>
              </>
            ) : null}
          </div>
          <div className="field">
            <label>Sponsor name</label>
            <input value={config.sponsorVideo?.sponsor ?? ''} disabled={!config.sponsorVideo} onChange={e => set('sponsorVideo', { ...config.sponsorVideo, sponsor: e.target.value })} />
          </div>
          <div className="field">
            <label>Sponsor link (https, optional)</label>
            <input value={config.sponsorVideo?.link ?? ''} disabled={!config.sponsorVideo} onChange={e => set('sponsorVideo', { ...config.sponsorVideo, link: e.target.value })} />
          </div>
        </div>
        <Bilingual label="Maintenance message" value={config.message ?? { en: '', hi: '' }} onChange={v => set('message', v)} multiline />
        <div className="grid2">
          <div className="field">
            <label>Latest version (optional update prompt)</label>
            <input value={config.latestVersion ?? ''} onChange={e => set('latestVersion', e.target.value || null)} placeholder="0.2.0" />
          </div>
          <div className="field">
            <label>Minimum version (forced update below this)</label>
            <input value={config.minVersion ?? ''} onChange={e => set('minVersion', e.target.value || null)} placeholder="0.1.0" />
          </div>
        </div>
        <h2>Sections in the app</h2>
        <p className="muted small">
          Order of the sections on Explore (and Home), which ones show, and which ones get a Home shortcut. A hidden section leaves Home, Explore and Search on every phone, without a new release. Section names
          are changed on the Texts page (modules.…).
        </p>
        <table className="table">
          <thead>
            <tr>
              <th>Order</th>
              <th>Section</th>
              <th>Shown</th>
              <th>On Home</th>
            </tr>
          </thead>
          <tbody>
            {order.map((key, i) => (
              <tr key={key}>
                <td className="row">
                  <button type="button" className="btn small ghost" disabled={i === 0} onClick={() => move(i, -1)}>
                    ↑
                  </button>
                  <button type="button" className="btn small ghost" disabled={i === order.length - 1} onClick={() => move(i, 1)}>
                    ↓
                  </button>
                </td>
                <td>{moduleName(key)}</td>
                <td>
                  <input type="checkbox" checked={!hidden.includes(key)} onChange={e => toggleModule(key, e.target.checked)} />
                </td>
                <td>{EXPLORE.includes(key) ? <input type="checkbox" checked={home.includes(key)} onChange={e => set('homeModules', e.target.checked ? [...home, key] : home.filter(k => k !== key))} /> : <span className="muted small">—</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h2>Official links (About screen)</h2>
        <div className="grid2">
          {LINKS.map(([key, label, placeholder]) => (
            <div className="field" key={key}>
              <label>
                {label}
                {linkProblem(key, links[key]) ? <span className="error"> · {linkProblem(key, links[key])}</span> : null}
              </label>
              <input value={links[key] ?? ''} placeholder={placeholder} onChange={e => set('links', { ...links, [key]: e.target.value.trim() || undefined })} />
            </div>
          ))}
        </div>

        <button className="btn primary" onClick={save} disabled={linkErrors.length > 0}>
          Save
        </button>
        <Notice text={message} />
      </div>
    </>
  );
}
