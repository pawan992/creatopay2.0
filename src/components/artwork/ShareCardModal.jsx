import { useEffect, useState } from 'react';
import { Download, Loader2, Share2, Sparkles, X } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import {
  downloadStoryCardPng,
  generateStoryCardDataUrl,
  renderStoryCardCanvas,
} from '../../utils/storyCardGenerator';

export default function ShareCardModal({ isOpen, onClose, cardData }) {
  const toast = useToast();
  const [theme, setTheme] = useState(cardData?.rank === 1 ? 'gold' : 'violet');
  const [previewUrl, setPreviewUrl] = useState('');
  const [rendering, setRendering] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTheme(cardData?.rank && cardData.rank <= 3 ? 'gold' : 'violet');
    }
  }, [isOpen, cardData?.rank]);

  useEffect(() => {
    if (!isOpen || !cardData) return;

    let active = true;
    setRendering(true);
    setError('');

    generateStoryCardDataUrl({ ...cardData, theme })
      .then((url) => {
        if (active) setPreviewUrl(url);
      })
      .catch((err) => {
        console.error('Story card generation error:', err);
        if (active) {
          setError('Could not render the preview card. Please verify the image URL.');
        }
      })
      .finally(() => {
        if (active) setRendering(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, cardData, theme]);

  if (!isOpen || !cardData) return null;

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadStoryCardPng({ ...cardData, theme }, `${cardData.title || 'artwork'}-story`);
      toast.success('Instagram Story card downloaded (1080×1920 PNG)!');
    } catch (err) {
      toast.error(err?.message || 'Failed to download story card.');
    } finally {
      setDownloading(false);
    }
  };

  const handleNativeShare = async () => {
    setDownloading(true);
    try {
      const canvas = await renderStoryCardCanvas({ ...cardData, theme });
      const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
      const file = new File([blob], 'sketchstartup-story.png', { type: 'image/png' });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: cardData.title,
          text: `Check out "${cardData.title}" on SketchStartup!`,
        });
      } else {
        await handleDownload();
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        toast.error('Could not open share sheet. Try downloading PNG instead.');
      }
    } finally {
      setDownloading(false);
    }
  };

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-card-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-surface-border bg-surface-elevated shadow-2xl">
        <div className="flex items-center justify-between border-b border-surface-border px-5 py-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-accent-gold" />
            <h2 id="share-card-modal-title" className="text-base font-bold text-ink-primary">
              Instagram Story / Winner Card
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-ink-muted hover:text-ink-primary"
            aria-label="Close share card modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Theme Switcher */}
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold text-ink-secondary">Card Style</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setTheme('violet')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  theme === 'violet'
                    ? 'bg-accent-violet text-white'
                    : 'border border-surface-border bg-surface text-ink-secondary hover:text-ink-primary'
                }`}
              >
                Violet Studio
              </button>
              <button
                type="button"
                onClick={() => setTheme('gold')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  theme === 'gold'
                    ? 'bg-accent-gold text-canvas'
                    : 'border border-surface-border bg-surface text-ink-secondary hover:text-ink-primary'
                }`}
              >
                Gold Spotlight
              </button>
            </div>
          </div>

          {/* 9:16 Card Preview */}
          <div className="flex justify-center rounded-2xl border border-surface-border bg-canvas p-4">
            {rendering ? (
              <div className="flex aspect-[9/16] h-[420px] flex-col items-center justify-center gap-2 text-xs text-ink-secondary">
                <Loader2 className="h-6 w-6 animate-spin text-accent-violet" />
                Rendering 1080×1920 card...
              </div>
            ) : error ? (
              <div className="flex aspect-[9/16] h-[420px] items-center justify-center px-6 text-center text-xs text-rose-400">
                {error}
              </div>
            ) : previewUrl ? (
              <img
                src={previewUrl}
                alt="Instagram Story Card Preview"
                className="h-[420px] w-auto rounded-xl border border-surface-border object-contain shadow-xl sm:h-[460px]"
              />
            ) : null}
          </div>

          <p className="text-center text-xs text-ink-muted">
            Ready for Instagram Stories, Reels Covers, and WhatsApp Status (1080×1920 PNG).
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-surface-border px-5 py-4">
          {canNativeShare && (
            <button
              type="button"
              disabled={rendering || downloading || Boolean(error)}
              onClick={handleNativeShare}
              className="btn-secondary flex-1 sm:flex-none"
            >
              <Share2 className="h-4 w-4" />
              Share
            </button>
          )}
          <button
            type="button"
            disabled={rendering || downloading || Boolean(error)}
            onClick={handleDownload}
            className="btn-gold flex-1 sm:flex-none"
          >
            {downloading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Exporting...
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                Download PNG
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}