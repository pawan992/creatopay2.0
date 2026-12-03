import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Download,
  MoreVertical,
  Paintbrush,
  PlusSquare,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import usePwaInstall from '../../hooks/usePwaInstall';
import { useToast } from '../../context/ToastContext';

export default function Footer() {
  const year = new Date().getFullYear();
  const toast = useToast();
  const { canNativeInstall, isInstalled, isIos, promptInstall } = usePwaInstall();

  const [showManualGuide, setShowManualGuide] = useState(false);
  const [installing, setInstalling] = useState(false);

  const handleInstallClick = async () => {
    if (isInstalled) {
      toast.info('SketchStartup is already installed on this device!');
      return;
    }

    if (canNativeInstall) {
      setInstalling(true);
      const result = await promptInstall();
      setInstalling(false);

      if (result.status === 'accepted') {
        toast.success('SketchStartup app installed!');
      } else if (result.status === 'manual') {
        setShowManualGuide(true);
      }
      return;
    }

    setShowManualGuide(true);
  };

  return (
    <>
      <footer className="border-t border-white/10 bg-[#0A0814]/90 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            {/* Brand + Permanent Install App Button */}
            <div className="space-y-4 md:col-span-5">
              <Link
                to="/"
                className="inline-flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-white"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#D946EF] text-white shadow-glow">
                  <Paintbrush className="h-4 w-4" />
                </span>
                <span className="font-display">
                  Sketch<span className="text-gradient-brand">Startup</span>
                </span>
              </Link>

              <p className="max-w-sm text-xs leading-relaxed text-ink-secondary sm:text-sm">
                A creative community where artists share original sketches, paintings, and digital
                art, compete in transparent challenges, and earn verifiable certificates.
              </p>

              {/* Always-Visible Install App Widget */}
              <div className="max-w-sm rounded-2xl border border-accent-violet/35 bg-gradient-to-r from-accent-violet/15 via-surface/90 to-accent-magenta/10 p-3.5 shadow-glass">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-violet/20 text-accent-violet ring-1 ring-accent-violet/40">
                      <Smartphone className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white">Get the SketchStartup App</p>
                      <p className="text-[11px] text-ink-secondary">
                        Instant access &amp; smooth full-screen studio
                      </p>
                    </div>
                  </div>

                  {isInstalled ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Installed
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={installing}
                      onClick={handleInstallClick}
                      className="btn-primary shrink-0 px-4 py-2 text-xs"
                    >
                      <Download className="h-3.5 w-3.5" />
                      {installing ? 'Opening...' : 'Install App'}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Platform Links */}
            <div className="md:col-span-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">Platform</h3>
              <ul className="mt-4 space-y-2.5 text-xs text-ink-secondary sm:text-sm">
                <li>
                  <Link to="/explore" className="transition hover:text-accent-violet">
                    Explore Art
                  </Link>
                </li>
                <li>
                  <Link to="/challenges" className="transition hover:text-accent-violet">
                    Art Challenges
                  </Link>
                </li>
                <li>
                  <Link to="/submit" className="transition hover:text-accent-violet">
                    Submit Artwork
                  </Link>
                </li>
                <li>
                  <Link to="/studio" className="transition hover:text-accent-violet">
                    Creator Studio
                  </Link>
                </li>
              </ul>
            </div>

            {/* Trust & Policies */}
            <div className="md:col-span-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                Community &amp; Legal
              </h3>
              <ul className="mt-4 space-y-2.5 text-xs text-ink-secondary sm:text-sm">
                <li>
                  <Link to="/about" className="transition hover:text-accent-gold">
                    About SketchStartup
                  </Link>
                </li>
                <li>
                  <Link to="/guidelines" className="transition hover:text-accent-gold">
                    Community Guidelines
                  </Link>
                </li>
                <li>
                  <Link to="/privacy" className="transition hover:text-accent-gold">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="transition hover:text-accent-gold">
                    Terms of Service
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-ink-muted sm:flex-row">
            <p>&copy; {year} SketchStartup. Artists retain 100% ownership of their original work.</p>
            <p>Discover Art &bull; Take Challenges &bull; Get Recognised</p>
          </div>
        </div>
      </footer>

      {/* Fallback Install Guide Modal (for iOS Safari or when browser prompt is unavailable) */}
      {showManualGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
        >
          <div className="glass-panel w-full max-w-md border-accent-violet/40 p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-violet/20 text-accent-violet">
                  <Smartphone className="h-5 w-5" />
                </span>
                <div>
                  <h2 id="install-guide-title" className="font-display text-base font-bold text-white">
                    Install SketchStartup App
                  </h2>
                  <p className="text-[11px] text-ink-secondary">Add directly to your home screen</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowManualGuide(false)}
                className="rounded-lg p-1 text-ink-muted hover:bg-white/5 hover:text-white"
                aria-label="Close install instructions"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {isIos ? (
              <ol className="mt-5 space-y-3.5 text-xs leading-relaxed text-ink-secondary">
                <li className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent-violet/20 text-accent-violet">
                    <Share className="h-4 w-4" />
                  </span>
                  <span>
                    Tap the <strong className="text-white">Share</strong> button at the bottom of
                    Safari.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent-gold/20 text-accent-gold">
                    <PlusSquare className="h-4 w-4" />
                  </span>
                  <span>
                    Scroll down and tap <strong className="text-white">Add to Home Screen</strong>,
                    then tap <strong className="text-white">Add</strong>.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="mt-5 space-y-3.5 text-xs leading-relaxed text-ink-secondary">
                <li className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent-violet/20 text-accent-violet">
                    <MoreVertical className="h-4 w-4" />
                  </span>
                  <span>
                    Open your browser menu (<strong className="text-white">⋮</strong>) or click the{' '}
                    <strong className="text-white">Install</strong> icon in the address bar.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent-gold/20 text-accent-gold">
                    <Download className="h-4 w-4" />
                  </span>
                  <span>
                    Select <strong className="text-white">Install app</strong> or{' '}
                    <strong className="text-white">Add to Home screen</strong> to launch
                    SketchStartup like a native app.
                  </span>
                </li>
              </ol>
            )}

            <div className="mt-6 flex justify-end border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={() => setShowManualGuide(false)}
                className="btn-primary py-2 text-xs"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}