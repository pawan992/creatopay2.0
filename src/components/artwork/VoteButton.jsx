import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Heart, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { hasUserVoted, toggleArtworkVote } from '../../services/voteService';
import { awardUserXp } from '../../services/gamificationService';

export default function VoteButton({
  artworkId,
  initialVoteCount = 0,
  artworkTitle = '',
  artistId = '',
  onVoteChange,
  size = 'md',
}) {
  const { user, userProfile } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [voted, setVoted] = useState(false);
  const [voteCount, setVoteCount] = useState(Number(initialVoteCount) || 0);
  const [checking, setChecking] = useState(Boolean(user?.uid));
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setVoteCount(Number(initialVoteCount) || 0);
  }, [initialVoteCount]);

  useEffect(() => {
    let active = true;

    async function checkVote() {
      if (!user?.uid || !artworkId) {
        if (active) {
          setVoted(false);
          setChecking(false);
        }
        return;
      }

      setChecking(true);
      try {
        const result = await hasUserVoted(user.uid, artworkId);
        if (active) setVoted(Boolean(result));
      } catch {
        if (active) setVoted(false);
      } finally {
        if (active) setChecking(false);
      }
    }

    checkVote();

    return () => {
      active = false;
    };
  }, [user?.uid, artworkId]);

  const handleToggleVote = async () => {
    if (!artworkId || busy) return;

    if (!user) {
      toast.info('Please log in to vote for artworks.');
      navigate('/login', { state: { from: location } });
      return;
    }

    setBusy(true);
    try {
      const result = await toggleArtworkVote({
        artworkId,
        userId: user.uid,
        voterName: userProfile?.displayName || user.displayName || 'An artist',
        artworkTitle,
        artistId,
      });

      const nextVoted = Boolean(result?.voted);
      const nextCount =
        typeof result?.voteCount === 'number'
          ? result.voteCount
          : Math.max(0, voteCount + (nextVoted ? 1 : -1));

      setVoted(nextVoted);
      setVoteCount(nextCount);

      if (nextVoted) {
        awardUserXp(user.uid, 'VOTE').catch(() => {});
        toast.success('Vote added! (+5 XP)');
      } else {
        toast.info('Vote removed.');
      }

      if (onVoteChange) {
        onVoteChange({ voted: nextVoted, voteCount: nextCount });
      }
    } catch (err) {
      console.error('Vote toggle error:', err);
      toast.error(err?.message || 'Could not update vote. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const sizeClasses =
    size === 'sm'
      ? 'px-3 py-1.5 text-xs gap-1.5'
      : 'px-4 py-2 text-sm gap-2';

  return (
    <button
      type="button"
      disabled={busy || checking}
      onClick={handleToggleVote}
      className={`inline-flex items-center justify-center rounded-full font-semibold transition-all duration-200 disabled:opacity-60 ${sizeClasses} ${
        voted
          ? 'border border-accent-violet/60 bg-accent-violet/20 text-white shadow-glow'
          : 'border border-white/15 bg-white/5 text-ink-secondary hover:border-accent-violet/50 hover:bg-white/10 hover:text-white'
      }`}
      aria-pressed={voted}
      aria-label={voted ? 'Remove vote' : 'Vote for artwork'}
    >
      {busy ? (
        <Loader2 className="h-4 w-4 animate-spin text-accent-violet" />
      ) : (
        <Heart
          className={`h-4 w-4 transition-transform ${
            voted ? 'scale-110 fill-accent-violet text-accent-violet' : 'text-ink-secondary'
          }`}
        />
      )}
      <span>{voteCount}</span>
      <span className="hidden sm:inline">{voted ? 'Voted' : 'Vote'}</span>
    </button>
  );
}