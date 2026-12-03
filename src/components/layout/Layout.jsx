import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import Navbar from './Navbar';
import Footer from './Footer';
import InstallPwaBanner from '../common/InstallPwaBanner';
import { STUDIO_EASE } from '../visuals/MotionPrimitives';

export default function Layout() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [pathname, hash]);

  return (
    <div className="relative flex min-h-screen flex-col bg-canvas text-ink-primary">
      {/* Subtle Ambient Floating Studio Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="animate-pulse-aura absolute -left-32 top-10 h-96 w-96 rounded-full bg-accent-violet/15 blur-[130px]" />
        <div className="animate-pulse-aura absolute -right-28 top-1/3 h-96 w-96 rounded-full bg-accent-magenta/10 blur-[140px]" />
      </div>

      <Navbar />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.26, ease: STUDIO_EASE }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer />
      <InstallPwaBanner />
    </div>
  );
}