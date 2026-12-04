import { useState } from 'react';
import { Clapperboard, ExternalLink, Film, Play, X } from 'lucide-react';
import { parseProcessVideoUrl } from '../../utils/processVideo';

export default function ProcessVideoCard({ videoUrl, artworkTitle = 'Artwork' }) {
  const [showEmbed, setShowEmbed] = useState(false);

  const info = parseProcessVideoUrl(videoUrl);
  if (!info.valid || !info.url) return null;

  const canEmbed = Boolean(info.embedUrl);

  return (
    <div className="glass-panel border-accent-violet/35 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-violet/20 text-accent-violet ring-1 ring-accent-violet/40">
            <Clapperboard className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-white">Process Reel &amp; Timelapse</h2>
            <p className="text-xs text-ink-secondary">
              Watch how <span className="text-white">{artworkTitle}</span> was created ({info.label})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {canEmbed && (
            <button
              type="button"
              onClick={() => setShowEmbed((prev) => !prev)}
              className={showEmbed ? 'btn-secondary py-1.5 text-xs' : 'btn-primary py-1.5 text-xs'}
            >
              {showEmbed ? (
                <>
                  <X className="h-3.5 w-3.5" />
                  Hide Player
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  Watch Here
                </>
              )}
            </button>
          )}

          <a
            href={info.url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary py-1.5 text-xs"
          >
            Open Original
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {showEmbed && canEmbed && (
        <div className="mt-4 overflow-hidden rounded-2xl border border-white/10 bg-canvas">
          <div
            className={
              info.isVertical
                ? 'mx-auto aspect-[9/16] max-h-[540px] w-full max-w-[320px]'
                : 'aspect-video w-full'
            }
          >
            <iframe
              src={info.embedUrl}
              title={`${artworkTitle} — ${info.label}`}
              className="h-full w-full border-0"
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>

          {info.platform?.startsWith('instagram') && (
            <p className="border-t border-white/10 bg-surface/80 px-4 py-2 text-center text-[11px] text-ink-muted">
              <Film className="mr-1 inline h-3 w-3 text-accent-gold" />
              If Instagram restricts inline playback on your browser, tap{' '}
              <a
                href={info.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-accent-violet hover:underline"
              >
                Open Original
              </a>{' '}
              to watch directly.
            </p>
          )}
        </div>
      )}
    </div>
  );
}