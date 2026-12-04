import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Frame,
  LampCeiling,
  Maximize,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { getDetailUrl } from '../../utils/cloudinaryOptimize';
import { STUDIO_EASE } from '../visuals/MotionPrimitives';

const WALL_PRESETS = [
  {
    id: 'obsidian',
    label: 'Obsidian Gallery',
    swatch: '#151224',
    wallBg:
      'radial-gradient(ellipse at 50% 18%, rgba(139, 92, 246, 0.22), transparent 58%), linear-gradient(180deg, #171426 0%, #0E0C18 76%, #080710 100%)',
    floorBg: 'linear-gradient(180deg, #090811 0%, #141122 100%)',
    benchFill: '#1B182C',
    isDark: true,
  },
  {
    id: 'studio',
    label: 'Warm Studio',
    swatch: '#EFECE6',
    wallBg:
      'radial-gradient(ellipse at 50% 18%, rgba(255, 250, 240, 0.85), transparent 62%), linear-gradient(180deg, #F3F0EA 0%, #E5DFD5 78%, #D6CEC0 100%)',
    floorBg: 'linear-gradient(180deg, #C9B9A3 0%, #B09B80 100%)',
    benchFill: '#3B3530',
    isDark: false,
  },
  {
    id: 'sage',
    label: 'Sage Lounge',
    swatch: '#3D4C45',
    wallBg:
      'radial-gradient(ellipse at 50% 18%, rgba(214, 232, 222, 0.22), transparent 58%), linear-gradient(180deg, #3F4E47 0%, #2E3A34 78%, #222B27 100%)',
    floorBg: 'linear-gradient(180deg, #2B241E 0%, #1F1915 100%)',
    benchFill: '#1D1814',
    isDark: true,
  },
  {
    id: 'concrete',
    label: 'Concrete Loft',
    swatch: '#52555E',
    wallBg:
      'radial-gradient(ellipse at 50% 18%, rgba(255, 255, 255, 0.16), transparent 58%), linear-gradient(180deg, #5B5E68 0%, #41444D 78%, #2F3138 100%)',
    floorBg: 'linear-gradient(180deg, #25262C 0%, #1A1B20 100%)',
    benchFill: '#16171C',
    isDark: true,
  },
];

const FRAME_STYLES = [
  {
    id: 'black',
    label: 'Matte Black',
    swatch: '#141417',
    outerStyle: {
      background: 'linear-gradient(145deg, #25252B 0%, #111114 55%, #1E1E24 100%)',
      padding: '12px',
      borderRadius: '4px',
      boxShadow:
        '0 28px 50px -14px rgba(0, 0, 0, 0.65), 0 10px 18px -6px rgba(0, 0, 0, 0.5), inset 0 1px 1px rgba(255,255,255,0.14)',
    },
  },
  {
    id: 'gold',
    label: 'Gallery Gold',
    swatch: '#D4A53B',
    outerStyle: {
      background:
        'linear-gradient(135deg, #F6DC8A 0%, #C89328 38%, #8F6314 68%, #E9C46A 100%)',
      padding: '13px',
      borderRadius: '4px',
      boxShadow:
        '0 28px 50px -14px rgba(0, 0, 0, 0.65), 0 10px 18px -6px rgba(0, 0, 0, 0.45), inset 0 1px 2px rgba(255,255,255,0.45)',
    },
  },
  {
    id: 'oak',
    label: 'Natural Oak',
    swatch: '#B58454',
    outerStyle: {
      background:
        'linear-gradient(135deg, #CFA06E 0%, #A97647 45%, #8C5E34 80%, #BE8D5B 100%)',
      padding: '13px',
      borderRadius: '4px',
      boxShadow:
        '0 28px 50px -14px rgba(0, 0, 0, 0.6), 0 10px 18px -6px rgba(0, 0, 0, 0.45), inset 0 1px 1px rgba(255,255,255,0.25)',
    },
  },
  {
    id: 'frameless',
    label: 'Frameless Wrap',
    swatch: 'linear-gradient(135deg, #8B5CF6, #F5C451)',
    outerStyle: {
      background: 'transparent',
      padding: '0px',
      borderRadius: '4px',
      boxShadow:
        '0 28px 52px -12px rgba(0, 0, 0, 0.68), 0 12px 22px -6px rgba(0, 0, 0, 0.5)',
    },
  },
];

const SIZE_PRESETS = [
  { id: 'sm', label: '12 × 16"', maxH: '195px', maxW: '240px' },
  { id: 'md', label: '18 × 24"', maxH: '250px', maxW: '320px' },
  { id: 'lg', label: '24 × 36"', maxH: '305px', maxW: '410px' },
];

