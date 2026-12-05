import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  Loader2,
  MapPin,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  addCritiquePin,
  deleteCritiquePin,
  getArtworkCritiquePins,
} from '../../services/critiquePinService';
import { awardUserXp } from '../../services/gamificationService';

function formatPinTime(timestamp) {
  if (!timestamp) return 'Just now';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  const diff = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function VisualCritiqueCanvas({ artwork, imageSrc, alt }) {
  const { user, userProfile, isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const stageRef = useRef(null);

  const [pins, setPins] = useState([]);
  const [showPins, setShowPins] = useState(true);
  const [pinMode, setPinMode] = useState(false);
  const [activePinId, setActivePinId] = useState(null);

  // Draft pin state when user clicks on the image
  const [draftCoords, setDraftCoords] = useState(null); // { x, y }
  const [draftNote, setDraftNote] = useState('');
  const [savingPin, setSavingPin] = useState(false);
  const [deletingId, setDeletingId] = useState('');

  useEffect(() => {
    let active = true;
    if (!artwork?.id) return undefined;

    getArtworkCritiquePins(artwork.id)
      .then((list) => {
        if (active) setPins(list);
      })
      .catch(() => {
        if (active) setPins([]);
      });

    return () => {
      active = false;
    };
  }, [artwork?.id]);

  const handleTogglePinMode = () => {
    if (!user) {
      toast.info('Log in to drop visual critique pins on artworks.');
      navigate('/login', { state: { from: location } });
      return;
    }
    const next = !pinMode;
    setPinMode(next);
    setDraftCoords(null);
    setActivePinId(null);
    if (next) setShowPins(true);
  };

  const handleImageClick = (e) => {
    if (!pinMode || !stageRef.current) return;

    const rect = stageRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    setActivePinId(null);
    setDraftCoords({
      x: Math.max(3, Math.min(97, x)),
      y: Math.max(3, Math.min(97, y)),
    });
    setDraftNote('');
  };

  const handleSavePin = async (e) => {
    e.preventDefault();
    if (!draftCoords || !user) return;

    setSavingPin(true);
    try {
      const created = await addCritiquePin({
        artwork,
        user,
        userProfile,
        x: draftCoords.x,
        y: draftCoords.y,
        note: draftNote,
      });

      setPins((prev) => [...prev, created]);
      setDraftCoords(null);
      setDraftNote('');
      setPinMode(false);
      setActivePinId(created.id);
      awardUserXp(user.uid, 'COMMENT').catch(() => {});
      toast.success('Critique pin dropped! (+10 XP)');
    } catch (err) {
      toast.error(err?.message || 'Could not save critique pin.');
    } finally {
      setSavingPin(false);
    }
  };

  const handleDeletePin = async (pinId) => {
    setDeletingId(pinId);
    try {
      await deleteCritiquePin(pinId);
      setPins((prev) => prev.filter((p) => p.id !== pinId));
      if (activePinId === pinId) setActivePinId(null);
      toast.info('Critique pin removed.');
    } catch {
      toast.error('Could not remove pin.');
    } finally {
      setDeletingId('');
    }
  };

  const activePin = pins.find((p) => p.id === activePinId) || null;

  return (
    <div className="space-y-3">
      {/* Compact Critique Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#0D0B18]/80 px-3.5 py-2.5">
        <div className="flex items-center gap-2 text-xs">
          <MapPin className="h-4 w-4 text-accent-gold" />
          <span className="font-semibold text-white">
            Visual Critique Pins ({pins.length})
          </span>
          {pinMode && (
            <span className="hidden rounded-full bg-accent-gold/15 px-2.5 py-0.5 text-[11px] font-bold text-accent-gold sm:inline">
              Tap anywhere on the artwork to place a pin
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {pins.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setShowPins((prev) => !prev);
                setActivePinId(null);
              }}
              className="btn-secondary py-1.5 text-xs"
            >
              {showPins ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  Hide Pins
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5 text-accent-violet" />
                  Show Pins
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={handleTogglePinMode}
            className={`py-1.5 text-xs font-bold ${
              pinMode ? 'btn-gold' : 'btn-primary'
            }`}
          >
            {pinMode ? (
              <>
                <X className="h-3.5 w-3.5" />
                Cancel Pin
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                Drop Pin
              </>
            )}
          </button>
        </div>
      </div>

      {/* Interactive Artwork Stage */}
      <div
        ref={stageRef}
        onClick={handleImageClick}
        className={`relative overflow-hidden rounded-2xl border bg-canvas ${
          pinMode
            ? 'cursor-crosshair border-accent-gold/60 ring-2 ring-accent-gold/25'
            : 'border-white/10'
        }`}
      >
        <img
          src={imageSrc}
          alt={alt || artwork?.title || 'Artwork'}
          className="block max-h-[75vh] w-full select-none object-contain"
          draggable={false}
        />

        {/* Existing Numbered Pins */}
        {showPins &&
          pins.map((pin, idx) => {
            const isSelected = activePinId === pin.id;
            return (
              <button
                key={pin.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (pinMode) return;
                  setActivePinId(isSelected ? null : pin.id);
                }}
                style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                className={`absolute z-10 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 text-[11px] font-extrabold shadow-lg transition-transform hover:scale-110 ${
                  isSelected
                    ? 'scale-115 border-white bg-accent-gold text-[#090812] shadow-goldGlow'
                    : 'border-white/90 bg-accent-violet text-white shadow-glow'
                }`}
                title={`${pin.authorName}: ${pin.note}`}
                aria-label={`Critique pin ${idx + 1} by ${pin.authorName}`}
              >
                {idx + 1}
              </button>
            );
          })}

        {/* Draft Pin Marker */}
        {draftCoords && (
          <span
            style={{ left: `${draftCoords.x}%`, top: `${draftCoords.y}%` }}
            className="pointer-events-none absolute z-20 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 animate-bounce items-center justify-center rounded-full border-2 border-white bg-accent-gold text-[#090812] shadow-goldGlow"
          >
            <MapPin className="h-3.5 w-3.5" />
          </span>
        )}
      </div>

      {/* Selected Pin Feedback Card */}
      {activePin && (
        <div className="glass-panel flex items-start justify-between gap-4 border-accent-gold/40 p-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-accent-gold/20 px-2 py-0.5 font-extrabold text-accent-gold">
                Pin #{pins.findIndex((p) => p.id === activePin.id) + 1}
              </span>
              <Link
                to={
                  activePin.authorUsername
                    ? `/@${activePin.authorUsername}`
                    : `/artist/${activePin.authorId}`
                }
                className="font-bold text-white hover:text-accent-violet"
              >
                {activePin.authorName}
              </Link>
              <span className="text-[11px] text-ink-muted">
                &bull; {formatPinTime(activePin.createdAt)}
              </span>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
              {activePin.note}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {user && (user.uid === activePin.authorId || isAdmin) && (
              <button
                type="button"
                disabled={deletingId === activePin.id}
                onClick={() => handleDeletePin(activePin.id)}
                className="rounded-lg p-1.5 text-ink-muted transition hover:bg-rose-500/10 hover:text-rose-400"
                title="Delete pin"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setActivePinId(null)}
              className="rounded-lg p-1.5 text-ink-muted hover:bg-white/5 hover:text-white"
              aria-label="Close pin note"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* New Pin Composer Form */}
      {draftCoords && (
        <form
          onSubmit={handleSavePin}
          className="glass-panel space-y-3 border-accent-gold/45 bg-accent-gold/5 p-4"
        >
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-1.5 text-xs font-bold text-accent-gold">
              <MapPin className="h-3.5 w-3.5" />
              Add Critique Note for This Spot
            </p>
            <button
              type="button"
              onClick={() => setDraftCoords(null)}
              className="text-ink-muted hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <input
            type="text"
            autoFocus
            required
            maxLength={240}
            disabled={savingPin}
            value={draftNote}
            onChange={(e) => setDraftNote(e.target.value)}
            placeholder="e.g., Love the rim lighting on the hair here!"
            className="input-field text-sm"
          />

          <div className="flex items-center justify-between">
            <span className="text-[11px] text-ink-muted">{draftNote.length}/240</span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={savingPin}
                onClick={() => setDraftCoords(null)}
                className="btn-secondary py-1.5 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingPin || draftNote.trim().length < 3}
                className="btn-gold py-1.5 text-xs"
              >
                {savingPin ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Pinning...
                  </>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5" />
                    Save Pin (+10 XP)
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}