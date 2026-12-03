const crypto = require('crypto');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { requireAdmin } = require('./authGuard');

const VALID_MODERATION_STATUSES = ['approved', 'rejected', 'pending'];
const VALID_REPORT_STATUSES = ['resolved', 'dismissed'];

async function destroyCloudinaryImageIfConfigured(publicId) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!publicId || !cloudName || !apiKey || !apiSecret) {
    return;
  }

  try {
    const timestamp = Math.floor(Date.now() / 1000);
    const signaturePayload = `public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash('sha1').update(signaturePayload).digest('hex');

    const body = new URLSearchParams({
      public_id: publicId,
      timestamp: String(timestamp),
      api_key: apiKey,
      signature,
    });

    await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`, {
      method: 'POST',
      body,
    });
  } catch (err) {
    console.warn('Cloudinary cleanup warning:', err.message);
  }
}

const moderateArtwork = onCall({ region: 'us-central1' }, async (request) => {
  requireAdmin(request);

  const artworkId = typeof request.data?.artworkId === 'string' ? request.data.artworkId.trim() : '';
  const nextStatus = typeof request.data?.status === 'string' ? request.data.status.trim() : '';

  if (!artworkId || !VALID_MODERATION_STATUSES.includes(nextStatus)) {
    throw new HttpsError('invalid-argument', 'Valid artworkId and status (approved/rejected/pending) are required.');
  }

  const db = getFirestore();
  const artworkRef = db.collection('artworks').doc(artworkId);

  const updated = await db.runTransaction(async (tx) => {
    const artworkSnap = await tx.get(artworkRef);
    if (!artworkSnap.exists) {
      throw new HttpsError('not-found', 'Artwork not found.');
    }

    const artwork = artworkSnap.data();
    const prevStatus = artwork.status;

    if (prevStatus === nextStatus) {
      return { artworkId, status: nextStatus };
    }

    const wasApproved = prevStatus === 'approved';
    const isNowApproved = nextStatus === 'approved';
    const countDelta = isNowApproved && !wasApproved ? 1 : !isNowApproved && wasApproved ? -1 : 0;

    // Read related docs before any writes inside transaction
    const artistRef = artwork.artistId ? db.collection('users').doc(artwork.artistId) : null;
    const challengeRef = artwork.challengeId
      ? db.collection('challenges').doc(artwork.challengeId)
      : null;

    const artistSnap = artistRef && countDelta !== 0 ? await tx.get(artistRef) : null;
    const challengeSnap = challengeRef && countDelta !== 0 ? await tx.get(challengeRef) : null;

    tx.update(artworkRef, {
      status: nextStatus,
      updatedAt: FieldValue.serverTimestamp(),
    });

    if (artistSnap && artistSnap.exists) {
      const currentArtistCount = artistSnap.data().approvedArtworkCount || 0;
      tx.update(artistRef, {
        approvedArtworkCount: Math.max(0, currentArtistCount + countDelta),
      });
    }

    if (challengeSnap && challengeSnap.exists) {
      const currentEntryCount = challengeSnap.data().entryCount || 0;
      tx.update(challengeRef, {
        entryCount: Math.max(0, currentEntryCount + countDelta),
        updatedAt: FieldValue.serverTimestamp(),
      });
    }

    return { artworkId, status: nextStatus };
  });

  return updated;
});

const deleteArtwork = onCall({ region: 'us-central1' }, async (request) => {
  requireAdmin(request);

  const artworkId = typeof request.data?.artworkId === 'string' ? request.data.artworkId.trim() : '';
  if (!artworkId) {
    throw new HttpsError('invalid-argument', 'Valid artworkId is required.');
  }

  const db = getFirestore();
  const artworkRef = db.collection('artworks').doc(artworkId);

  const deletedMeta = await db.runTransaction(async (tx) => {
    const artworkSnap = await tx.get(artworkRef);
    if (!artworkSnap.exists) {
      throw new HttpsError('not-found', 'Artwork not found.');
    }

    const artwork = artworkSnap.data();
    const wasApproved = artwork.status === 'approved';

    const artistRef = artwork.artistId ? db.collection('users').doc(artwork.artistId) : null;
    const challengeRef = artwork.challengeId
      ? db.collection('challenges').doc(artwork.challengeId)
      : null;

    const artistSnap = artistRef && wasApproved ? await tx.get(artistRef) : null;
    const challengeSnap = challengeRef && wasApproved ? await tx.get(challengeRef) : null;

    tx.delete(artworkRef);

    if (artistSnap && artistSnap.exists) {
      const currentCount = artistSnap.data().approvedArtworkCount || 0;
      tx.update(artistRef, {
        approvedArtworkCount: Math.max(0, currentCount - 1),
      });
    }

    if (challengeSnap && challengeSnap.exists) {
      const currentEntryCount = challengeSnap.data().entryCount || 0;
      tx.update(challengeRef, {
        entryCount: Math.max(0, currentEntryCount - 1),
        updatedAt: FieldValue.serverTimestamp(),
      });
    }

    return { imagePublicId: artwork.imagePublicId || null };
  });

  // Clean up orphaned votes and open reports in batches
  const [votesSnap, reportsSnap] = await Promise.all([
    db.collection('votes').where('artworkId', '==', artworkId).get(),
    db.collection('reports').where('artworkId', '==', artworkId).get(),
  ]);

  const docsToDelete = [...votesSnap.docs, ...reportsSnap.docs];
  for (let i = 0; i < docsToDelete.length; i += 400) {
    const batch = db.batch();
    docsToDelete.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }

  if (deletedMeta.imagePublicId) {
    await destroyCloudinaryImageIfConfigured(deletedMeta.imagePublicId);
  }

  return { deleted: true, artworkId };
});

const resolveReport = onCall({ region: 'us-central1' }, async (request) => {
  requireAdmin(request);

  const reportId = typeof request.data?.reportId === 'string' ? request.data.reportId.trim() : '';
  const status = typeof request.data?.status === 'string' ? request.data.status.trim() : '';

  if (!reportId || !VALID_REPORT_STATUSES.includes(status)) {
    throw new HttpsError('invalid-argument', 'Valid reportId and status (resolved/dismissed) are required.');
  }

  const db = getFirestore();
  const reportRef = db.collection('reports').doc(reportId);
  const snap = await reportRef.get();

  if (!snap.exists) {
    throw new HttpsError('not-found', 'Report not found.');
  }

  await reportRef.update({
    status,
    resolvedAt: FieldValue.serverTimestamp(),
  });

  return { reportId, status };
});

module.exports = {
  moderateArtwork,
  deleteArtwork,
  resolveReport,
};