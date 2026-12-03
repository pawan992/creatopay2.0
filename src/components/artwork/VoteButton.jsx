import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Heart, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { hasUserVoted, toggleArtworkVote } from '../../services/voteService';

export default function VoteButton({ artworkId, initialVoteCount = 0, disabled = false }) {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [voted, setVoted] = useState(false);
  const [voteCount, setVoteCount] = useState(initialVoteCount);
  const [checking, setChecking] = useState(Boolean(user));
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setVoteCount(initialVoteCount);
  }, [initialVoteCount]);

  useEffect(() => {
    let active = true;
    if (!user) {
      setVoted(false);
      setChecking(false);
      return;
    }

    setChecking(true);
    hasUserVoted(user.uid, artworkId)
      .then((result) => {
        if (active) setVoted(result);
      })
      .catch(() => {
        if (active) setVoted(false);
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    return () => {
      active = false;
    };
  }, [user, artworkId]);

  const handleVoteClick = async () => {
    if (!user) {
      toast.info('Please log in to vote for this artwork.');
      navigate('/login', { state: { from: location } });
      return;
    }

    setSubmitting(true);
    try {
      const result = await toggleArtworkVote(artworkId);
      setVoted(result.voted);
      setVoteCount(result.voteCount);
      toast.success(result.voted ? 'Vote recorded!' : 'Vote removed.');
    } catch (error) {
      toast.error(error?.message || 'Unable to process your vote right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleVoteClick}
      disabled={disabled || checking || submitting}
      className={`inline-flex items-center justify-center gap-2.5 rounded-xl px-5 py-2.5 text-sm font-semibold transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-60 ${
        voted
          ? 'border border-accent-violet bg-accent-violet text-white shadow-glow'
          : 'border border-surface-border bg-surface-elevated text-ink-primary hover:border-accent-violet hover:text-accent-violet'
      }`}
    >
      {submitting ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Heart className={`h-4 w-4 ${voted ? 'fill-current' : ''}`} />
      )}
      <span>{voted ? 'Voted' : 'Vote'}</span>
      <span className="rounded-md bg-black/25 px-2 py-0.5 text-xs">{voteCount}</span>
    </button>
  );
}