export default function WallFramePreviewModal({ isOpen, artwork, onClose }) {
  const [wallId, setWallId] = useState('studio');
  const [frameId, setFrameId] = useState('black');
  const [sizeId, setSizeId] = useState('md');
  const [withMat, setWithMat] = useState(true);
  const [spotlight, setSpotlight] = useState(75);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!artwork) return null;

  const activeWall = WALL_PRESETS.find((w) => w.id === wallId) || WALL_PRESETS[0];
  const activeFrame = FRAME_STYLES.find((f) => f.id === frameId) || FRAME_STYLES[0];
  const activeSize = SIZE_PRESETS.find((s) => s.id === sizeId) || SIZE_PRESETS[1];
  const imgSrc = getDetailUrl(artwork.imageUrl, 1200);
  const showMatBoard = withMat && frameId !== 'frameless';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-md sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="wall-preview-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.28, ease: STUDIO_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden border-accent-violet/40"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-violet/20 text-accent-violet ring-1 ring-accent-violet/40">
                  <Frame className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <h2
                    id="wall-preview-title"
                    className="truncate font-display text-base font-extrabold text-white sm:text-lg"
                  >
                    View Framed on Wall
                  </h2>
                  <p className="truncate text-xs text-ink-secondary">
                    {artwork.title} &bull; by {artwork.artistName || 'Artist'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="rounded-xl p-2 text-ink-muted transition hover:bg-white/10 hover:text-white"
                aria-label="Close wall preview"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Room Preview Canvas + Controls */}
            <div className="grid flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-12">
              {/* Left: Realistic Room Wall Stage */}
              <div
                className="relative flex min-h-[390px] flex-col items-center justify-between overflow-hidden px-6 pt-8 sm:min-h-[470px] lg:col-span-8"
                style={{ background: activeWall.wallBg }}
              >
                {/* Overhead Gallery Track Light Beam */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-full transition-opacity duration-300"
                  style={{
                    opacity: spotlight / 100,
                    background:
                      'radial-gradient(ellipse 56% 52% at 50% 8%, rgba(255, 248, 228, 0.42), transparent 72%)',
                  }}
                />

                {/* Minimal Ceiling Lamp Fixture */}
                <div
                  aria-hidden="true"
                  className="relative z-10 flex flex-col items-center opacity-70"
                >
                  <div className="h-3 w-1.5 rounded-b bg-black/50" />
                  <div className="h-2.5 w-14 rounded-full bg-gradient-to-r from-zinc-900 via-zinc-700 to-zinc-900 shadow-lg" />
                </div>

                {/* Framed Artwork Centered on Wall */}
                <div className="relative z-10 my-auto flex flex-col items-center py-6">
                  <motion.div
                    layout
                    transition={{ duration: 0.32, ease: STUDIO_EASE }}
                    style={activeFrame.outerStyle}
                    className="transition-all duration-300"
                  >
                    <div
                      className="transition-all duration-300"
                      style={{
                        backgroundColor: showMatBoard ? '#F7F5F0' : 'transparent',
                        padding: showMatBoard ? '16px' : '0px',
                        boxShadow: showMatBoard
                          ? 'inset 0 2px 6px rgba(0, 0, 0, 0.16)'
                          : 'none',
                      }}
                    >
                      <img
                        src={imgSrc}
                        alt={artwork.title}
                        style={{
                          maxHeight: activeSize.maxH,
                          maxWidth: activeSize.maxW,
                        }}
                        className="block w-auto object-contain shadow-inner transition-all duration-300"
                      />
                    </div>
                  </motion.div>

                  {/* Tiny Museum Wall Plaque */}
                  <div
                    className={`mt-4 rounded px-2.5 py-1 text-[10px] font-semibold tracking-wide backdrop-blur-sm ${
                      activeWall.isDark
                        ? 'border border-white/10 bg-black/35 text-white/75'
                        : 'border border-black/10 bg-white/70 text-zinc-700'
                    }`}
                  >
                    {artwork.title} &bull; {activeSize.label}
                  </div>
                </div>

                {/* Scale Reference Floor + Minimalist Gallery Bench */}
                <div className="relative z-10 w-full">
                  <div className="mx-auto flex max-w-md items-end justify-center gap-6 px-4">
                    {/* Minimalist Bench Silhouette */}
                    <div className="w-56 sm:w-72">
                      <div
                        className="h-5 w-full rounded-t-md shadow-xl"
                        style={{ backgroundColor: activeWall.benchFill }}
                      />
                      <div className="flex justify-between px-5">
                        <div
                          className="h-7 w-2.5"
                          style={{ backgroundColor: activeWall.benchFill }}
                        />
                        <div
                          className="h-7 w-2.5"
                          style={{ backgroundColor: activeWall.benchFill }}
                        />
                      </div>
                    </div>

                    {/* Subtle Potted Plant Silhouette for Scale */}
                    <svg
                      viewBox="0 0 64 90"
                      className="hidden h-20 w-14 shrink-0 opacity-85 sm:block"
                      aria-hidden="true"
                    >
                      <path
                        d="M32 58 C24 38, 12 28, 10 14 C22 18, 28 32, 32 48 Z"
                        fill={activeWall.isDark ? '#274036' : '#3E5E4F'}
                      />
                      <path
                        d="M32 58 C40 34, 52 24, 56 10 C42 16, 36 30, 32 48 Z"
                        fill={activeWall.isDark ? '#325245' : '#4C7361'}
                      />
                      <path
                        d="M32 58 C30 34, 32 16, 33 4 C38 18, 37 34, 34 54 Z"
                        fill={activeWall.isDark ? '#2C493D' : '#436857'}
                      />
                      <polygon
                        points="19,58 45,58 40,88 24,88"
                        fill={activeWall.benchFill}
                      />
                    </svg>
                  </div>

                  {/* Baseboard + Floor */}
                  <div
                    className="h-7 w-full border-t border-black/25"
                    style={{ background: activeWall.floorBg }}
                  />
                </div>
              </div>

              {/* Right: Framing & Lighting Controls */}
              <div className="flex flex-col justify-between space-y-6 border-t border-white/10 bg-[#0E0B1A]/90 p-5 lg:col-span-4 lg:border-l lg:border-t-0">
                <div className="space-y-5">
                  {/* Wall Environment */}
                  <div>
                    <p className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-ink-secondary">
                      <Sparkles className="h-3.5 w-3.5 text-accent-violet" />
                      Wall Environment
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {WALL_PRESETS.map((wall) => (
                        <button
                          key={wall.id}
                          type="button"
                          onClick={() => setWallId(wall.id)}
                          className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                            wallId === wall.id
                              ? 'border-accent-violet bg-accent-violet/20 text-white shadow-glow'
                              : 'border-white/10 bg-white/5 text-ink-secondary hover:border-white/25 hover:text-white'
                          }`}
                        >
                          <span
                            className="h-4 w-4 shrink-0 rounded-full border border-white/25"
                            style={{ backgroundColor: wall.swatch }}
                          />
                          <span className="truncate">{wall.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Frame Style */}
                  <div>
                    <p className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-ink-secondary">
                      <Frame className="h-3.5 w-3.5 text-accent-gold" />
                      Frame Style
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {FRAME_STYLES.map((frame) => (
                        <button
                          key={frame.id}
                          type="button"
                          onClick={() => setFrameId(frame.id)}
                          className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                            frameId === frame.id
                              ? 'border-accent-gold bg-accent-gold/15 text-accent-gold'
                              : 'border-white/10 bg-white/5 text-ink-secondary hover:border-white/25 hover:text-white'
                          }`}
                        >
                          <span
                            className="h-4 w-4 shrink-0 rounded border border-white/25"
                            style={{ background: frame.swatch }}
                          />
                          <span className="truncate">{frame.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Print Scale */}
                  <div>
                    <p className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-ink-secondary">
                      <Maximize className="h-3.5 w-3.5 text-accent-violet" />
                      Wall Size Scale
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {SIZE_PRESETS.map((sz) => (
                        <button
                          key={sz.id}
                          type="button"
                          onClick={() => setSizeId(sz.id)}
                          className={`rounded-xl border py-2 text-xs font-bold transition ${
                            sizeId === sz.id
                              ? 'border-accent-violet bg-accent-violet text-white shadow-glow'
                              : 'border-white/10 bg-white/5 text-ink-secondary hover:text-white'
                          }`}
                        >
                          {sz.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Mat Border Toggle */}
                  {frameId !== 'frameless' && (
                    <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5">
                      <span className="text-xs font-semibold text-white">
                        Museum White Mat Border
                      </span>
                      <label className="relative inline-flex cursor-pointer items-center">
                        <input
                          type="checkbox"
                          checked={withMat}
                          onChange={(e) => setWithMat(e.target.checked)}
                          className="peer sr-only"
                        />
                        <div className="h-5 w-9 rounded-full bg-surface-border transition peer-checked:bg-accent-violet after:absolute after:left-[2px] after:top-[2px] after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-all peer-checked:after:translate-x-4" />
                      </label>
                    </div>
                  )}

                  {/* Gallery Spotlight Slider */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-ink-secondary">
                        <LampCeiling className="h-3.5 w-3.5 text-accent-gold" />
                        Gallery Spotlight
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-white">
                        <Sun className="h-3 w-3 text-accent-gold" />
                        {spotlight}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={100}
                      value={spotlight}
                      onChange={(e) => setSpotlight(Number(e.target.value))}
                      className="w-full accent-accent-violet"
                    />
                  </div>
                </div>

                <p className="rounded-xl border border-white/10 bg-canvas/70 p-3 text-[11px] leading-relaxed text-ink-muted">
                  Simulated interior framing preview to help collectors and fans visualize scale,
                  lighting, and presentation before commissioning or collecting.
                </p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}