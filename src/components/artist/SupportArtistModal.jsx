import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import QRCode from 'qrcode';
import {
  Check,
  Coffee,
  Copy,
  ExternalLink,
  HeartHandshake,
  IndianRupee,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { buildUpiPaymentLink } from '../../services/supportService';
import { STUDIO_EASE } from '../visuals/MotionPrimitives';

const PRESET_AMOUNTS = [51, 101, 251, 501];

export default function SupportArtistModal({ isOpen, artist, onClose }) {
  const toast = useToast();

  const [selectedAmount, setSelectedAmount] = useState(101);
  const [customAmount, setCustomAmount] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);

  const effectiveAmount = customAmount !== '' ? Number(customAmount) : selectedAmount;
  const hasUpi = Boolean(artist?.upiId);
  const hasExternalLink = Boolean(artist?.supportUrl);

  const upiLink = useMemo(() => {
    if (!hasUpi) return '';
    return buildUpiPaymentLink({
      upiId: artist.upiId,
      artistName: artist.displayName || 'SketchStartup Artist',
      amount: effectiveAmount > 0 ? effectiveAmount : '',
      note: `Tip for ${artist.displayName || 'Artist'} on SketchStartup`,
    });
  }, [hasUpi, artist?.upiId, artist?.displayName, effectiveAmount]);

  useEffect(() => {
    if (!isOpen || !upiLink) {
      setQrDataUrl('');
      return;
    }

    let active = true;
    QRCode.toDataURL(upiLink, {
      width: 240,
      margin: 1,
      color: { dark: '#0B0914', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [isOpen, upiLink]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!artist || (!hasUpi && !hasExternalLink)) return null;

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(artist.upiId);
      setCopiedUpi(true);
      toast.success(`UPI ID copied: ${artist.upiId}`);
      setTimeout(() => setCopiedUpi(false), 2500);
    } catch {
      toast.info(`UPI ID: ${artist.upiId}`);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="support-artist-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.26, ease: STUDIO_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel max-h-[92vh] w-full max-w-md overflow-y-auto border-accent-gold/40 p-6 shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-gold/20 text-accent-gold ring-1 ring-accent-gold/40">
                  <Coffee className="h-5 w-5" />
                </span>
                <div>
                  <h2
                    id="support-artist-title"
                    className="font-display text-lg font-extrabold text-white"
                  >
                    Support {artist.displayName || 'Artist'}
                  </h2>
                  <p className="text-xs text-ink-secondary">
                    100% goes directly to the creator &bull; 0% platform fee
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-ink-muted hover:bg-white/10 hover:text-white"
                aria-label="Close support modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {artist.supportNote && (
              <p className="mt-4 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs italic leading-relaxed text-ink-secondary">
                &ldquo;{artist.supportNote}&rdquo;
              </p>
            )}

            {/* UPI QR + Direct Pay Section */}
            {hasUpi && (
              <div className="mt-5 space-y-4">
                <div>
                  <p className="mb-2 text-xs font-semibold text-ink-primary">
                    Choose a Tip Amount (Optional)
                  </p>
                  <div className="grid grid-cols-4 gap-2">
                    {PRESET_AMOUNTS.map((amt) => {
                      const active = customAmount === '' && selectedAmount === amt;
                      return (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => {
                            setSelectedAmount(amt);
                            setCustomAmount('');
                          }}
                          className={`rounded-xl border py-2 text-xs font-bold transition ${
                            active
                              ? 'border-accent-gold bg-accent-gold/20 text-accent-gold shadow-goldGlow'
                              : 'border-white/10 bg-white/5 text-ink-secondary hover:border-white/25 hover:text-white'
                          }`}
                        >
                          ₹{amt}
                        </button>
                      );
                    })}
                  </div>

                  <div className="relative mt-2.5">
                    <IndianRupee className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
                    <input
                      type="number"
                      min={1}
                      max={100000}
                      value={customAmount}
                      onChange={(e) => setCustomAmount(e.target.value)}
                      placeholder="Or enter custom amount in INR..."
                      className="input-field py-2 pl-9 text-xs"
                    />
                  </div>
                </div>

                {/* Dynamic UPI QR Box */}
                <div className="flex flex-col items-center rounded-2xl border border-white/10 bg-canvas/80 p-4 text-center">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`UPI QR code for ${artist.displayName}`}
                      className="h-44 w-44 rounded-xl bg-white p-2 shadow-lg"
                    />
                  ) : (
                    <div className="flex h-44 w-44 items-center justify-center rounded-xl bg-surface-elevated text-xs text-ink-muted">
                      Generating QR...
                    </div>
                  )}

                  <p className="mt-3 text-xs font-semibold text-white">
                    Scan with GPay, PhonePe, Paytm, or any UPI app
                  </p>

                  <div className="mt-2 flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1">
                    <span className="select-all font-mono text-xs text-accent-gold">
                      {artist.upiId}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyUpi}
                      className="text-ink-muted transition hover:text-white"
                      aria-label="Copy UPI ID"
                      title="Copy UPI ID"
                    >
                      {copiedUpi ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>

                  <a
                    href={upiLink}
                    className="btn-gold mt-4 w-full py-2.5 text-xs"
                  >
                    <Smartphone className="h-4 w-4" />
                    Pay {effectiveAmount > 0 ? `₹${Math.round(effectiveAmount)} ` : ''}via UPI App
                  </a>
                </div>
              </div>
            )}

            {/* Optional External Tip Link (BuyMeACoffee / Razorpay.me / Ko-fi) */}
            {hasExternalLink && (
              <div className="mt-4">
                {hasUpi && (
                  <div className="mb-3 flex items-center gap-2">
                    <div className="h-px flex-1 bg-white/10" />
                    <span className="text-[11px] text-ink-muted">or support via web link</span>
                    <div className="h-px flex-1 bg-white/10" />
                  </div>
                )}
                <a
                  href={artist.supportUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary w-full py-2.5 text-xs"
                >
                  <HeartHandshake className="h-4 w-4 text-accent-violet" />
                  Open Creator Support Page
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}

            <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-ink-muted">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              Direct peer-to-peer creator support — SketchStartup takes zero cut.
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}