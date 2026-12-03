import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebase';

export async function submitArtworkReport({ reporterId, artworkId, artworkTitle, reason }) {
  const trimmedReason = reason.trim();
  if (!trimmedReason) {
    throw new Error('Please provide a reason for reporting this artwork.');
  }

  await addDoc(collection(db, 'reports'), {
    reporterId,
    artworkId,
    artworkTitle: artworkTitle || 'Untitled Artwork',
    reason: trimmedReason,
    status: 'open',
    createdAt: serverTimestamp(),
    resolvedAt: null,
  });
}