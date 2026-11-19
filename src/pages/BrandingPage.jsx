// Branding (super admins): logo, app name, splash and Home artwork, and theme colours. Saved in
// config/app → brand. Open apps change the logo, name and artwork within about 5 minutes; colours
// apply the next time a phone opens the app. The launcher icon and the very first system splash
// are part of the installed app and change only with a new release.
import { Tr } from '../i18n';
import { useEffect, useState } from 'react';
import { getAppConfig, saveAppConfig } from '../services/data';
import { setPanelBrand } from '../services/brand';
import appLogo from '../assets/logo.png';
import { ask, Notice } from '../components/feedback';
import { Skeleton } from '../components/ui';

// The app's own colours (app/src/theme/colors.js).
export const DEFAULT_COLOURS = {
  saffron: '#EA7C15',
  saffronDeep: '#B35A08',
  saffronTint: '#FDEBD8',
  gold: '#F4C542',
  goldTint: '#FBF0CC',
  goldText: '#7A5600',
  krishnaBlue: '#1E3A8A',
  blueTint: '#E4E9F5',
  navy: '#102A4C',
  ivory: '#FFF9EF',
};
const COLOUR_HELP = {
  saffron: 'Icons, highlights, progress',
  saffronDeep: 'Buttons and links (white text on it)',
  saffronTint: 'Icon tiles, selected chips',
  gold: 'Ornaments, logo ring',
  goldTint: 'Gold badges background',
  goldText: 'Text on gold badges',
  krishnaBlue: 'Information, secondary accent',
  blueTint: 'Blue badges background',
  navy: 'Headings, first part of the name',
  ivory: 'App background',
};
const HEX = /^#[0-9a-fA-F]{6}$/;
const HTTPS = /^https:\/\/\S+$/;

