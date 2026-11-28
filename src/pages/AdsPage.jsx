// Ads (super admins): where AdMob banners may appear and which ad units they use. Saved in
// config/app → ads; phones apply it within about 5 minutes. Switching all ads off and the sponsor
// video stay on the App config page. The AdMob app id is inside the installed app (release only).
import { Tr } from '../i18n';
import { useEffect, useState } from 'react';
import { MODULES, getAppConfig, saveAppConfig, moduleName } from '../services/data';
import { ask, Notice } from '../components/feedback';
import { Skeleton } from '../components/ui';

// The app's screens that carry a banner (app/src/app/navigation), with plain names.
export const AD_SCREENS = [
  ['Home', 'Home'],
  ['Explore', 'Explore'],
  ['Updates', 'Updates (news and events)'],
  ['Saved', 'Saved'],
  ['Profile', 'Profile'],
  ['ModuleLanding', 'Section front pages'],
  ['ContentList', 'Lists of items'],
  ['GroupedList', 'Grouped lists'],
  ['ArticleDetail', 'Article pages'],
  ['PersonalityDetail', 'Person pages'],
  ['Timeline', 'Timeline'],
  ['Sources', 'Sources'],
  ['BattleOverview', 'Battle overview'],
  ['BattleChapter', 'Battle chapters'],
  ['MemorialWall', 'Memorial wall'],
  ['DemandUpdates', 'Ahir Regiment demand updates'],
  ['GaushalaDetail', 'Gaushala pages'],
  ['RegionList', 'Population: regions'],
  ['RegionDetail', 'Population: one region'],
  ['PopulationCompare', 'Population: compare'],
  ['Methodology', 'Population: how we count'],
  ['Search', 'Search'],
  ['About', 'About'],
  ['Help', 'Help'],
];
const PUBLISHER = 'ca-app-pub-3722396873678990';
const UNIT = /^ca-app-pub-\d{16}\/\d{10}$/;
export const unitProblem = unit => (!unit ? null : !UNIT.test(unit) ? 'Looks like ca-app-pub-…/1234567890' : !unit.startsWith(`${PUBLISHER}/`) ? "Not from this app's AdMob account" : null);

export default function AdsPage() {
  const [config, setConfig] = useState(null);
  const [message, setMessage] = useState(null);
  useEffect(() => {
    getAppConfig().then(setConfig).catch(e => setMessage(e.message));
  }, []);
  if (!config) return message ? <p className="error">{message}</p> : <Skeleton />;

  const ads = config.ads ?? {};
  const off = new Set(ads.offScreens ?? []);
  const offModules = new Set(ads.offModules ?? []);
  const units = ads.units ?? {};
  const setAds = next => setConfig(c => ({ ...c, ads: { ...ads, ...next } }));
  const toggle = (set, key, on) => {
    const next = new Set(set);
    if (on) next.delete(key);
    else next.add(key);
    return [...next];
  };
  const errors = ['banner', 'rectangle', 'rewarded'].map(k => unitProblem(units[k])).filter(Boolean);
  const save = async () => {
    if (!await ask('Apply these ad settings to every phone?')) return;
    try {
      await saveAppConfig(config);
      setMessage('Saved. Phones apply it within about 5 minutes.');
    } catch (e) {
      setMessage(`Not saved: ${e.message}`);
    }
  };

  return (
    <>
      <h1>
        <Tr>Ads</Tr>
      </h1>
      <p className="muted">
        Each page shows at most one labelled banner inside the page; full-screen and sound ads are never used. Untick a screen or a section to keep it free of ads. {config.adsEnabled === false ? 'All ads are switched off on the App config page right now.' : ''}
      </p>
      <Notice text={message} />
      <div className="card">
        <h2>Screens with a banner</h2>
        <div className="module-grid">
          {AD_SCREENS.map(([key, label]) => (
            <label key={key} className="switch">
              <input type="checkbox" checked={!off.has(key)} onChange={e => setAds({ offScreens: toggle(off, key, e.target.checked) })} /> {label}
            </label>
          ))}
        </div>
      </div>
      <div className="card">
        <h2>Sections with ads</h2>
        <p className="muted small">An unticked section has no banner on any of its pages (front page, lists, articles, people).</p>
        <div className="module-grid">
          {MODULES.map(key => (
            <label key={key} className="switch">
              <input type="checkbox" checked={!offModules.has(key)} onChange={e => setAds({ offModules: toggle(offModules, key, e.target.checked) })} /> {moduleName(key)}
            </label>
          ))}
        </div>
      </div>
      <div className="card">
        <h2>Ad units (optional)</h2>
        <p className="muted small">Empty uses the units built into the app. A new unit must come from this app's AdMob account ({PUBLISHER}). Test builds always show Google's test ads.</p>
        <div className="grid2">
          {[
            ['banner', 'Banner unit (lists and pages)'],
            ['rectangle', 'Medium rectangle unit (inside articles)'],
            ['rewarded', 'Rewarded unit (before the Parishad form is sent, and to open or download the member card)'],
          ].map(([key, label]) => (
            <div className="field" key={key}>
              <label>
                {label}
                {unitProblem(units[key]) ? <span className="error"> · {unitProblem(units[key])}</span> : null}
              </label>
              <input value={units[key] ?? ''} placeholder={`${PUBLISHER}/…`} onChange={e => setAds({ units: { ...units, [key]: e.target.value.trim() || undefined } })} />
            </div>
          ))}
        </div>
      </div>
      <button className="btn primary" onClick={save} disabled={errors.length > 0}>
        Save
      </button>
    </>
  );
}
