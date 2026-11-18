import { Tr } from '../i18n';
import { Link } from 'react-router-dom';
import { counts } from '../services/data';
import { emulated } from '../services/firebase';
import { Loadable, useLoad } from '../components/ui';

const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;

export default function DashboardPage() {
  const state = useLoad(counts);
  return (
    <>
      <h1>
        <Tr>Dashboard</Tr>
      </h1>
      <p className="muted">
        <Tr>Work waiting for the team.</Tr>
      </p>
      <Loadable state={state} empty="Nothing yet.">
        {c => (
          <div className="tiles">
            <Link to="/review" className="tile">
              <b>{c.review}</b>
              <span>
                <Tr>Items in review</Tr>
              </span>
            </Link>
            <Link to="/reports" className={`tile ${c.removals ? 'alert' : ''}`}>
              <b>{c.reports}</b>
              <span>
                <Tr>Open reports</Tr>{c.removals ? ` · ${c.removals} removal requests` : ''}</span>
            </Link>
            <Link to="/queue" className="tile">
              <b>{c.queue}</b>
              <span>
                <Tr>Discovered, not yet handled</Tr>
              </span>
            </Link>
            <Link to="/gaushala" className={`tile ${c.gaushalaDue ? 'alert' : ''}`}>
              <b>{c.gaushalaDue ?? '—'}</b>
              <span>
                <Tr>Gaushalas due for re-verification</Tr>
              </span>
            </Link>
            <Link to="/push" className="tile">
              <b>{c.broadcastUsed ? '0' : '1'}</b>
              <span>
                <Tr>Broadcast left today</Tr>
              </span>
            </Link>
          </div>
        )}
      </Loadable>
      <div className="card note">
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
            .
          </>
        )}{' '}
        Publishing a module writes one <code>updates/&lt;module&gt;</code> document that the app reads on top of its bundled data.
      </div>
    </>
  );
}
