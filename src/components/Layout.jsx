import { Suspense, useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useSession } from '../App';
import { emulated, logOut } from '../services/firebase';
import { ROLE_INFO, adminName, badgeCounts } from '../services/data';
import { usePanelBrand } from '../services/brand';
import { useLang } from '../i18n';
import Icon from './Icon';
import CommandPalette from './CommandPalette';

const COLLAPSE_KEY = 'yadusetu-admin.sidebar';
const readCollapsed = () => {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === '1';
  } catch {
    return false;
  }
};

// The menu, in plain words. `min` = the lowest role that sees the page (handler < master < super).
export const NAV = [
  { group: 'Overview', items: [{ to: '/', label: 'Dashboard', icon: 'dashboard', end: true }] },
  {
    group: 'Content',
    items: [
      { to: '/items', label: 'All app content', icon: 'items', hint: 'battles soldiers people articles places festivals gaushala seva events news' },
      { to: '/categories', label: 'Sections & categories', icon: 'layers' },
      { to: '/media', label: 'Photos', icon: 'image', hint: 'media library images' },
      { to: '/gaushala', label: 'Gaushala checks', icon: 'cow', hint: 'verification' },
      { to: '/population', label: 'Population figures', icon: 'chart' },
      { to: '/villages', label: 'Yadav villages', icon: 'home', hint: 'gaon village tehsil district yadav percentage csv import' },
    ],
  },
  {
    group: 'To do',
    items: [
      { to: '/review', label: 'Waiting for approval', icon: 'check', badge: 'review', hint: 'review queue approve' },
      { to: '/reports', label: 'Reports from users', icon: 'flag', badge: 'reports' },
      { to: '/queue', label: 'Found on the internet', icon: 'inbox', badge: 'queue', hint: 'discovery queue' },
      { to: '/profile-requests', label: 'Profile requests', icon: 'users', badge: 'profiles', hint: 'add your profile influencer creator instagram youtube ias ips officer followers' },
    ],
  },
  {
    group: 'What the app shows',
    items: [
      { to: '/quiz', label: 'Daily quiz', icon: 'sparkle', badge: 'quiz', hint: 'quiz sawal question champion winner instagram streak' },
      { to: '/posts', label: 'Posts & Live', icon: 'send', min: 'master', hint: 'post photo video youtube live stream updates' },
      { to: '/home-screen', label: 'Home screen', icon: 'home', min: 'master', hint: 'banner poster hero poll thought' },
      { to: '/special-days', label: 'Special days', icon: 'calendar', min: 'master', hint: 'shaurya diwas festival' },
      { to: '/rashifal', label: 'Rashifal', icon: 'sparkle', min: 'master', hint: 'panchang rashi horoscope rashifal jyotish' },
      { to: '/local-news', label: 'Local news', icon: 'flag', min: 'master', hint: 'district zila khabar local news push blocked words' },
      { to: '/push', label: 'Send notification', icon: 'bell', min: 'master', hint: 'push broadcast' },
      { to: '/texts', label: 'App texts', icon: 'type', min: 'master', hint: 'words labels translate' },
      { to: '/legal', label: 'Privacy & terms', icon: 'shield', min: 'master' },
    ],
  },
  {
    group: 'People',
    items: [
      { to: '/members', label: 'Parishad members', icon: 'users', badge: 'parishad', hint: 'vishwa yadav parishad card photo change membership posts approve office bearer' },
      { to: '/users', label: 'App users', icon: 'users', min: 'master', hint: 'block add remove' },
      { to: '/admins', label: 'Admins & roles', icon: 'key', min: 'super' },
    ],
  },
  {
    group: 'Settings',
    items: [
      { to: '/config', label: 'App settings', icon: 'sliders', min: 'super', hint: 'maintenance sections order update links' },
      { to: '/branding', label: 'Branding', icon: 'palette', min: 'super', hint: 'logo name colours' },
      { to: '/ads', label: 'Ads', icon: 'megaphone', min: 'super' },
      { to: '/audit', label: 'Activity log', icon: 'list', min: 'master', hint: 'audit' },
      { to: '/settings', label: 'Panel language', icon: 'settings', hint: 'hindi english settings' },
    ],
  },
];
const RANK = { handler: 1, master: 2, super: 3 };
export const mayOpen = (item, role) => !item.min || (RANK[role] ?? 0) >= RANK[item.min];


const initials = name =>
  String(name ?? '?')
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0].toUpperCase())
    .join('');

