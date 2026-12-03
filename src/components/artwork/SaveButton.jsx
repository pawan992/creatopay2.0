import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bookmark, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { isArtworkSaved, toggleSaveArtwork } from '../../services/savedArtworkService';

export default function SaveButton({ artwork, disabled = false }) {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [saved, setSaved] = useState(false);
  const [checking, setChecking] = useState(Boolean(user));
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    if (!user || !artwork?.id) {
      setSaved(false);
      setChecking(false);
      return;
    }

    setChecking(true);
    isArtworkSaved(user.uid, artwork.id)
      .then((res) => {
        if (active) setSaved(res);
      })
      .catch(() => {
        if (active) setSaved(false);
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    return () => {
      active = false;
    };
  }, [user, artwork?.id]);

  const handleToggleSave = async () => {
    if (!user) {
      toast.info('Please log in to save artworks to your collection.');
      navigate('/login', { state: { from: location } });
      return;
    }

    setSubmitting(true);
    try {
      const result = await toggleSaveArtwork(user.uid, artwork);
      setSaved(result.saved);
      toast.success(
        result.saved ? 'Saved to your personal collection!' : 'Removed from saved artworks.'
      );
    } catch (err) {
      toast.error(err?.message || 'Could not update saved status.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggleSave}
      disabled={disabled || checking || submitting}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-60 ${
        saved
          ? 'border border-accent-gold/60 bg-accent-gold/15 text-accent-gold'
          : 'border border-surface-border bg-surface-elevated text-ink-primary hover:border-accent-gold/60 hover:text-accent-gold'
      }`}
    >
      {submitting ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Bookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
      )}
      <span>{saved ? 'Saved' : 'Save'}</span>
    </button>
  );
}