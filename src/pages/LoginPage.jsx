import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Paintbrush,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import usePageMeta from '../hooks/usePageMeta';
import GoogleAuthButton from '../components/auth/GoogleAuthButton';
import CosmicCanvas3D from '../components/visuals/CosmicCanvas3D';
import { STUDIO_EASE } from '../components/visuals/MotionPrimitives';

function getAuthErrorMessage(code) {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Invalid email or password. Please check your details and try again.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This account has been disabled by an administrator.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait a few minutes and try again.';
    default:
      return 'Unable to log in right now. Please try again.';
  }
}

export default function LoginPage() {
  usePageMeta({
    title: 'Login',
    description: 'Log in to SketchStartup to vote on artworks, join challenges, and manage your artist portfolio.',
    noIndex: true,
  });

  const { user, loading: authLoading, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTo = location.state?.from?.pathname
    ? `${location.state.from.pathname}${location.state.from.search || ''}`
    : '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!authLoading && user) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login(email, password);
      toast.success('Welcome back to SketchStartup!');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(getAuthErrorMessage(err?.code));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="relative flex min-h-[calc(100vh-4rem)] items-center justify-center overflow-hidden bg-studio-grid px-4 py-12 sm:px-6 lg:px-8">
      <CosmicCanvas3D variant="ambient" />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-12 h-80 w-80 rounded-full bg-accent-violet/25 blur-[130px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-12 h-80 w-80 rounded-full bg-accent-magenta/20 blur-[130px]"
      />

      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: STUDIO_EASE }}
        className="glass-panel relative z-10 grid w-full max-w-5xl overflow-hidden border-white/10 lg:grid-cols-12"
      >
        {/* Left Artistic Showcase Panel */}
        <div className="relative hidden flex-col justify-between overflow-hidden border-r border-white/10 bg-gradient-to-br from-[#191335] via-[#110D24] to-[#090714] p-10 lg:col-span-5 lg:flex">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-accent-violet/30 blur-[80px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 -left-16 h-56 w-56 rounded-full bg-accent-gold/15 blur-[80px]"
          />

          <div className="relative space-y-6">
            <div className="inline-flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#D946EF] text-white shadow-glow">
                <Paintbrush className="h-5 w-5" />
              </span>
              <span className="font-display text-xl font-extrabold text-white">
                Sketch<span className="text-gradient-brand">Startup</span>
              </span>
            </div>

            <div>
              <h2 className="font-display text-3xl font-extrabold leading-tight text-white">
                Step Back Into
                <span className="block text-gradient-brand">Your Creative Studio.</span>
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
                Vote on original art, climb challenge leaderboards, track your analytics, and grow
                your artist portfolio.
              </p>
            </div>
          </div>

          <div className="relative space-y-3 pt-10">
            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-md">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-violet/20 text-accent-violet">
                <Trophy className="h-4 w-4" />
              </span>
              <div className="text-xs">
                <p className="font-bold text-white">Transparent Art Challenges</p>
                <p className="text-ink-muted">1 verified vote per user &amp; live rankings</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-md">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-gold/20 text-accent-gold">
                <Award className="h-4 w-4" />
              </span>
              <div className="text-xs">
                <p className="font-bold text-white">QR-Verifiable Certificates</p>
                <p className="text-ink-muted">Download HD awards for LinkedIn &amp; Stories</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Login Form Panel */}
        <div className="p-6 sm:p-10 lg:col-span-7">
          <div className="mb-7">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-violet/35 bg-accent-violet/10 px-3 py-1 text-[11px] font-semibold text-purple-200">
              <Sparkles className="h-3 w-3 text-accent-gold" />
              Welcome Back, Artist
            </span>
            <h1 className="mt-3 font-display text-2xl font-extrabold text-white sm:text-3xl">
              Login to SketchStartup
            </h1>
            <p className="mt-1.5 text-sm text-ink-secondary">
              Sign in with Google or your email credentials below.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs leading-relaxed text-rose-200"
            >
              {error}
            </div>
          )}

          <GoogleAuthButton
            label="Continue with Google"
            disabled={submitting}
            onSuccess={({ user: googleUser, isNewUser }) => {
              toast.success(
                isNewUser
                  ? 'Account created with Google! Welcome!'
                  : 'Welcome back to SketchStartup!'
              );
              navigate(isNewUser ? `/artist/${googleUser.uid}` : redirectTo, { replace: true });
            }}
            onError={(msg) => setError(msg)}
          />

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-white/10" />
            <span className="text-xs font-medium text-ink-muted">or log in with email</span>
            <div className="h-px flex-1 bg-white/10" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-xs font-semibold text-ink-primary"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="artist@example.com"
                  className="input-field pl-10"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="login-password" className="text-xs font-semibold text-ink-primary">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-accent-violet transition hover:text-accent-gold"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="input-field pl-10 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-white"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-primary mt-2 w-full py-3">
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Logging in...
                </>
              ) : (
                <>
                  Login
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-ink-secondary">
            New to SketchStartup?{' '}
            <Link to="/signup" className="font-semibold text-accent-violet hover:text-accent-gold">
              Create your artist account
            </Link>
          </p>
        </div>
      </motion.div>
    </section>
  );
}