import { BrowserRouter, Route, Routes, useParams } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Layout from './components/layout/Layout';
import ProtectedRoute from './components/routes/ProtectedRoute';
import AdminRoute from './components/routes/AdminRoute';
import HomePage from './pages/HomePage';
import ExploreArtPage from './pages/ExploreArtPage';
import ArtworkDetailsPage from './pages/ArtworkDetailsPage';
import ChallengesPage from './pages/ChallengesPage';
import ChallengeDetailsPage from './pages/ChallengeDetailsPage';
import ArtistProfilePage from './pages/ArtistProfilePage';
import SubmitArtworkPage from './pages/SubmitArtworkPage';
import SavedArtworksPage from './pages/SavedArtworksPage';
import NotificationsPage from './pages/NotificationsPage';
import CreatorStudioPage from './pages/CreatorStudioPage';
import VerifyCertificatePage from './pages/VerifyCertificatePage';
import AboutPage from './pages/AboutPage';
import PolicyPage from './pages/PolicyPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import NotFoundPage from './pages/NotFoundPage';

function PublicHandleRoute() {
  const { handle } = useParams();
  if (handle && handle.startsWith('@') && handle.length > 1) {
    return <ArtistProfilePage handleParam={handle.slice(1)} />;
  }
  return <NotFoundPage />;
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/explore" element={<ExploreArtPage />} />
              <Route path="/artwork/:artworkId" element={<ArtworkDetailsPage />} />
              <Route path="/challenges" element={<ChallengesPage />} />
              <Route path="/challenges/:challengeId" element={<ChallengeDetailsPage />} />
              <Route path="/artist/:artistId" element={<ArtistProfilePage />} />
              <Route path="/verify/:certId" element={<VerifyCertificatePage />} />

              {/* Brand & Policy Pages */}
              <Route path="/about" element={<AboutPage />} />
              <Route path="/guidelines" element={<PolicyPage policyKey="guidelines" />} />
              <Route path="/privacy" element={<PolicyPage policyKey="privacy" />} />
              <Route path="/terms" element={<PolicyPage policyKey="terms" />} />

              {/* Auth Routes */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />

              {/* Protected User & Artist Routes */}
              <Route
                path="/submit"
                element={
                  <ProtectedRoute>
                    <SubmitArtworkPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/studio"
                element={
                  <ProtectedRoute>
                    <CreatorStudioPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/saved"
                element={
                  <ProtectedRoute>
                    <SavedArtworksPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/notifications"
                element={
                  <ProtectedRoute>
                    <NotificationsPage />
                  </ProtectedRoute>
                }
              />

              {/* Protected Admin Route */}
              <Route
                path="/admin"
                element={
                  <AdminRoute>
                    <AdminDashboardPage />
                  </AdminRoute>
                }
              />

              {/* Custom /@username Portfolio Route */}
              <Route path="/:handle" element={<PublicHandleRoute />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}