const { HttpsError } = require('firebase-functions/v2/https');
const { getFirestore } = require('firebase-admin/firestore');

async function requireAuthenticatedUser(request) {
  if (!request.auth || !request.auth.uid) {
    throw new HttpsError('unauthenticated', 'You must be logged in to perform this action.');
  }

  const uid = request.auth.uid;
  const db = getFirestore();
  const userSnap = await db.collection('users').doc(uid).get();

  if (userSnap.exists && userSnap.data().disabled === true) {
    throw new HttpsError('permission-denied', 'Your account has been disabled.');
  }

  return { uid, token: request.auth.token };
}

function requireAdmin(request) {
  if (!request.auth || !request.auth.uid) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }
  if (request.auth.token.admin !== true) {
    throw new HttpsError('permission-denied', 'Administrator privileges required.');
  }
  return request.auth.uid;
}

module.exports = {
  requireAuthenticatedUser,
  requireAdmin,
};