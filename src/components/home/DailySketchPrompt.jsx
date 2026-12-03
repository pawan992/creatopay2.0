import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Copy,
  Lightbulb,
  Palette,
  RotateCcw,
  Shuffle,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { getDailyPrompt } from '../../utils/dailyPromptData';

export default function DailySketchPrompt() {
  const toast = useToast();
  const [shuffleOffset, setShuffleOffset] = useState(0);
  const [copied, setCopied] = useState(false);

  const prompt = useMemo(() => getDailyPrompt(shuffleOffset), [shuffleOffset]);

  const formattedDate = useMemo(() => {
    return new Date().toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  }, []);

  const handleShuffle = () => {
    setShuffleOffset((prev) => prev + 1);
  };

  const handleResetToday = () => {
    setShuffleOffset(0);
  };

  const handleCopyPrompt = async () => {
    const text = `SketchStartup Daily Prompt (${prompt.dateKey}): ${prompt.subject} | Mood: ${prompt.mood} | Medium: ${prompt.medium} | Challenge Twist: ${prompt.constraint}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success('Sketch prompt copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.info(text);
    }
  };

  const submitUrl = `/submit?prompt=${encodeURIComponent(
    prompt.subject
  )}&category=${encodeURIComponent(prompt.suggestedCategory)}`;

  return (
    <section aria-labelledby="daily-prompt-heading">
      <div className="relative overflow-hidden rounded-3xl border border-accent-violet/35 bg-surface p-6 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-20 -bottom-24 h-64 w-64 rounded-full bg-accent-violet/15 blur-[90px]"
        />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-violet/45 bg-accent-violet/15 px-3 py-1 text-xs font-semibold text-accent-violet">
                <Sparkles className="h-3.5 w-3.5" />
                {prompt.isTodayOfficial ? `Daily Sketch Prompt • ${formattedDate}` : 'Custom Shuffled Prompt'}
              </span>

              {!prompt.isTodayOfficial && (
                <button
                  type="button"
                  onClick={handleResetToday}
                  className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-accent-gold"
                >
                  <RotateCcw className="h-3 w-3" />
                  Back to Today&apos;s Prompt
                </button>
              )}
            </div>

            <h2
              id="daily-prompt-heading"
              className="text-2xl font-extrabold leading-snug text-ink-primary sm:text-3xl"
            >
              &ldquo;{prompt.subject}&rdquo;
            </h2>

            <div className="flex flex-wrap gap-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-surface-border bg-canvas/70 px-3 py-1.5 text-ink-secondary">
                <Palette className="h-3.5 w-3.5 text-accent-violet" />
                Medium: <strong className="text-ink-primary">{prompt.medium}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-surface-border bg-canvas/70 px-3 py-1.5 text-ink-secondary">
                <Lightbulb className="h-3.5 w-3.5 text-accent-gold" />
                Mood: <strong className="text-ink-primary">{prompt.mood}</strong>
              </span>
            </div>

            <p className="text-xs leading-relaxed text-ink-secondary sm:text-sm">
              <strong className="text-accent-gold">Bonus Twist:</strong> {prompt.constraint}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5 lg:flex-col lg:items-stretch">
            <Link to={submitUrl} className="btn-primary justify-center">
              <Upload className="h-4 w-4" />
              Draw &amp; Submit This
            </Link>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleShuffle}
                className="btn-secondary flex-1 py-2 text-xs"
              >
                <Shuffle className="h-3.5 w-3.5 text-accent-gold" />
                Shuffle Idea
              </button>
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="btn-secondary py-2 text-xs"
                aria-label="Copy prompt"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}