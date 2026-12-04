import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Loader2, UserCheck, UserMinus, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { checkIsFollowing, toggleFollowArtist } from '../../services/followService';

export default function FollowButton({
  artistId,
  artistName = 'this artist',
  onFollowChange,
  size = 'md', // 'sm' | 'md'
}) {
  const { user, userProfile } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [following, setFollowing] = useState(false);
  const [checking, setChecking] = useState(Boolean(user?.uid && artistId));
  const [busy, setBusy] = useState(false);
  const [hovered, setHovered] = useState(false);

  const isSelf = Boolean(user?.uid && artistId && user.uid === artistId);

  useEffect(() => {
    let active = true;
    if (!user?.uid || !artistId || user.uid === artistId) {
      setFollowing(false);
      setChecking(false);
      return;
    }

    setChecking(true);
    checkIsFollowing(user.uid, artistId)
      .then((res) => {
        if (active) setFollowing(res);
      })
      .catch(() => {
        if (active) setFollowing(false);
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    return () => {
      active = false;
    };
  }, [user?.uid, artistId]);

  if (!artistId || isSelf) return null;

  const handleToggle = async () => {
    if (!user) {
      toast.info('Log in to follow artists and build your Following feed.');
      navigate('/login', { state: { from: location } });
      return;
    }

    setBusy(true);
    try {
      const res = await toggleFollowArtist({
        followerId: user.uid,
        followerName: userProfile?.displayName || user.displayName || 'An artist',
        followerUsername: userProfile?.username || '',
        followingId: artistId,
      });

      setFollowing(res.following);
      if (onFollowChange) onFollowChange(res);

      toast.success(
        res.following
          ? `Following ${artistName}!`
          : `Unfollowed ${artistName}.`
      );
    } catch (err) {
      toast.error(err?.message || 'Could not update follow status.');
    } finally {
      setBusy(false);
    }
  };

  const sizeClass = size === 'sm' ? 'px-3.5 py-1.5 text-xs' : 'px-5 py-2 text-xs sm:text-sm';

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.96 }}
      disabled={busy || checking}
      onClick={handleToggle}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full font-semibold transition-all duration-200 disabled:opacity-50 ${sizeClass} ${
        following
          ? hovered
            ? 'border border-rose-500/50 bg-rose-500/15 text-rose-300'
            : 'border border-accent-violet/50 bg-accent-violet/15 text-purple-100'
          : 'btn-primary'
      }`}
    >
      {busy ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : following ? (
        hovered ? (
          <UserMinus className="h-3.5 w-3.5" />
        ) : (
          <UserCheck className="h-3.5 w-3.5 text-accent-violet" />
        )
      ) : (
        <UserPlus className="h-3.5 w-3.5" />
      )}
      <span>
        {busy
          ? 'Updating...'
          : following
          ? hovered
            ? 'Unfollow'
            : 'Following'
          : 'Follow'}
      </span>
    </motion.button>
  );
}