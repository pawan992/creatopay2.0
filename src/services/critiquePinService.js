import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { createNotification, NOTIFICATION_TYPES } from './notificationService';

const pinsCol = collection(db, 'critiquePins');

export async function getArtworkCritiquePins(artworkId, maxItems = 40) {
  if (!artworkId) return [];

  const q = query(
    pinsCol,
    where('artworkId', '==', artworkId),
    limit(maxItems)
  );

  const snap = await getDocs(q);
  const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

  // Sort oldest-to-newest in JS so no Firestore composite index is required
  return list.sort((a, b) => {
    const aMs = a.createdAt?.toMillis
      ? a.createdAt.toMillis()
      : a.createdAt instanceof Date
      ? a.createdAt.getTime()
      : 0;
    const bMs = b.createdAt?.toMillis
      ? b.createdAt.toMillis()
      : b.createdAt instanceof Date
      ? b.createdAt.getTime()
      : 0;
    return aMs - bMs;
  });
}

export async function addCritiquePin({ artwork, user, userProfile, x, y, note }) {
  if (!artwork?.id || !user?.uid) {
    throw new Error('Please log in to drop a critique pin.');
  }

  const cleanNote = String(note || '').trim();
  if (cleanNote.length < 3 || cleanNote.length > 240) {
    throw new Error('Pin note must be between 3 and 240 characters.');
  }

  const clampedX = Math.max(2, Math.min(98, Number(Number(x).toFixed(2))));
  const clampedY = Math.max(2, Math.min(98, Number(Number(y).toFixed(2))));

  const authorName = (userProfile?.displayName || user.displayName || 'Artist').slice(0, 60);
  const authorPhotoURL = userProfile?.photoURL || user.photoURL || '';
  const authorUsername = userProfile?.username || '';

  const payload = {
    artworkId: artwork.id,
    artistId: artwork.artistId || '',
    authorId: user.uid,
    authorName,
    authorPhotoURL,
    authorUsername,
    x: clampedX,
    y: clampedY,
    note: cleanNote,
    createdAt: serverTimestamp(),
  };

  const docRef = await addDoc(pinsCol, payload);

  // Notify artist (non-blocking)
  if (artwork.artistId && artwork.artistId !== user.uid) {
    createNotification({
      recipientId: artwork.artistId,
      actorId: user.uid,
      actorName: authorName,
      type: NOTIFICATION_TYPES.COMMENT,
      title: `${authorName} pinned critique on "${artwork.title}"`,
      message: cleanNote.slice(0, 140),
      link: `/artwork/${artwork.id}`,
    }).catch(() => {});
  }

  return {
    id: docRef.id,
    ...payload,
    createdAt: new Date(),
  };
}

export async function deleteCritiquePin(pinId) {
  if (!pinId) return;
  await deleteDoc(doc(db, 'critiquePins', pinId));
}