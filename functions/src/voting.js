const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { requireAuthenticatedUser } = require('./authGuard');

const toggleVote = onCall({ region: 'us-central1' }, async (request) => {
  const { uid } = await requireAuthenticatedUser(request);
  const artworkId = typeof request.data?.artworkId === 'string' ? request.data.artworkId.trim() : '';

  if (!artworkId) {
    throw new HttpsError('invalid-argument', 'A valid artworkId is required.');
  }

  const db = getFirestore();
  const artworkRef = db.collection('artworks').doc(artworkId);
  const voteDocId = `${uid}_${artworkId}`;
  const voteRef = db.collection('votes').doc(voteDocId);

  const result = await db.runTransaction(async (tx) => {
    const [artworkSnap, voteSnap] = await Promise.all([
      tx.get(artworkRef),
      tx.get(voteRef),
    ]);

    if (!artworkSnap.exists) {
      throw new HttpsError('not-found', 'Artwork not found.');
    }

    const artwork = artworkSnap.data();
    if (artwork.status !== 'approved') {
      throw new HttpsError('failed-precondition', 'Only approved artworks can receive votes.');
    }

    const currentCount = typeof artwork.voteCount === 'number' ? artwork.voteCount : 0;

    if (voteSnap.exists) {
      // Remove existing vote
      const nextCount = Math.max(0, currentCount - 1);
      tx.delete(voteRef);
      tx.update(artworkRef, {
        voteCount: nextCount,
        updatedAt: FieldValue.serverTimestamp(),
      });
      return { voted: false, voteCount: nextCount };
    }

    // Record new unique vote
    const nextCount = currentCount + 1;
    tx.set(voteRef, {
      voteId: voteDocId,
      userId: uid,
      artworkId,
      createdAt: FieldValue.serverTimestamp(),
    });
    tx.update(artworkRef, {
      voteCount: nextCount,
      updatedAt: FieldValue.serverTimestamp(),
    });

    return { voted: true, voteCount: nextCount };
  });

  return result;
});

module.exports = { toggleVote };