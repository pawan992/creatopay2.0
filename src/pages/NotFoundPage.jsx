import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <section className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-4 text-center">
      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-surface-border bg-surface-elevated text-accent-violet">
        <Compass className="h-7 w-7" />
      </div>
      <p className="text-sm font-semibold uppercase tracking-widest text-accent-gold">404</p>
      <h1 className="mt-2 text-3xl font-bold text-ink-primary">Page Not Found</h1>
      <p className="mt-3 text-sm text-ink-secondary">
        The artwork, challenge, or page you are looking for does not exist or has been removed.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/" className="btn-primary">
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
        <Link to="/explore" className="btn-secondary">
          Explore Gallery
        </Link>
      </div>
    </section>
  );
}