export default function Layout() {
  const { user, admin } = useSession();
  const { t } = useLang();
  // Phones and small tablets: the menu is a drawer opened from the top bar.
  const [menuOpen, setMenuOpen] = useState(false);
  const [find, setFind] = useState('');
  const [palette, setPalette] = useState(false);
  // Desktop: the sidebar can shrink to icons only (remembered in this browser).
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const toggleCollapsed = () =>
    setCollapsed(c => {
      try {
        localStorage.setItem(COLLAPSE_KEY, c ? '0' : '1');
      } catch {
        // not remembered
      }
      return !c;
    });
  useEffect(() => {
    const onKey = e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette(p => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const { pathname } = useLocation();
  useEffect(() => setMenuOpen(false), [pathname]);
  const brand = usePanelBrand();
  // Counts on "Waiting for approval", "Reports" and "Found on the internet", refreshed on each page change.
  const [badges, setBadges] = useState({});
  useEffect(() => {
    badgeCounts()
      .then(setBadges)
      .catch(() => {});
  }, [pathname]);
  const allowed = useMemo(() => NAV.map(s => ({ ...s, items: s.items.filter(i => mayOpen(i, admin.role)) })).filter(s => s.items.length), [admin.role]);
  const needle = find.trim().toLowerCase();
  const sections = needle ? allowed.map(s => ({ ...s, items: s.items.filter(i => `${t(i.label)} ${i.label} ${i.hint ?? ''}`.toLowerCase().includes(needle)) })).filter(s => s.items.length) : allowed;
  // The page title in the top bar: the longest menu path that matches.
  const current = allowed
    .flatMap(s => s.items.map(i => ({ ...i, group: s.group })))
    .filter(i => (i.to === '/' ? pathname === '/' : pathname === i.to || pathname.startsWith(`${i.to}/`)))
    .sort((a, b) => b.to.length - a.to.length)[0];
  const name = adminName(user, admin);
  // A page above this admin's role (opened from a link): explain instead of showing a page that cannot save.
  const blocked = NAV.flatMap(s => s.items).find(i => i.to !== '/' && (pathname === i.to || pathname.startsWith(`${i.to}/`)) && !mayOpen(i, admin.role));

  return (
    <div className={`shell ${menuOpen ? 'menu-open' : ''} ${collapsed ? 'collapsed' : ''}`}>
      <aside className="sidebar" id="admin-menu">
        <div className="brand">
          <img src={brand.logo} alt="" className="brand-logo" />
          <div className="brand-text">
            <b>{brand.name}</b>
            <span>Admin console</span>
          </div>
        </div>
        <label className="nav-find">
          <Icon name="search" size={15} />
          <input placeholder={t('Find a page')} value={find} onChange={e => setFind(e.target.value)} />
        </label>
        <div className="nav-scroll">
          {sections.map(section => (
            <nav key={section.group}>
              <p className="nav-group">{t(section.group)}</p>
              {section.items.map(item => (
                <NavLink key={item.to} to={item.to} end={item.end} className="nav-link" title={collapsed ? t(item.label) : undefined} onClick={() => setFind('')}>
                  <Icon name={item.icon} size={17} />
                  <span>{t(item.label)}</span>
                  {item.badge && badges[item.badge] ? <em className="nav-badge">{badges[item.badge]}</em> : null}
                </NavLink>
              ))}
            </nav>
          ))}
          {sections.length === 0 ? <p className="nav-empty">{t('No page matches')}</p> : null}
        </div>
        <div className="sidebar-foot">
          <span className="made-line">
            Made in India with <span className="heart">♥</span>
          </span>
          <button className="collapse-btn" title={collapsed ? 'Expand menu' : 'Collapse menu'} aria-label={collapsed ? 'Expand menu' : 'Collapse menu'} onClick={toggleCollapsed}>
            <Icon name="arrow" size={16} />
          </button>
        </div>
      </aside>
      <div className="main">
        <header className="topbar">
          <button className="icon-btn menu-btn" aria-label="Menu" aria-expanded={menuOpen} aria-controls="admin-menu" onClick={() => setMenuOpen(o => !o)}>
            <Icon name="menu" size={20} />
          </button>
          <div className="crumbs">
            {current ? (
              <>
                <span className="crumb-group">{t(current.group)}</span>
                <Icon name="arrow" size={13} className="crumb-sep" />
                <b>{t(current.label)}</b>
              </>
            ) : (
              <b>{brand.name} Admin</b>
            )}
          </div>
          <button className="search-btn" onClick={() => setPalette(true)}>
            <Icon name="search" size={16} />
            <span>{t('Search or jump to…')}</span>
            <kbd>Ctrl K</kbd>
          </button>
          <div className="topbar-right">
            {emulated ? <span className="env-badge">{t('Local emulator · test data')}</span> : <span className="env-badge live">Live</span>}
            <div className="who">
              <span className="avatar">{initials(name)}</span>
              <span className="who-text">
                <b>{name}</b>
                <span className={`role role-${admin.role}`}>{ROLE_INFO[admin.role]?.label ?? admin.role}</span>
              </span>
            </div>
            <button className="icon-btn" title={t('Sign out')} aria-label={t('Sign out')} onClick={logOut}>
              <Icon name="logout" size={18} />
            </button>
          </div>
        </header>
        <main className="page">
          <Suspense fallback={<div className="loading-bar" />}>
            {blocked ? (
              <div className="no-access">
                <span className="no-access-icon">
                  <Icon name="key" size={26} />
                </span>
                <h1>{t('This page is not for your role')}</h1>
                <p className="muted">
                  {t(blocked.label)}: {t('ask a')} {ROLE_INFO[blocked.min].label} {t('or the Super admin to do this.')}
                </p>
              </div>
            ) : (
              <Outlet />
            )}
          </Suspense>
        </main>
      </div>
      {menuOpen ? <div className="scrim" onClick={() => setMenuOpen(false)} /> : null}
      <CommandPalette nav={allowed} open={palette} onClose={() => setPalette(false)} />
    </div>
  );
}
