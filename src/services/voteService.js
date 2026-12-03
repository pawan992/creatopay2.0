import { doc, getDoc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { ARTWORK_STATUS } from '../constants/appConfig';
import { createNotification, NOTIFICATION_TYPES } from './notificationService';

export async function hasUserVoted(userId, artworkId) {
  if (!userId || !artworkId) return false;
  const voteDocId = `${userId}_${artworkId}`;
  const voteRef = doc(db, 'votes', voteDocId);
  const snap = await getDoc(voteRef);
  return snap.exists();
}

export async function toggleArtworkVote(artworkId) {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('You must be logged in to vote.');
  }
  if (!artworkId || typeof artworkId !== 'string') {
    throw new Error('Invalid artwork selected.');
  }

  const uid = currentUser.uid;
  const voteDocId = `${uid}_${artworkId}`;
  const artworkRef = doc(db, 'artworks', artworkId);
  const voteRef = doc(db, 'votes', voteDocId);

  const txResult = await runTransaction(db, async (tx) => {
    const [artworkSnap, voteSnap] = await Promise.all([
      tx.get(artworkRef),
      tx.get(voteRef),
    ]);

    if (!artworkSnap.exists()) {
      throw new Error('Artwork not found.');
    }

    const artwork = artworkSnap.data();
    if (artwork.status !== ARTWORK_STATUS.APPROVED) {
      throw new Error('Only approved artworks can receive votes.');
    }

    const currentCount = typeof artwork.voteCount === 'number' ? artwork.voteCount : 0;

    if (voteSnap.exists()) {
      const nextCount = Math.max(0, currentCount - 1);
      tx.delete(voteRef);
      tx.update(artworkRef, {
        voteCount: nextCount,
        updatedAt: serverTimestamp(),
      });
      return {
        voted: false,
        voteCount: nextCount,
        artistId: artwork.artistId,
        artworkTitle: artwork.title,
      };
    }

    const nextCount = currentCount + 1;
    tx.set(voteRef, {
      voteId: voteDocId,
      userId: uid,
      artworkId,
      createdAt: serverTimestamp(),
    });
    tx.update(artworkRef, {
      voteCount: nextCount,
      updatedAt: serverTimestamp(),
    });

    return {
      voted: true,
      voteCount: nextCount,
      artistId: artwork.artistId,
      artworkTitle: artwork.title,
    };
  });

  // Notify the artist when a new vote is received (skip self-votes)
  if (txResult.voted && txResult.artistId && txResult.artistId !== uid) {
    const voterName = currentUser.displayName || 'A community member';
    createNotification({
      recipientId: txResult.artistId,
      actorId: uid,
      actorName: voterName,
      type: NOTIFICATION_TYPES.VOTE,
      title: 'New Vote on Your Artwork',
      message: `${voterName} voted for "${txResult.artworkTitle || 'your artwork'}".`,
      link: `/artwork/${artworkId}`,
    }).catch(() => {});
  }

  return { voted: txResult.voted, voteCount: txResult.voteCount };
}