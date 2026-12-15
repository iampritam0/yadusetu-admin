import { createContext, lazy, useCallback, useContext, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, configured, logOut } from './services/firebase';
import { adminName, getAdmin, setActorName } from './services/data';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import SetupPage from './pages/SetupPage';
import VerifyPage from './pages/VerifyPage';
import { useSessionTimeout } from './services/sessionTimeout';
import { DeleteAccountPage, LegalPublicPage } from './pages/PublicPages';

// Pages load on first visit, so the login screen and dashboard open quickly.
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const ContentListPage = lazy(() => import('./pages/ContentListPage'));
const ContentEditorPage = lazy(() => import('./pages/ContentEditorPage'));
const AppItemsPage = lazy(() => import('./pages/AppItemsPage'));
const ItemEditorPage = lazy(() => import('./pages/ItemEditorPage'));
const CategoriesPage = lazy(() => import('./pages/CategoriesPage'));
const QueuePage = lazy(() => import('./pages/QueuePage'));
const ProfileRequestsPage = lazy(() => import('./pages/ProfileRequestsPage'));
const ReportsPage = lazy(() => import('./pages/ReportsPage'));
const AppConfigPage = lazy(() => import('./pages/AppConfigPage'));
const BrandingPage = lazy(() => import('./pages/BrandingPage'));
const TextsPage = lazy(() => import('./pages/TextsPage'));
const LegalPage = lazy(() => import('./pages/LegalPage'));
const AdsPage = lazy(() => import('./pages/AdsPage'));
const AdminsPage = lazy(() => import('./pages/AdminsPage'));
const AuditPage = lazy(() => import('./pages/AuditPage'));
const HomeScreenPage = lazy(() => import('./pages/HomeScreenPage'));
const SpecialDaysPage = lazy(() => import('./pages/SpecialDaysPage'));
const RashifalPage = lazy(() => import('./pages/RashifalPage'));
const LocalNewsPage = lazy(() => import('./pages/LocalNewsPage'));
const PushPage = lazy(() => import('./pages/PushPage'));
const PostsPage = lazy(() => import('./pages/PostsPage'));
const ReviewPage = lazy(() => import('./pages/ReviewPage'));
const MediaPage = lazy(() => import('./pages/MediaPage'));
const UsersPage = lazy(() => import('./pages/UsersPage'));
const MembersPage = lazy(() => import('./pages/MembersPage'));
const PopulationPage = lazy(() => import('./pages/PopulationPage'));
const QuizPage = lazy(() => import('./pages/QuizPage'));
const VillagesPage = lazy(() => import('./pages/VillagesPage'));
const GaushalaPage = lazy(() => import('./pages/GaushalaPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));

const PUBLIC = /^\/(privacy|terms|delete-account)\/?$/;
const Session = createContext(null);
export const useSession = () => useContext(Session);

export default function App() {
  const { pathname } = useLocation();
  const [session, setSession] = useState({ loading: configured, user: null, admin: null, error: null });

  useEffect(() => {
    if (!configured) return undefined;
    return onAuthStateChanged(auth, async user => {
      // Public pages sign ordinary app users in (account deletion): never treat them as admins.
      if (PUBLIC.test(window.location.pathname.slice(import.meta.env.BASE_URL.length - 1))) return;
      if (!user) {
        setSession(s => ({ loading: false, user: null, admin: null, error: s.error }));
        return;
      }
      const admin = await getAdmin(user.uid).catch(() => null);
      if (!admin) {
        await logOut();
        setSession({ loading: false, user: null, admin: null, error: `This account is not an admin. Ask a Super Admin to add UID ${user.uid}.` });
        return;
      }
      setActorName(adminName(user, admin));
      setSession({ loading: false, user, admin, error: null });
    });
  }, []);

  // Audit H7: sign out after 30 idle minutes or 12 hours. onAuthStateChanged then clears the session.
  const expire = useCallback(reason => {
    logOut().finally(() => setSession({ loading: false, user: null, admin: null, error: reason }));
  }, []);
  useSessionTimeout(session.user, expire);

  // The QR code on a member's ID card opens /verify/<member no.>: public, no sign-in.
  const verify = pathname.match(/^\/verify\/([^/]+)\/?$/);
  if (verify) return <VerifyPage memberId={verify[1]} />;
  // Privacy policy, terms and account deletion: public pages Google Play links to.
  if (/^\/privacy\/?$/.test(pathname)) return <LegalPublicPage kind="privacy" />;
  if (/^\/terms\/?$/.test(pathname)) return <LegalPublicPage kind="terms" />;
  if (/^\/delete-account\/?$/.test(pathname)) return <DeleteAccountPage />;
  if (!configured) return <SetupPage />;
  if (session.loading) return <div className="center muted">Loading…</div>;
  if (!session.user) return <LoginPage error={session.error} />;

  return (
    <Session.Provider value={session}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<DashboardPage />} />
          <Route path="content" element={<ContentListPage />} />
          <Route path="content/new" element={<ContentEditorPage />} />
          <Route path="content/:id" element={<ContentEditorPage />} />
          <Route path="items" element={<AppItemsPage />} />
          <Route path="items/:module/:id" element={<ItemEditorPage />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="review" element={<ReviewPage />} />
          <Route path="media" element={<MediaPage />} />
          <Route path="users" element={<UsersPage />} />
          <Route path="members" element={<MembersPage />} />
          <Route path="population" element={<PopulationPage />} />
          <Route path="villages" element={<VillagesPage />} />
          <Route path="quiz" element={<QuizPage />} />
          <Route path="gaushala" element={<GaushalaPage />} />
          <Route path="queue" element={<QueuePage />} />
          <Route path="profile-requests" element={<ProfileRequestsPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="home-screen" element={<HomeScreenPage />} />
          <Route path="special-days" element={<SpecialDaysPage />} />
          <Route path="rashifal" element={<RashifalPage />} />
          <Route path="local-news" element={<LocalNewsPage />} />
          <Route path="push" element={<PushPage />} />
          <Route path="posts" element={<PostsPage />} />
          <Route path="config" element={<AppConfigPage />} />
          <Route path="branding" element={<BrandingPage />} />
          <Route path="texts" element={<TextsPage />} />
          <Route path="legal" element={<LegalPage />} />
          <Route path="ads" element={<AdsPage />} />
          <Route path="admins" element={<AdminsPage />} />
          <Route path="audit" element={<AuditPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Session.Provider>
  );
}
