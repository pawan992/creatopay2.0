import { Sparkles } from 'lucide-react';

export default function EmptyState({
  icon: Icon = Sparkles,
  title = 'Nothing here yet',
  description = 'Check back soon or be the first to contribute.',
  action = null,
}) {
  return (
    <div className="card-surface flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-surface-border bg-surface-elevated text-accent-violet">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="text-lg font-semibold text-ink-primary">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-ink-secondary">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}