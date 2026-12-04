import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { createNotification, NOTIFICATION_TYPES } from './notificationService';

const followsCol = collection(db, 'follows');

export function buildFollowId(followerId, followingId) {
  return `${followerId}_${followingId}`;
}

export async function checkIsFollowing(followerId, followingId) {
  if (!followerId || !followingId || followerId === followingId) return false;
  const snap = await getDoc(doc(db, 'follows', buildFollowId(followerId, followingId)));
  return snap.exists();
}

export async function getFollowingIds(followerId, maxItems = 100) {
  if (!followerId) return [];
  const q = query(
    followsCol,
    where('followerId', '==', followerId),
    orderBy('createdAt', 'desc'),
    limit(maxItems)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data().followingId).filter(Boolean);
}

export async function toggleFollowArtist({
  followerId,
  followerName = 'An artist',
  followerUsername = '',
  followingId,
}) {
  if (!followerId) {
    throw new Error('Please log in to follow artists.');
  }
  if (!followingId || followerId === followingId) {
    throw new Error('You cannot follow your own profile.');
  }

  const followId = buildFollowId(followerId, followingId);
  const followRef = doc(db, 'follows', followId);
  const targetUserRef = doc(db, 'users', followingId);
  const followerUserRef = doc(db, 'users', followerId);

  const result = await runTransaction(db, async (tx) => {
    const [followSnap, targetSnap, followerSnap] = await Promise.all([
      tx.get(followRef),
      tx.get(targetUserRef),
      tx.get(followerUserRef),
    ]);

    if (!targetSnap.exists()) {
      throw new Error('Artist profile not found.');
    }

    const currentFollowerCount = Number(targetSnap.data().followerCount || 0);
    const currentFollowingCount = followerSnap.exists()
      ? Number(followerSnap.data().followingCount || 0)
      : 0;

    if (followSnap.exists()) {
      // Unfollow atomically
      const nextFollowerCount = Math.max(0, currentFollowerCount - 1);
      const nextFollowingCount = Math.max(0, currentFollowingCount - 1);

      tx.delete(followRef);
      tx.update(targetUserRef, { followerCount: nextFollowerCount });
      if (followerSnap.exists()) {
        tx.update(followerUserRef, { followingCount: nextFollowingCount });
      }

      return { following: false, followerCount: nextFollowerCount };
    }

    // Follow atomically
    const nextFollowerCount = currentFollowerCount + 1;
    const nextFollowingCount = currentFollowingCount + 1;

    tx.set(followRef, {
      followId,
      followerId,
      followingId,
      createdAt: serverTimestamp(),
    });
    tx.update(targetUserRef, { followerCount: nextFollowerCount });
    if (followerSnap.exists()) {
      tx.update(followerUserRef, { followingCount: nextFollowingCount });
    }

    return { following: true, followerCount: nextFollowerCount };
  });

  if (result.following) {
    const actorLink = followerUsername ? `/@${followerUsername}` : `/artist/${followerId}`;
    createNotification({
      recipientId: followingId,
      actorId: followerId,
      actorName: followerName,
      type: NOTIFICATION_TYPES.FOLLOW,
      title: 'New Follower!',
      message: `${followerName} started following your artist portfolio.`,
      link: actorLink,
    }).catch(() => {});
  }

  return result;
}