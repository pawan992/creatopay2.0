const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { getFirestore, FieldValue, Timestamp } = require('firebase-admin/firestore');
const { requireAdmin } = require('./authGuard');

const VALID_CHALLENGE_STATUSES = ['upcoming', 'active', 'closed'];

function parseAndValidateChallengePayload(data) {
  const title = typeof data?.title === 'string' ? data.title.trim() : '';
  const description = typeof data?.description === 'string' ? data.description.trim() : '';
  const rules = typeof data?.rules === 'string' ? data.rules.trim() : '';
  const coverImage = typeof data?.coverImage === 'string' ? data.coverImage.trim() : '';
  const status = typeof data?.status === 'string' ? data.status.trim() : 'upcoming';

  if (title.length < 3 || title.length > 120) {
    throw new HttpsError('invalid-argument', 'Challenge title must be between 3 and 120 characters.');
  }
  if (description.length < 10 || description.length > 2000) {
    throw new HttpsError('invalid-argument', 'Description must be between 10 and 2000 characters.');
  }
  if (!VALID_CHALLENGE_STATUSES.includes(status)) {
    throw new HttpsError('invalid-argument', 'Status must be upcoming, active, or closed.');
  }

  const startMs = Date.parse(data?.startDate);
  const endMs = Date.parse(data?.endDate);
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) {
    throw new HttpsError('invalid-argument', 'Valid startDate and endDate ISO strings are required.');
  }
  if (endMs <= startMs) {
    throw new HttpsError('invalid-argument', 'Submission deadline must be after the start date.');
  }

  return {
    title,
    description,
    rules,
    coverImage,
    status,
    startDate: Timestamp.fromMillis(startMs),
    endDate: Timestamp.fromMillis(endMs),
  };
}

const createChallenge = onCall({ region: 'us-central1' }, async (request) => {
  requireAdmin(request);
  const payload = parseAndValidateChallengePayload(request.data);

  const db = getFirestore();
  const docRef = await db.collection('challenges').add({
    ...payload,
    entryCount: 0,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  return { id: docRef.id };
});

const updateChallenge = onCall({ region: 'us-central1' }, async (request) => {
  requireAdmin(request);

  const challengeId =
    typeof request.data?.challengeId === 'string' ? request.data.challengeId.trim() : '';
  if (!challengeId) {
    throw new HttpsError('invalid-argument', 'Valid challengeId is required.');
  }

  const payload = parseAndValidateChallengePayload(request.data);
  const db = getFirestore();
  const challengeRef = db.collection('challenges').doc(challengeId);
  const snap = await challengeRef.get();

  if (!snap.exists) {
    throw new HttpsError('not-found', 'Challenge not found.');
  }

  await challengeRef.update({
    ...payload,
    updatedAt: FieldValue.serverTimestamp(),
  });

  return { id: challengeId, updated: true };
});

const deleteChallenge = onCall({ region: 'us-central1' }, async (request) => {
  requireAdmin(request);

  const challengeId =
    typeof request.data?.challengeId === 'string' ? request.data.challengeId.trim() : '';
  if (!challengeId) {
    throw new HttpsError('invalid-argument', 'Valid challengeId is required.');
  }

  const db = getFirestore();
  const challengeRef = db.collection('challenges').doc(challengeId);
  const snap = await challengeRef.get();

  if (!snap.exists) {
    throw new HttpsError('not-found', 'Challenge not found.');
  }

  await challengeRef.delete();
  return { id: challengeId, deleted: true };
});

module.exports = {
  createChallenge,
  updateChallenge,
  deleteChallenge,
};