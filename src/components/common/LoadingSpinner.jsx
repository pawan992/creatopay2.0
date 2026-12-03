import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading...', fullScreen = false }) {
  const wrapperClasses = fullScreen
    ? 'flex min-h-[60vh] flex-col items-center justify-center gap-3'
    : 'flex flex-col items-center justify-center gap-3 py-12';

  return (
    <div className={wrapperClasses} role="status" aria-live="polite">
      <Loader2 className="h-8 w-8 animate-spin text-accent-violet" />
      {label && <p className="text-sm text-ink-secondary">{label}</p>}
    </div>
  );
}