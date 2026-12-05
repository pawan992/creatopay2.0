import { useState } from 'react';
import { Award, CheckCircle2, Flame, Loader2, Sparkles, Zap } from 'lucide-react';
import {
  awardUserXp,
  getLocalDateKey,
  getXpLevelInfo,
  XP_REWARDS,
} from '../../services/gamificationService';
import { useToast } from '../../context/ToastContext';

export default function CreatorXpCard({
  artist,
  isOwnProfile = false,
  onXpUpdated,
}) {
  const toast = useToast();
  const [claiming, setClaiming] = useState(false);

  if (!artist) return null;

  const xpInfo = getXpLevelInfo(artist.xp || 0);
  const streakCount = Number(artist.streakCount || 0);
  const longestStreak = Number(artist.longestStreak || 0);
  const todayKey = getLocalDateKey();
  const checkedInToday = artist.lastActiveDate === todayKey;

  const handleDailyCheckIn = async () => {
    if (!artist.uid || claiming || checkedInToday) return;
    setClaiming(true);
    try {
      const res = await awardUserXp(artist.uid, 'DAILY_CHECKIN');
      if (res?.alreadyClaimed) {
        toast.info('You already claimed today’s check-in bonus!');
      } else if (res) {
        toast.success(`+${XP_REWARDS.DAILY_CHECKIN} XP! ${res.streakCount}-day streak active 🔥`);
        if (onXpUpdated) onXpUpdated(res);
      }
    } catch (err) {
      console.error('Daily check-in error:', err);
      toast.error('Could not claim daily check-in right now.');
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div className="glass-panel mt-5 border-white/10 p-4 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {/* Left: Level & XP Progress */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-violet/40 bg-accent-violet/15 px-3 py-1 text-xs font-extrabold text-white">
              <Award className="h-3.5 w-3.5 text-accent-gold" />
              Lv.{xpInfo.current.level} &bull;{' '}
              <span className={xpInfo.current.color}>{xpInfo.current.title}</span>
            </span>

            <span className="inline-flex items-center gap-1 text-xs font-bold text-ink-secondary">
              <Zap className="h-3.5 w-3.5 text-accent-gold" />
              {xpInfo.xp} XP
            </span>

            {xpInfo.next && (
              <span className="text-[11px] text-ink-muted">
                ({xpInfo.xpToNext} XP to {xpInfo.next.title})
              </span>
            )}
          </div>

          {/* XP Progress Bar */}
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className={`h-full rounded-full bg-gradient-to-r ${xpInfo.current.bar} transition-all duration-500`}
              style={{ width: `${Math.max(4, xpInfo.progressPct)}%` }}
            />
          </div>
        </div>

        {/* Right: Flame Streak + Daily Check-In */}
        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2">
            <Flame
              className={`h-5 w-5 ${
                streakCount > 0 ? 'text-amber-400' : 'text-ink-muted'
              }`}
            />
            <div>
              <p className="text-xs font-extrabold text-white">
                {streakCount} {streakCount === 1 ? 'Day' : 'Days'} Streak
              </p>
              <p className="text-[10px] text-ink-secondary">Best: {longestStreak}d</p>
            </div>
          </div>

          {isOwnProfile && (
            <button
              type="button"
              disabled={claiming || checkedInToday}
              onClick={handleDailyCheckIn}
              className={`py-2 text-xs font-bold ${
                checkedInToday
                  ? 'inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-4 text-emerald-300'
                  : 'btn-gold'
              }`}
            >
              {claiming ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Claiming...
                </>
              ) : checkedInToday ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Checked In
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  Daily +{XP_REWARDS.DAILY_CHECKIN} XP
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}