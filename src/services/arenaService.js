import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  where,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { ARTWORK_STATUS } from '../constants/appConfig';

const artworksCol = collection(db, 'artworks');

/**
 * Computes clean Arena win rate percentage (0 - 100)
 */
export function getArenaWinRate(artwork) {
  const wins = Number(artwork?.arenaWins || 0);
  const matches = Number(artwork?.arenaMatches || 0);
  if (matches <= 0) return 0;
  return Math.round((wins / matches) * 100);
}

/**
 * Fetches a pool of approved artworks for 1v1 Arena matchups.
 */
export async function getArenaPool({ category = 'All', maxItems = 60 } = {}) {
  const constraints = [where('status', '==', ARTWORK_STATUS.APPROVED)];
  if (category && category !== 'All') {
    constraints.push(where('category', '==', category));
  }
  constraints.push(orderBy('createdAt', 'desc'), limit(maxItems));

  const snap = await getDocs(query(artworksCol, ...constraints));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

/**
 * Picks 2 distinct artworks (preferring different artists & unseen pairs in this session).
 */
export function pickNextMatchup(pool = [], seenPairKeys = new Set()) {
  if (!Array.isArray(pool) || pool.length < 2) return null;

  const shuffled = [...pool].sort(() => Math.random() - 0.5);

  // First pass: different artists + unseen pair
  for (let i = 0; i < shuffled.length; i += 1) {
    for (let j = i + 1; j < shuffled.length; j += 1) {
      const a = shuffled[i];
      const b = shuffled[j];
      if (a.artistId === b.artistId) continue;

      const pairKey = [a.id, b.id].sort().join('__');
      if (!seenPairKeys.has(pairKey)) {
        return { left: a, right: b, pairKey };
      }
    }
  }

  // Fallback pass: any 2 distinct artworks
  const left = shuffled[0];
  const right = shuffled.find((item) => item.id !== left.id);
  if (!right) return null;

  const pairKey = [left.id, right.id].sort().join('__');
  return { left, right, pairKey };
}

/**
 * Atomically records a 1v1 Arena battle result:
 * - Winner: arenaWins + 1, arenaMatches + 1
 * - Opponent: arenaMatches + 1
 */
export async function recordArenaBattleResult({ winnerId, loserId }) {
  if (!winnerId || !loserId || winnerId === loserId) {
    throw new Error('Invalid battle matchup.');
  }

  const winnerRef = doc(db, 'artworks', winnerId);
  const loserRef = doc(db, 'artworks', loserId);

  return runTransaction(db, async (tx) => {
    const [winnerSnap, loserSnap] = await Promise.all([
      tx.get(winnerRef),
      tx.get(loserRef),
    ]);

    if (!winnerSnap.exists() || !loserSnap.exists()) {
      throw new Error('One of the artworks is no longer available.');
    }

    const wData = winnerSnap.data();
    const lData = loserSnap.data();

    const nextWinnerWins = Number(wData.arenaWins || 0) + 1;
    const nextWinnerMatches = Number(wData.arenaMatches || 0) + 1;
    const nextLoserWins = Number(lData.arenaWins || 0);
    const nextLoserMatches = Number(lData.arenaMatches || 0) + 1;

    tx.update(winnerRef, {
      arenaWins: nextWinnerWins,
      arenaMatches: nextWinnerMatches,
    });

    tx.update(loserRef, {
      arenaMatches: nextLoserMatches,
    });

    return {
      winner: {
        id: winnerId,
        arenaWins: nextWinnerWins,
        arenaMatches: nextWinnerMatches,
        winRate: Math.round((nextWinnerWins / nextWinnerMatches) * 100),
      },
      loser: {
        id: loserId,
        arenaWins: nextLoserWins,
        arenaMatches: nextLoserMatches,
        winRate: Math.round((nextLoserWins / nextLoserMatches) * 100),
      },
    };
  });
}

/**
 * Builds the Arena Champions leaderboard from the fetched pool.
 * Sorted by Arena Wins first, then Win Rate %.
 */
export function buildArenaChampions(pool = [], maxItems = 12) {
  return [...pool]
    .filter((item) => Number(item.arenaMatches || 0) > 0)
    .sort((a, b) => {
      const winDiff = Number(b.arenaWins || 0) - Number(a.arenaWins || 0);
      if (winDiff !== 0) return winDiff;
      return getArenaWinRate(b) - getArenaWinRate(a);
    })
    .slice(0, maxItems);
}