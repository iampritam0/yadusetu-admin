import { Tr, useLang } from '../i18n';
import { Link } from 'react-router-dom';
import { useSession } from '../App';
import { analytics, counts, getAppConfig, getHomeConfig, moduleName } from '../services/data';
import { BarList, ColumnChart, SplitBar } from '../components/charts';
import { mayOpen } from '../components/Layout';
import { emulated } from '../services/firebase';
import { useLoad } from '../components/ui';
import Icon from '../components/Icon';
import { nextDate } from './SpecialDaysPage';

const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
const istToday = () => new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10);
const DAY_MS = 86_400_000;

function greeting() {
  const h = new Date(Date.now() + 330 * 60 * 1000).getUTCHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

async function loadDashboard() {
  const [c, app, home, stats] = await Promise.all([counts(), getAppConfig().catch(() => ({})), getHomeConfig().catch(() => ({})), analytics().catch(() => null)]);
  const today = istToday();
  const upcoming = (home.specialDays ?? [])
    .filter(d => d.enabled !== false)
    .map(d => ({ d, next: nextDate(d, today) }))
    .filter(x => x.next)
    .sort((a, b) => a.next.localeCompare(b.next))
    .slice(0, 4)
    .map(x => ({ ...x, inDays: Math.round((Date.parse(`${x.next}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / DAY_MS) }));
  return { c, app, home, upcoming, stats };
}

function Kpi({ to, icon, tone, value, label, hint }) {
  return (
    <Link to={to} className={`kpi kpi-${tone}`}>
      <span className="kpi-icon">
        <Icon name={icon} size={20} />
      </span>
      <span className="kpi-body">
        <b>{value}</b>
        <span>{label}</span>
        {hint ? <em>{hint}</em> : null}
      </span>
    </Link>
  );
}

function Stat({ icon, tone, value, label, sub }) {
  return (
    <div className={`kpi kpi-${tone} kpi-static`}>
      <span className="kpi-icon">
        <Icon name={icon} size={20} />
      </span>
      <span className="kpi-body">
        <b>{typeof value === 'number' ? value.toLocaleString('en-IN') : value}</b>
        <span>{label}</span>
        {sub ? <small>{sub}</small> : null}
      </span>
    </div>
  );
}

// App analytics: who uses the app and what it holds.
function Analytics({ s, t }) {
  const sections = Object.entries(s.sections)
    .map(([key, value]) => ({ label: moduleName(key), value }))
    .sort((a, b) => b.value - a.value);
  const totalItems = sections.reduce((n, r) => n + r.value, 0);
  return (
    <>
      <h2 className="section-title">
        <Tr>App analytics</Tr>
      </h2>
      <div className="kpis">
        <Stat icon="users" tone="saffron" value={s.users.total} label={t('App users')} sub={`+${s.users.week} ${t('this week')} · +${s.users.today} ${t('today')}`} />
        <Stat icon="items" tone="blue" value={totalItems} label={t('Items in the app')} sub={`${s.content.published} ${t('changed from the panel')}`} />
        <Stat icon="bell" tone="green" value={s.pushes30} label={t('Notifications, last 30 days')} />
        <Stat icon="check" tone="blue" value={s.votes} label={t('Poll votes')} />
        <Stat icon="shield" tone={s.accounts.blocked ? 'danger' : 'muted'} value={s.accounts.blocked} label={t('Blocked numbers')} sub={`${s.accounts.added} ${t('added')} · ${s.accounts.removed} ${t('removed')}`} />
      </div>
      <div className="analytics-grid">
        <div className="card">
          <div className="card-head">
            <h2>{t('New app users per day')}</h2>
            <span className="muted small">{t('Last 30 days')}</span>
          </div>
          {s.users.total ? <ColumnChart data={s.users.perDay} label={t('new users')} /> : <p className="muted small">{t('No app users yet. Profiles appear once phone sign-in is switched on.')}</p>}
        </div>
        <div className="card">
          <h2>{t('Language')}</h2>
          <SplitBar
            parts={[
              { label: 'हिन्दी', value: s.users.lang.hi, tone: 'a' },
              { label: 'English', value: s.users.lang.en, tone: 'b' },
            ]}
          />
          <h2 className="mt">{t('Top regions')}</h2>
          <BarList rows={s.users.regions.map(([label, value]) => ({ label, value }))} empty={t('Nobody has shared a region yet.')} />
        </div>
        <div className="card">
          <h2>{t('Content per section')}</h2>
          <BarList rows={sections} empty={t('Upload the app catalog to see this.')} />
        </div>
      </div>
    </>
  );
}

const ACTIONS = [
  { to: '/items', icon: 'items', label: 'Edit app content', text: 'Any battle, person, place or gaushala' },
  { to: '/push', icon: 'send', label: 'Send a notification', text: 'One broadcast a day, with an image', min: 'master' },
  { to: '/home-screen', icon: 'home', label: 'Change Home', text: 'Banner, poster, festival hero, poll', min: 'master' },
  { to: '/special-days', icon: 'calendar', label: 'Special days', text: 'Shaurya Diwas, festivals, national days', min: 'master' },
  { to: '/users', icon: 'users', label: 'Manage users', text: 'Add, block or remove a number', min: 'master' },
  { to: '/review', icon: 'check', label: 'Waiting for approval', text: 'Drafts sent for review' },
  { to: '/reports', icon: 'flag', label: 'Reports from users', text: 'Corrections and removal requests' },
  { to: '/branding', icon: 'palette', label: 'Branding', text: 'Logo, name, artwork, colours', min: 'super' },
];

export default function DashboardPage() {
  const { user, admin } = useSession();
  const { t } = useLang();
  const state = useLoad(loadDashboard);
  const first = String(user.displayName ?? user.email ?? '').split(/[\s@]/)[0];
  const data = state.data;

  return (
    <>
      <section className="welcome">
        <div>
          <p className="welcome-kicker">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' })}</p>
          <h1>
            {t(greeting())}, {first}
          </h1>
          <p className="muted">
            <Tr>Everything in the app is run from here: content, Home, notifications, users and branding.</Tr>
          </p>
        </div>
        <div className="row">
          <Link to="/items" className="btn primary">
            <Icon name="plus" size={16} /> <Tr>New item</Tr>
          </Link>
          <Link to="/push" className="btn">
            <Icon name="send" size={16} /> <Tr>Send notification</Tr>
          </Link>
        </div>
      </section>

      {state.loading ? <div className="loading-bar" /> : null}
      {state.error ? <p className="error">Could not load: {state.error}</p> : null}

      {data ? (
        <>
          {data.stats ? <Analytics s={data.stats} t={t} /> : null}

          <h2 className="section-title">
            <Tr>Work waiting</Tr>
          </h2>
          <div className="kpis">
            <Kpi to="/review" icon="check" tone="saffron" value={data.c.review} label={t('Items in review')} />
            <Kpi to="/reports" icon="flag" tone={data.c.removals ? 'danger' : 'blue'} value={data.c.reports} label={t('Open reports')} hint={data.c.removals ? `${data.c.removals} removal requests` : null} />
            <Kpi to="/queue" icon="inbox" tone="blue" value={data.c.queue} label={t('Discovered, not yet handled')} />
            <Kpi to="/members" icon="users" tone={data.c.pendingPosts ? 'saffron' : 'green'} value={data.c.members ?? '—'} label={t('Parishad members')} hint={data.c.pendingPosts ? `${data.c.pendingPosts} posts to confirm` : null} />
            <Kpi to="/gaushala" icon="cow" tone={data.c.gaushalaDue ? 'danger' : 'green'} value={data.c.gaushalaDue ?? '—'} label={t('Gaushalas due for re-verification')} />
            <Kpi to="/push" icon="bell" tone={data.c.broadcastUsed ? 'muted' : 'green'} value={data.c.broadcastUsed ? '0' : '1'} label={t('Broadcast left today')} />
          </div>

          <div className="dash-grid">
            <div className="card">
              <h2>
                <Tr>Quick actions</Tr>
              </h2>
              <div className="actions-grid">
                {ACTIONS.filter(a => mayOpen(a, admin.role)).map(a => (
                  <Link key={a.to} to={a.to} className="action">
                    <span className="action-icon">
                      <Icon name={a.icon} size={18} />
                    </span>
                    <span>
                      <b>{t(a.label)}</b>
                      <small>{t(a.text)}</small>
                    </span>
                  </Link>
                ))}
              </div>
            </div>

            <div className="card">
              <h2>
                <Tr>App right now</Tr>
              </h2>
              <ul className="status-list">
                <li>
                  <span className={`dot ${data.app.maintenance ? 'dot-danger' : 'dot-ok'}`} />
                  <span>{data.app.maintenance ? t('Maintenance mode is ON') : t('App is open for everyone')}</span>
                  <Link to="/config">{t('Change')}</Link>
                </li>
                <li>
                  <span className={`dot ${data.app.adsEnabled === false ? 'dot-muted' : 'dot-ok'}`} />
                  <span>{data.app.adsEnabled === false ? t('Ads are off') : t('Ads are on')}</span>
                  <Link to="/ads">{t('Change')}</Link>
                </li>
                <li>
                  <span className={`dot ${data.home.banner ? 'dot-ok' : 'dot-muted'}`} />
                  <span>{data.home.banner ? t('A Home banner is set') : t('No Home banner')}</span>
                  <Link to="/home-screen">{t('Change')}</Link>
                </li>
                <li>
                  <span className={`dot ${(data.app.hiddenModules ?? []).length ? 'dot-warn' : 'dot-ok'}`} />
                  <span>{(data.app.hiddenModules ?? []).length ? `${t('Hidden sections')}: ${data.app.hiddenModules.join(', ')}` : t('All sections are shown')}</span>
                  <Link to="/config">{t('Change')}</Link>
                </li>
                <li>
                  <span className={`dot ${data.app.brand ? 'dot-warn' : 'dot-ok'}`} />
                  <span>{data.app.brand ? t('Custom branding is in use') : t("The app's own branding")}</span>
                  <Link to="/branding">{t('Change')}</Link>
                </li>
              </ul>
            </div>

            <div className="card">
              <h2>
                <Tr>Coming up</Tr>
              </h2>
              {data.upcoming.length ? (
                <ul className="upcoming">
                  {data.upcoming.map(({ d, next, inDays }) => (
                    <li key={d.id}>
                      <span className="date-chip">
                        <b>{next.slice(8, 10)}</b>
                        <span>{new Date(`${next}T00:00:00Z`).toLocaleDateString('en-IN', { month: 'short', timeZone: 'UTC' })}</span>
                      </span>
                      <span className="upcoming-text">
                        <b>{d.name?.en}</b>
                        <small>
                          {inDays === 0 ? t('Today') : `${t('in')} ${inDays} ${t('days')}`}
                          {d.push?.enabled ? ' · 🔔' : ''}
                        </small>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted small">
                  <Tr>No special days yet.</Tr> <Link to="/special-days">{t('Add some')}</Link>
                </p>
              )}
            </div>
          </div>
        </>
      ) : null}

      <p className="dash-foot muted small">
        {emulated ? (
          'Local emulator: analytics and usage are not available.'
        ) : (
          <>
            Analytics and usage live in the free Firebase console:{' '}
            <a href={`https://console.firebase.google.com/project/${projectId}/analytics`} target="_blank" rel="noreferrer">
              Analytics
            </a>{' '}
            ·{' '}
            <a href={`https://console.firebase.google.com/project/${projectId}/usage`} target="_blank" rel="noreferrer">
              Usage and quota
            </a>
          </>
        )}
      </p>
    </>
  );
}
