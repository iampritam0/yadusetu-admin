import { Tr } from '../i18n';
import { useEffect, useState } from 'react';
import { MODULES, getAppConfig, saveAppConfig } from '../services/data';
import { Bilingual } from '../components/ui';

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
  useEffect(() => {
    getAppConfig().then(setConfig).catch(e => setMessage(e.message));
  }, []);
  if (!config) return <p className="muted">{message ?? 'Loading…'}</p>;
  const set = (key, value) => setConfig(c => ({ ...c, [key]: value }));
  const hidden = config.hiddenModules ?? [];
  const toggleModule = (key, show) => set('hiddenModules', show ? hidden.filter(k => k !== key) : [...hidden, key]);
  const links = config.links ?? {};
  const linkErrors = LINKS.map(([key]) => linkProblem(key, links[key])).filter(Boolean);
  const save = async () => {
    if (!window.confirm('Apply these settings to every phone?')) return;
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
            <label>Sponsor video address (https, MP4). While set, AdMob banners stay off.</label>
            <input value={config.sponsorVideo?.url ?? ''} onChange={e => set('sponsorVideo', e.target.value ? { ...config.sponsorVideo, url: e.target.value } : null)} placeholder="https://…/video.mp4" />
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
        <p className="muted small">Untick to hide a section from Home, Explore and Search on every phone, without a new release (for example while its content is being checked).</p>
        <div className="module-grid">
          {MODULES.map(key => (
            <label key={key} className="switch">
              <input type="checkbox" checked={!hidden.includes(key)} onChange={e => toggleModule(key, e.target.checked)} /> {key}
            </label>
          ))}
        </div>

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
        {message ? <p className="ok">{message}</p> : null}
      </div>
    </>
  );
}
