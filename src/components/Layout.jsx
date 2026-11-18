import { Suspense, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useSession } from '../App';
import { emulated, logOut } from '../services/firebase';
import { can } from '../services/data';
import logo from '../assets/logo.png';
import { useLang } from '../i18n';

const NAV = [
  { group: 'Overview', items: [{ to: '/', label: 'Dashboard', end: true }] },
  { group: 'Content', items: [{ to: '/content', label: 'All content' }, { to: '/content/new', label: 'New item' }, { to: '/population', label: 'Population figures' }, { to: '/gaushala', label: 'Gaushala verification' }] },
  { group: 'Workflow', items: [{ to: '/review', label: 'Review queue' }, { to: '/queue', label: 'Discovery queue' }, { to: '/reports', label: 'Reports' }] },
  { group: 'Library', items: [{ to: '/media', label: 'Media' }] },
  { group: 'App', items: [{ to: '/home-screen', label: 'Home screen' }, { to: '/push', label: 'Push notifications' }, { to: '/users', label: 'App users' }, { to: '/config', label: 'App config', role: 'super' }] },
  { group: 'Admin', items: [{ to: '/admins', label: 'Roles', role: 'super' }, { to: '/audit', label: 'Audit log' }, { to: '/settings', label: 'Settings' }] },
];

export default function Layout() {
  const { user, admin } = useSession();
  const { t } = useLang();
  // Phones and small tablets: the menu is a drawer opened from the top bar.
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setMenuOpen(false), [pathname]);
  return (
    <div className={`shell ${menuOpen ? 'menu-open' : ''}`}>
      <aside className="sidebar" id="admin-menu">
        <div className="brand">
          <img src={logo} alt="" className="brand-logo" />
          YaduSetu <span>Admin</span>
        </div>
        {NAV.map(section => (
          <nav key={section.group}>
            <p className="nav-group">{t(section.group)}</p>
            {section.items
              .filter(item => !item.role || can.super(admin.role))
              .map(item => (
                <NavLink key={item.to} to={item.to} end={item.end} className="nav-link">
                  {t(item.label)}
                </NavLink>
              ))}
          </nav>
        ))}
      </aside>
      <div className="main">
        <header className="topbar">
          <button className="btn ghost menu-btn" aria-expanded={menuOpen} aria-controls="admin-menu" onClick={() => setMenuOpen(o => !o)}>
            ☰ Menu
          </button>
          {emulated ? <span className="pill pill-review">{t('Local emulator · test data')}</span> : null}
          <span className="muted">
            {user.displayName ?? user.email} · <b>{admin.role}</b>
          </span>
          <button className="btn ghost" onClick={logOut}>
            {t('Sign out')}
          </button>
        </header>
        <main className="page">
          <Suspense fallback={<p className="muted">Loading…</p>}>
            <Outlet />
          </Suspense>
        </main>
      </div>
      {menuOpen ? <div className="scrim" onClick={() => setMenuOpen(false)} /> : null}
    </div>
  );
}
