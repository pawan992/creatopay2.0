import { useCallback, useRef, useState } from 'react';
import { MoveHorizontal } from 'lucide-react';
import { getDetailUrl } from '../../utils/cloudinaryOptimize';

export default function WipComparisonSlider({
  wipImages = [],
  finalImageUrl,
  title = 'Artwork',
}) {
  const containerRef = useRef(null);
  const [selectedStage, setSelectedStage] = useState(0);
  const [position, setPosition] = useState(50);
  const [dragging, setDragging] = useState(false);

  const updatePositionFromClientX = useCallback((clientX) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const rawPct = ((clientX - rect.left) / rect.width) * 100;
    const clamped = Math.max(0, Math.min(100, rawPct));
    setPosition(clamped);
  }, []);

  if (!Array.isArray(wipImages) || wipImages.length === 0 || !finalImageUrl) {
    return null;
  }

  const activeWipUrl = getDetailUrl(wipImages[selectedStage] || wipImages[0], 1200);
  const optimizedFinalUrl = getDetailUrl(finalImageUrl, 1200);

  const handlePointerDown = (e) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    updatePositionFromClientX(e.clientX);
  };

  const handlePointerMove = (e) => {
    if (!dragging) return;
    updatePositionFromClientX(e.clientX);
  };

  const handlePointerUp = (e) => {
    if (dragging) {
      setDragging(false);
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setPosition((prev) => Math.max(0, prev - 5));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setPosition((prev) => Math.min(100, prev + 5));
    }
  };

  return (
    <div className="space-y-3">
      {wipImages.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-ink-muted">Compare with:</span>
          {wipImages.map((url, idx) => (
            <button
              key={url}
              type="button"
              onClick={() => setSelectedStage(idx)}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                selectedStage === idx
                  ? 'bg-accent-gold text-canvas'
                  : 'border border-surface-border bg-surface-elevated text-ink-secondary hover:text-ink-primary'
              }`}
            >
              WIP Stage {idx + 1}
            </button>
          ))}
        </div>
      )}

      {/* Split Comparison Stage */}
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        role="slider"
        tabIndex={0}
        aria-label="Compare Work in Progress with Final Artwork"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(position)}
        className="relative h-[320px] w-full cursor-ew-resize select-none overflow-hidden rounded-2xl border border-surface-border bg-canvas touch-none focus:outline-none focus:ring-2 focus:ring-accent-violet sm:h-[440px]"
      >
        {/* Base Layer: Final Artwork */}
        <img
          src={optimizedFinalUrl}
          alt={`${title} — Final Artwork`}
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full bg-canvas object-contain"
        />

        {/* Clipped Top Layer: WIP Process Image */}
        <div
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
          className="pointer-events-none absolute inset-0"
        >
          <img
            src={activeWipUrl}
            alt={`${title} — Process Stage ${selectedStage + 1}`}
            draggable={false}
            className="h-full w-full bg-canvas object-contain"
          />
        </div>

        {/* Labels */}
        <span className="pointer-events-none absolute left-3 top-3 rounded-lg border border-accent-gold/40 bg-canvas/85 px-2.5 py-1 text-[11px] font-bold text-accent-gold backdrop-blur-sm">
          WIP Stage {selectedStage + 1}
        </span>
        <span className="pointer-events-none absolute right-3 top-3 rounded-lg border border-accent-violet/45 bg-canvas/85 px-2.5 py-1 text-[11px] font-bold text-accent-violet backdrop-blur-sm">
          Final Artwork
        </span>

        {/* Divider Line & Draggable Handle */}
        <div
          style={{ left: `${position}%` }}
          className="pointer-events-none absolute inset-y-0 -ml-px w-0.5 bg-white/90 shadow-[0_0_12px_rgba(139,92,246,0.9)]"
        >
          <div className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-accent-violet text-white shadow-xl">
            <MoveHorizontal className="h-4 w-4" />
          </div>
        </div>
      </div>

      <p className="text-center text-[11px] text-ink-muted">
        Drag slider left or right to reveal how the rough process became the final piece.
      </p>
    </div>
  );
}