import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  AtSign,
  Eye,
  EyeOff,
  Layers,
  Loader2,
  Lock,
  Mail,
  Paintbrush,
  Sparkles,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import usePageMeta from '../hooks/usePageMeta';
import GoogleAuthButton from '../components/auth/GoogleAuthButton';
import CosmicCanvas3D from '../components/visuals/CosmicCanvas3D';
import { STUDIO_EASE } from '../components/visuals/MotionPrimitives';

function getSignupErrorMessage(code) {
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try logging in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/operation-not-allowed':
      return 'Email/password sign up is not enabled in Firebase Authentication.';
    default:
      return 'Could not create your account. Please try again.';
  }
}

export default function SignupPage() {
  usePageMeta({
    title: 'Create Your Account',
    description: 'Join SketchStartup to build your artist portfolio, claim your /@username link, and join community art challenges.',
    noIndex: true,
  });

  const { user, loading: authLoading, signup } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!authLoading && user) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedName = displayName.trim();
    if (trimmedName.length < 2 || trimmedName.length > 50) {
      setError('Display name must be between 2 and 50 characters.');
      return;
    }

    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const createdUser = await signup({
        displayName: trimmedName,
        email,
        password,
      });
      toast.success('Account created! Welcome to SketchStartup.');
      navigate(`/artist/${createdUser.uid}`, { replace: true });
    } catch (err) {
      setError(getSignupErrorMessage(err?.code));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="relative flex min-h-[calc(100vh-4rem)] items-center justify-center overflow-hidden bg-studio-grid px-4 py-12 sm:px-6 lg:px-8">
      <CosmicCanvas3D variant="ambient" />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-12 h-80 w-80 rounded-full bg-accent-violet/25 blur-[130px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 bottom-12 h-80 w-80 rounded-full bg-accent-magenta/20 blur-[130px]"
      />

      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: STUDIO_EASE }}
        className="glass-panel relative z-10 grid w-full max-w-5xl overflow-hidden border-white/10 lg:grid-cols-12"
      >
        {/* Left Onboarding Visual Panel */}
        <div className="relative hidden flex-col justify-between overflow-hidden border-r border-white/10 bg-gradient-to-br from-[#191335] via-[#110D24] to-[#090714] p-10 lg:col-span-5 lg:flex">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-accent-magenta/25 blur-[80px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 -right-16 h-56 w-56 rounded-full bg-accent-violet/30 blur-[80px]"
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
                Build Your
                <span className="block text-gradient-gold">Artist Identity.</span>
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
                Join a focused creative community where human craft, WIP process proof, and fair
                recognition come first.
              </p>
            </div>
          </div>

          <div className="relative space-y-3 pt-10">
            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-md">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-violet/20 text-accent-violet">
                <AtSign className="h-4 w-4" />
              </span>
              <div className="text-xs">
                <p className="font-bold text-white">Custom /@username Portfolio</p>
                <p className="text-ink-muted">Share one clean link in your Instagram bio</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-md">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-gold/20 text-accent-gold">
                <Layers className="h-4 w-4" />
              </span>
              <div className="text-xs">
                <p className="font-bold text-white">WIP Reveal &amp; Auto Color Palette</p>
                <p className="text-ink-muted">Showcase your process &amp; download Story Cards</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Signup Form Panel */}
        <div className="p-6 sm:p-10 lg:col-span-7">
          <div className="mb-6">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-gold/35 bg-accent-gold/10 px-3 py-1 text-[11px] font-semibold text-accent-gold">
              <Sparkles className="h-3 w-3" />
              Free Forever for Artists
            </span>
            <h1 className="mt-3 font-display text-2xl font-extrabold text-white sm:text-3xl">
              Create Your Account
            </h1>
            <p className="mt-1.5 text-sm text-ink-secondary">
              Join our creative community and publish your first artwork today.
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
            label="Sign up with Google"
            disabled={submitting}
            onSuccess={({ user: googleUser }) => {
              toast.success('Welcome to SketchStartup!');
              navigate(`/artist/${googleUser.uid}`, { replace: true });
            }}
            onError={(msg) => setError(msg)}
          />

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-white/10" />
            <span className="text-xs font-medium text-ink-muted">or sign up with email</span>
            <div className="h-px flex-1 bg-white/10" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="signup-name"
                  className="mb-1.5 block text-xs font-semibold text-ink-primary"
                >
                  Artist / Display Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                  <input
                    id="signup-name"
                    type="text"
                    autoComplete="name"
                    required
                    maxLength={50}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g., Aarav Sharma"
                    className="input-field pl-10"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="signup-email"
                  className="mb-1.5 block text-xs font-semibold text-ink-primary"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                  <input
                    id="signup-email"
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
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="signup-password"
                  className="mb-1.5 block text-xs font-semibold text-ink-primary"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                  <input
                    id="signup-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 6 characters"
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

              <div>
                <label
                  htmlFor="signup-confirm-password"
                  className="mb-1.5 block text-xs font-semibold text-ink-primary"
                >
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                  <input
                    id="signup-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="input-field pl-10"
                  />
                </div>
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-primary mt-2 w-full py-3">
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating account...
                </>
              ) : (
                <>
                  Create Account
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-ink-secondary">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-accent-violet hover:text-accent-gold">
              Log in
            </Link>
          </p>
        </div>
      </motion.div>
    </section>
  );
}