import { doc, runTransaction } from 'firebase/firestore';
import { db } from '../config/firebase';

export const XP_REWARDS = {
  DAILY_CHECKIN: 15,
  VOTE: 5,
  ARENA_BATTLE: 5,
  COMMENT: 10,
  ARTWORK_SUBMIT: 35,
};

export const CREATOR_LEVELS = [
  { level: 1, title: 'Sketcher', minXp: 0, color: 'text-sky-300', bar: 'from-sky-400 to-indigo-500' },
  { level: 2, title: 'Line Artist', minXp: 100, color: 'text-emerald-300', bar: 'from-emerald-400 to-teal-500' },
  { level: 3, title: 'Studio Pro', minXp: 300, color: 'text-accent-violet', bar: 'from-[#7C3AED] to-[#C084FC]' },
  { level: 4, title: 'Master Illustrator', minXp: 700, color: 'text-accent-gold', bar: 'from-[#F5C451] to-[#F59E0B]' },
  { level: 5, title: 'Art Legend', minXp: 1500, color: 'text-rose-300', bar: 'from-[#F5C451] via-[#EC4899] to-[#8B5CF6]' },
];

export function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayDateKey() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getLocalDateKey(d);
}

/**
 * Returns current level, next level threshold, and progress %
 */
export function getXpLevelInfo(rawXp = 0) {
  const xp = Math.max(0, Number(rawXp) || 0);
  let current = CREATOR_LEVELS[0];
  let next = CREATOR_LEVELS[1] || null;

  for (let i = 0; i < CREATOR_LEVELS.length; i += 1) {
    if (xp >= CREATOR_LEVELS[i].minXp) {
      current = CREATOR_LEVELS[i];
      next = CREATOR_LEVELS[i + 1] || null;
    }
  }

  if (!next) {
    return {
      xp,
      current,
      next: null,
      progressPct: 100,
      xpToNext: 0,
    };
  }

  const span = next.minXp - current.minXp;
  const gainedInTier = xp - current.minXp;
  const progressPct = Math.min(100, Math.max(0, Math.round((gainedInTier / span) * 100)));

  return {
    xp,
    current,
    next,
    progressPct,
    xpToNext: Math.max(0, next.minXp - xp),
  };
}

/**
 * Atomically awards XP and updates daily Flame Streak for the logged-in user.
 * If isDailyCheckin = true and user already checked in today, returns alreadyClaimed: true.
 */
export async function awardUserXp(uid, actionKey = 'VOTE') {
  if (!uid) return null;

  const amount = XP_REWARDS[actionKey] || 5;
  const isDailyCheckin = actionKey === 'DAILY_CHECKIN';
  const today = getLocalDateKey();
  const yesterday = getYesterdayDateKey();
  const userRef = doc(db, 'users', uid);

  return runTransaction(db, async (tx) => {
    const snap = await tx.get(userRef);
    if (!snap.exists()) return null;

    const data = snap.data();
    const currentXp = Number(data.xp || 0);
    const currentStreak = Number(data.streakCount || 0);
    const longestStreak = Number(data.longestStreak || 0);
    const lastActiveDate = String(data.lastActiveDate || '');

    if (isDailyCheckin && lastActiveDate === today) {
      return {
        alreadyClaimed: true,
        xp: currentXp,
        streakCount: currentStreak,
        longestStreak,
        lastActiveDate,
        gainedXp: 0,
      };
    }

    let nextStreak = currentStreak;
    if (lastActiveDate === today) {
      nextStreak = Math.max(1, currentStreak);
    } else if (lastActiveDate === yesterday) {
      nextStreak = currentStreak + 1;
    } else {
      nextStreak = 1;
    }

    const nextLongest = Math.max(longestStreak, nextStreak);
    const nextXp = currentXp + amount;

    tx.update(userRef, {
      xp: nextXp,
      streakCount: nextStreak,
      longestStreak: nextLongest,
      lastActiveDate: today,
    });

    return {
      alreadyClaimed: false,
      xp: nextXp,
      streakCount: nextStreak,
      longestStreak: nextLongest,
      lastActiveDate: today,
      gainedXp: amount,
      streakIncreased: lastActiveDate !== today,
    };
  });
}