// WCAG contrast ratio of two #rrggbb colours.
export function contrast(a, b) {
  const lum = hex => {
    const [r, g, bl] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

export function brandProblems(brand) {
  const c = { ...DEFAULT_COLOURS, ...(brand.colours ?? {}) };
  const out = [];
  for (const [k, v] of Object.entries(brand.colours ?? {})) if (!HEX.test(v)) out.push(`${k}: use a colour like #EA7C15`);
  for (const k of ['logoUrl', 'splashArtUrl', 'heroArtUrl']) if (brand[k] && !HTTPS.test(brand[k])) out.push(`${k}: must start with https://`);
  if (brand.name && !brand.name.first?.trim()) out.push('Name: the first part cannot be empty');
  if (out.length) return out;
  const pairs = [
    ['White button text on saffronDeep', '#FFFFFF', c.saffronDeep],
    ['saffronDeep links on white cards', c.saffronDeep, '#FFFFFF'],
    ['navy headings on the ivory background', c.navy, c.ivory],
    ['goldText on goldTint badges', c.goldText, c.goldTint],
    ['Body text on the ivory background', '#1F2937', c.ivory],
  ];
  for (const [what, fg, bg] of pairs) {
    const r = contrast(fg, bg);
    if (r < 4.5) out.push(`${what} is hard to read (contrast ${r.toFixed(1)}, needs 4.5)`);
  }
  return out;
}

function ImageField({ label, help, value, onChange, fallback }) {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [value]);
  return (
    <div className="field">
      <label>{label}</label>
      <div className="row">
        <img src={value && !broken ? value : fallback} alt="" className="brand-thumb" onError={() => setBroken(true)} />
        <input value={value ?? ''} placeholder="https://… (empty = the app's own)" onChange={e => onChange(e.target.value.trim() || undefined)} />
      </div>
      {broken ? <span className="error small">This address does not open as an image.</span> : <span className="muted small">{help}</span>}
    </div>
  );
}

export default function BrandingPage() {
  const [config, setConfig] = useState(null);
  const [brand, setBrand] = useState({});
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getAppConfig()
      .then(c => {
        setConfig(c);
        setBrand(c.brand ?? {});
      })
      .catch(e => setMessage(`Could not load: ${e.message}`));
  }, []);
  if (!config) return message ? <p className="error">{message}</p> : <Skeleton />;

  const colours = { ...DEFAULT_COLOURS, ...(brand.colours ?? {}) };
  const name = brand.name ?? { first: 'Yadu', second: 'Setu' };
  const problems = brandProblems(brand);
  const set = (key, value) => setBrand(b => ({ ...b, [key]: value }));
  const setColour = (key, value) =>
    setBrand(b => {
      const next = { ...(b.colours ?? {}), [key]: value };
      if (value.toUpperCase() === DEFAULT_COLOURS[key]) delete next[key];
      return { ...b, colours: Object.keys(next).length ? next : undefined };
    });

  const save = async next => {
    setBusy(true);
    try {
      const clean = JSON.parse(JSON.stringify(next));
      const out = { ...config, brand: Object.keys(clean).length ? clean : null };
      await saveAppConfig(out);
      setConfig(out);
      setBrand(clean);
      setPanelBrand(out.brand);
      setMessage(next === brand ? 'Saved. Phones show the new logo, name and artwork within about 5 minutes; new colours apply when the app is opened next.' : "Back to the app's own branding.");
    } catch (e) {
      setMessage(`Not saved: ${e.message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="editor">
      <div className="editor-main">
        <h1>
          <Tr>Branding</Tr>
        </h1>
        <Notice text={message} />
        <div className="card">
          <h2>Name</h2>
          <p className="muted small">The wordmark has two parts in two colours (navy + saffron). The full name also replaces "YaduSetu" in the app's texts.</p>
          <div className="grid2">
            <div className="field">
              <label>First part (navy)</label>
              <input maxLength={24} value={name.first} onChange={e => set('name', { ...name, first: e.target.value })} />
            </div>
            <div className="field">
              <label>Second part (saffron)</label>
              <input maxLength={24} value={name.second} onChange={e => set('name', { ...name, second: e.target.value })} />
            </div>
          </div>
        </div>

        <div className="card">
          <h2>Logo and artwork</h2>
          <ImageField label="Logo (round, square image, at least 512×512)" help="Header, sign-in, profile, settings and every other place the round logo shows." value={brand.logoUrl} onChange={v => set('logoUrl', v)} fallback={appLogo} />
          <ImageField label="Splash artwork (tall, about 976×1672)" help="The app's opening screen. 'Made in India with ♥' always stays under it." value={brand.splashArtUrl} onChange={v => set('splashArtUrl', v)} fallback={appLogo} />
          <ImageField label="Home hero artwork (wide)" help="Home's top card when no festival hero is set on the Home screen page." value={brand.heroArtUrl} onChange={v => set('heroArtUrl', v)} fallback={appLogo} />
          <p className="muted small">Use images you own or with a free licence. Phones keep the last images, so they show offline too.</p>
        </div>

        <div className="card">
          <h2>Theme colours</h2>
          <p className="muted small">New colours apply the next time someone opens the app.</p>
          <div className="colour-grid">
            {Object.keys(DEFAULT_COLOURS).map(k => (
              <div className="field" key={k}>
                <label>
                  {k}
                  {brand.colours?.[k] ? <span className="pill pill-review">changed</span> : null}
                </label>
                <div className="row">
                  <input type="color" value={HEX.test(colours[k]) ? colours[k] : DEFAULT_COLOURS[k]} onChange={e => setColour(k, e.target.value.toUpperCase())} />
                  <input value={colours[k]} onChange={e => setColour(k, e.target.value.trim())} style={{ width: 110 }} />
                </div>
                <span className="muted small">{COLOUR_HELP[k]}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h2>Not changeable from here</h2>
          <p className="muted small">The launcher icon on the phone's home screen and the first system splash are inside the installed app; they change with a new Play Store release. "Made in India with ♥" always shows on the splash and sign-in screens.</p>
        </div>
      </div>

      <aside className="editor-rail card">
        <h3>Preview</h3>
        <div className="brand-preview" style={{ background: colours.ivory }}>
          <div className="row">
            <img src={brand.logoUrl || appLogo} alt="" className="brand-logo" style={{ borderColor: colours.gold }} />
            <b className="brand-word">
              <span style={{ color: colours.navy }}>{name.first}</span>
              <span style={{ color: colours.saffron }}>{name.second}</span>
            </b>
          </div>
          <p style={{ color: colours.navy, fontWeight: 700, margin: '12px 0 4px' }}>Section heading</p>
          <p style={{ color: '#1F2937', margin: 0 }}>Body text on the app background.</p>
          <div className="row" style={{ marginTop: 10 }}>
            <span className="brand-chip" style={{ background: colours.saffronTint, color: colours.saffronDeep }}>Chip</span>
            <span className="brand-chip" style={{ background: colours.goldTint, color: colours.goldText }}>Badge</span>
            <span className="brand-chip" style={{ background: colours.blueTint, color: colours.krishnaBlue }}>Info</span>
          </div>
          <button type="button" className="brand-button" style={{ background: colours.saffronDeep }}>
            Button
          </button>
        </div>
        {problems.length ? (
          <ul className="checks">
            {problems.map(p => (
              <li key={p} className="no">
                ✗ {p}
              </li>
            ))}
          </ul>
        ) : (
          <p className="ok small">✓ Everything is readable.</p>
        )}
        <button className="btn primary" disabled={busy || problems.length > 0} onClick={async () => await ask('Change the branding on every phone?') && save(brand)}>
          Save branding
        </button>
        <button className="btn ghost" disabled={busy || !config.brand} onClick={async () => await ask("Go back to the app's own logo, name, artwork and colours?") && save({})}>
          Reset to the app's own
        </button>
      </aside>
    </div>
  );
}
