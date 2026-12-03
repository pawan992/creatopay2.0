import { useEffect, useState } from 'react';
import { Check, Copy, Palette } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { extractDominantColors } from '../../utils/colorExtractor';

export default function ColorPaletteBar({ imageUrl }) {
  const toast = useToast();
  const [colors, setColors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedHex, setCopiedHex] = useState('');

  useEffect(() => {
    if (!imageUrl) {
      setColors([]);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);

    extractDominantColors(imageUrl, 5)
      .then((extracted) => {
        if (active) setColors(extracted);
      })
      .catch(() => {
        if (active) setColors([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [imageUrl]);

  const copySingleColor = async (hex) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopiedHex(hex);
      toast.success(`Copied ${hex} to clipboard!`);
      setTimeout(() => setCopiedHex(''), 1800);
    } catch {
      toast.info(`Color Hex: ${hex}`);
    }
  };

  const copyAllPalette = async () => {
    const allHex = colors.map((c) => c.hex).join(', ');
    try {
      await navigator.clipboard.writeText(allHex);
      toast.success('Full 5-color palette copied!');
    } catch {
      toast.info(allHex);
    }
  };

  if (!loading && colors.length === 0) return null;

  return (
    <div className="card-surface p-5">
      <div className="mb-3.5 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-primary">
          <Palette className="h-4 w-4 text-accent-violet" />
          Auto Color Palette
        </h2>

        {!loading && colors.length > 0 && (
          <button
            type="button"
            onClick={copyAllPalette}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-secondary transition hover:text-accent-gold"
          >
            <Copy className="h-3 w-3" />
            Copy All
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-5 gap-2">
          {[0, 1, 2, 3, 4].map((idx) => (
            <div key={idx} className="space-y-1.5">
              <div className="h-12 animate-pulse rounded-xl bg-surface-elevated" />
              <div className="mx-auto h-3 w-12 animate-pulse rounded bg-surface-elevated" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-5 gap-2">
          {colors.map(({ hex, isLight }) => {
            const isCopied = copiedHex === hex;
            return (
              <button
                key={hex}
                type="button"
                onClick={() => copySingleColor(hex)}
                title={`Click to copy ${hex}`}
                className="group flex flex-col items-center gap-1.5 focus:outline-none"
              >
                <span
                  style={{ backgroundColor: hex }}
                  className="flex h-12 w-full items-center justify-center rounded-xl border border-white/10 shadow-sm transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:ring-2 group-hover:ring-accent-violet/70"
                >
                  {isCopied && (
                    <Check
                      className={`h-4 w-4 ${isLight ? 'text-canvas' : 'text-white'}`}
                    />
                  )}
                </span>
                <span className="font-mono text-[10px] font-semibold text-ink-secondary transition-colors group-hover:text-ink-primary sm:text-[11px]">
                  {hex}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}