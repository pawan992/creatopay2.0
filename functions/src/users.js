const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');
const { requireAdmin } = require('./authGuard');

const setUserDisabledStatus = onCall({ region: 'us-central1' }, async (request) => {
  const adminUid = requireAdmin(request);

  const targetUid = typeof request.data?.uid === 'string' ? request.data.uid.trim() : '';
  const disabled = Boolean(request.data?.disabled);

  if (!targetUid) {
    throw new HttpsError('invalid-argument', 'A valid user uid is required.');
  }
  if (targetUid === adminUid) {
    throw new HttpsError('failed-precondition', 'You cannot disable your own admin account.');
  }

  const auth = getAuth();
  const db = getFirestore();

  await auth.updateUser(targetUid, { disabled });
  if (disabled) {
    await auth.revokeRefreshTokens(targetUid);
  }

  const userRef = db.collection('users').doc(targetUid);
  const snap = await userRef.get();
  if (snap.exists) {
    await userRef.update({ disabled });
  }

  return { uid: targetUid, disabled };
});

const getAdminOverview = onCall({ region: 'us-central1' }, async (request) => {
  requireAdmin(request);

  const db = getFirestore();

  const [
    totalUsersSnap,
    approvedArtworksSnap,
    pendingArtworksSnap,
    totalChallengesSnap,
    openReportsSnap,
  ] = await Promise.all([
    db.collection('users').count().get(),
    db.collection('artworks').where('status', '==', 'approved').count().get(),
    db.collection('artworks').where('status', '==', 'pending').count().get(),
    db.collection('challenges').count().get(),
    db.collection('reports').where('status', '==', 'open').count().get(),
  ]);

  return {
    totalUsers: totalUsersSnap.data().count,
    approvedArtworks: approvedArtworksSnap.data().count,
    pendingSubmissions: pendingArtworksSnap.data().count,
    totalChallenges: totalChallengesSnap.data().count,
    openReports: openReportsSnap.data().count,
  };
});

module.exports = {
  setUserDisabledStatus,
  getAdminOverview,
};