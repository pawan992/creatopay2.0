import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  Bell,
  Bookmark,
  LogOut,
  Menu,
  Paintbrush,
  Search,
  Shield,
  Upload,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getAvatarUrl } from '../../utils/cloudinaryOptimize';
import NotificationBell from '../notifications/NotificationBell';

const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/challenges', label: 'Challenges' },
  { to: '/explore', label: 'Explore Art' },
  { to: '/#featured-artists', label: 'Featured Artists', isHash: true },
  { to: '/submit', label: 'Submit Artwork' },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, userProfile, isAdmin, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const myPortfolioPath = user
    ? userProfile?.username
      ? `/@${userProfile.username}`
      : `/artist/${user.uid}`
    : '/login';

  const avatarSrc = getAvatarUrl(userProfile?.photoURL || user?.photoURL || '', 80);

  const handleLogout = async () => {
    try {
      await logout();
      toast.info('You have been logged out.');
      setMobileOpen(false);
      navigate('/');
    } catch {
      toast.error('Failed to log out. Please try again.');
    }
  };

  const linkClass = ({ isActive }) =>
    `relative px-3 py-1.5 text-sm font-medium transition-colors duration-200 ${
      isActive ? 'text-white' : 'text-ink-secondary hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#080711]/75 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Glowing Brand Logo */}
        <Link
          to="/"
          className="group flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-white"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#D946EF] text-white shadow-glow transition-transform duration-300 group-hover:rotate-6 group-hover:scale-105">
            <Paintbrush className="h-4 w-4" />
          </span>
          <span className="font-display">
            Sketch<span className="text-gradient-brand">Startup</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 lg:flex">
          {navLinks.map((item) =>
            item.isHash ? (
              <a
                key={item.label}
                href={item.to}
                className="px-3 py-1.5 text-sm font-medium text-ink-secondary transition-colors hover:text-white"
              >
                {item.label}
              </a>
            ) : (
              <NavLink key={item.to} to={item.to} end={item.to === '/'} className={linkClass}>
                {({ isActive }) => (
                  <>
                    <span>{item.label}</span>
                    {isActive && (
                      <motion.span
                        layoutId="nav-active-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-x-2 -bottom-[17px] h-[2px] rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] shadow-glow"
                      />
                    )}
                  </>
                )}
              </NavLink>
            )
          )}
        </nav>

        {/* Desktop Right Actions */}
        <div className="hidden items-center gap-2 lg:flex">
          <Link
            to="/explore"
            className="rounded-full p-2 text-ink-secondary transition hover:bg-white/5 hover:text-white"
            aria-label="Search artworks"
            title="Search artworks"
          >
            <Search className="h-4 w-4" />
          </Link>

          {user ? (
            <>
              <NavLink
                to="/studio"
                className={({ isActive }) =>
                  `rounded-full p-2 transition ${
                    isActive
                      ? 'bg-accent-violet/20 text-accent-violet'
                      : 'text-ink-secondary hover:bg-white/5 hover:text-accent-violet'
                  }`
                }
                aria-label="Creator Studio Analytics"
                title="Creator Studio"
              >
                <BarChart3 className="h-4 w-4" />
              </NavLink>

              <NotificationBell />

              <NavLink
                to="/saved"
                className={({ isActive }) =>
                  `rounded-full p-2 transition ${
                    isActive
                      ? 'bg-accent-gold/20 text-accent-gold'
                      : 'text-ink-secondary hover:bg-white/5 hover:text-accent-gold'
                  }`
                }
                aria-label="Saved artworks"
                title="Saved Artworks"
              >
                <Bookmark className="h-4 w-4" />
              </NavLink>

              {isAdmin && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 rounded-full border border-accent-gold/45 bg-accent-gold/10 px-3 py-1.5 text-xs font-semibold text-accent-gold transition hover:bg-accent-gold/20"
                >
                  <Shield className="h-3.5 w-3.5" />
                  Admin
                </Link>
              )}

              <Link
                to={myPortfolioPath}
                className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 py-1 pl-1.5 pr-3.5 text-xs font-semibold text-white transition hover:border-accent-violet/60 hover:bg-white/10"
              >
                {avatarSrc ? (
                  <img
                    src={avatarSrc}
                    alt={userProfile?.displayName || 'Artist'}
                    className="h-6 w-6 rounded-full object-cover ring-1 ring-accent-violet/60"
                  />
                ) : (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent-violet/20 text-accent-violet">
                    <User className="h-3.5 w-3.5" />
                  </span>
                )}
                <span className="max-w-[96px] truncate">
                  {userProfile?.displayName || user.displayName || 'Portfolio'}
                </span>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="rounded-full p-2 text-ink-muted transition hover:bg-rose-500/10 hover:text-rose-400"
                aria-label="Log out"
                title="Log out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-primary px-5 py-2 text-xs">
                Login
              </Link>
              <Link to="/signup" className="btn-secondary px-4 py-2 text-xs">
                Sign Up
              </Link>
            </>
          )}
        </div>

        {/* Mobile Right Controls */}
        <div className="flex items-center gap-1.5 lg:hidden">
          <Link
            to="/explore"
            className="rounded-full p-2 text-ink-secondary hover:bg-white/5 hover:text-white"
            aria-label="Explore artworks"
          >
            <Search className="h-4 w-4" />
          </Link>
          {user && <NotificationBell />}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="rounded-xl border border-white/10 bg-white/5 p-2 text-ink-primary transition hover:border-accent-violet/60"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Animated Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-white/10 bg-[#0E0C1A]/95 backdrop-blur-2xl lg:hidden"
          >
            <div className="flex flex-col gap-1.5 px-4 pb-5 pt-3">
              {navLinks.map((item) =>
                item.isHash ? (
                  <a
                    key={item.label}
                    href={item.to}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl px-3.5 py-2.5 text-sm font-medium text-ink-secondary hover:bg-white/5 hover:text-white"
                  >
                    {item.label}
                  </a>
                ) : (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                        isActive
                          ? 'bg-accent-violet/20 text-white ring-1 ring-accent-violet/40'
                          : 'text-ink-secondary hover:bg-white/5 hover:text-white'
                      }`
                    }
                  >
                    {item.to === '/submit' && <Upload className="h-4 w-4 text-accent-gold" />}
                    {item.label}
                  </NavLink>
                )
              )}

              <div className="my-2 border-t border-white/10" />

              {user ? (
                <>
                  <Link
                    to="/studio"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-ink-primary hover:bg-white/5"
                  >
                    <BarChart3 className="h-4 w-4 text-accent-violet" />
                    Creator Studio
                  </Link>
                  <Link
                    to="/notifications"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-ink-primary hover:bg-white/5"
                  >
                    <Bell className="h-4 w-4 text-accent-violet" />
                    Notifications
                  </Link>
                  <Link
                    to="/saved"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-ink-primary hover:bg-white/5"
                  >
                    <Bookmark className="h-4 w-4 text-accent-gold" />
                    Saved Artworks
                  </Link>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-accent-gold hover:bg-accent-gold/10"
                    >
                      <Shield className="h-4 w-4" />
                      Admin Dashboard
                    </Link>
                  )}
                  <Link
                    to={myPortfolioPath}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-ink-primary hover:bg-white/5"
                  >
                    <User className="h-4 w-4 text-accent-violet" />
                    My Artist Portfolio
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-rose-400 hover:bg-rose-500/10"
                  >
                    <LogOut className="h-4 w-4" />
                    Log Out
                  </button>
                </>
              ) : (
                <div className="flex gap-3 pt-1">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="btn-primary flex-1"
                  >
                    Login
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => setMobileOpen(false)}
                    className="btn-secondary flex-1"
                  >
                    Sign Up
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}