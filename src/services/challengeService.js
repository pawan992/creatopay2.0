import { collection, doc, getDoc, getDocs, limit, orderBy, query, where } from 'firebase/firestore';
import { db } from '../config/firebase';
import { CHALLENGE_STATUS } from '../constants/appConfig';

const challengesCol = collection(db, 'challenges');

export async function getFeaturedChallenge() {
  const q = query(
    challengesCol,
    where('status', '==', CHALLENGE_STATUS.ACTIVE),
    orderBy('endDate', 'asc'),
    limit(1)
  );
  const snapshot = await getDocs(q);
  if (snapshot.empty) return null;
  const first = snapshot.docs[0];
  return { id: first.id, ...first.data() };
}

export async function getAllChallenges() {
  const q = query(challengesCol, orderBy('createdAt', 'desc'));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function getActiveChallenges() {
  const q = query(
    challengesCol,
    where('status', '==', CHALLENGE_STATUS.ACTIVE),
    orderBy('endDate', 'asc')
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function getChallengeById(challengeId) {
  const ref = doc(db, 'challenges', challengeId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

export function isChallengeAcceptingEntries(challenge) {
  if (!challenge || challenge.status !== CHALLENGE_STATUS.ACTIVE) return false;
  const endDate = challenge.endDate?.toDate ? challenge.endDate.toDate() : new Date(challenge.endDate);
  return endDate.getTime() > Date.now();
}