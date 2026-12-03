import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import usePwaInstall from '../../hooks/usePwaInstall';

const DISMISS_KEY = 'sketchstartup_pwa_dismissed_at';
const DISMISS_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

function isDismissedRecently() {
  try {
    const raw = window.localStorage.getItem(DISMISS_KEY);
    if (!raw) return false;
    return Date.now() - Number(raw) < DISMISS_DURATION_MS;
  } catch {
    return false;
  }
}

export default function InstallPwaBanner() {
  const { canNativeInstall, isInstalled, promptInstall } = usePwaInstall();
  const [dismissed, setDismissed] = useState(() => isDismissedRecently());

  if (isInstalled || !canNativeInstall || dismissed) return null;

  const handleInstall = async () => {
    const result = await promptInstall();
    if (result.status === 'accepted') {
      setDismissed(true);
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // Ignore storage restrictions
    }
  };

  return (
    <div className="fixed bottom-4 left-4 right-4 z-40 mx-auto max-w-md sm:left-auto sm:right-6">
      <div className="glass-panel flex items-center justify-between gap-3 border-accent-violet/45 p-4 shadow-2xl">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-violet/20 text-accent-violet ring-1 ring-accent-violet/40">
            <Smartphone className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-white">Install SketchStartup App</p>
            <p className="mt-0.5 text-[11px] text-ink-secondary">
              Faster browsing, notifications &amp; 1-tap studio access.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={handleInstall}
            className="btn-primary px-3.5 py-1.5 text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            Install
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            className="rounded-lg p-1.5 text-ink-muted hover:bg-white/5 hover:text-white"
            aria-label="Dismiss install banner"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}