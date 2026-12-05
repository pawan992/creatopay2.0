import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes, useParams } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Layout from './components/layout/Layout';
import ProtectedRoute from './components/routes/ProtectedRoute';
import AdminRoute from './components/routes/AdminRoute';
import LoadingSpinner from './components/common/LoadingSpinner';
import HomePage from './pages/HomePage';

// Route-based lazy chunks for fast initial mobile & 4G load
const ExploreArtPage = lazy(() => import('./pages/ExploreArtPage'));
const VirtualGallery3DPage = lazy(() => import('./pages/VirtualGallery3DPage'));
const ArtworkDetailsPage = lazy(() => import('./pages/ArtworkDetailsPage'));
const ChallengesPage = lazy(() => import('./pages/ChallengesPage'));
const ChallengeDetailsPage = lazy(() => import('./pages/ChallengeDetailsPage'));
const ArtistProfilePage = lazy(() => import('./pages/ArtistProfilePage'));
const SubmitArtworkPage = lazy(() => import('./pages/SubmitArtworkPage'));
const SavedArtworksPage = lazy(() => import('./pages/SavedArtworksPage'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'));
const CreatorStudioPage = lazy(() => import('./pages/CreatorStudioPage'));
const VerifyCertificatePage = lazy(() => import('./pages/VerifyCertificatePage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const PolicyPage = lazy(() => import('./pages/PolicyPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const SignupPage = lazy(() => import('./pages/SignupPage'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
const ArtArenaPage = lazy(() => import('./pages/ArtArenaPage'));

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
          <Suspense fallback={<LoadingSpinner fullScreen label="Loading SketchStartup..." />}>
            <Routes>
              <Route element={<Layout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/explore" element={<ExploreArtPage />} />
                <Route path="/gallery-3d" element={<VirtualGallery3DPage />} />
                <Route path="/arena" element={<ArtArenaPage />} />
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
          </Suspense>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}