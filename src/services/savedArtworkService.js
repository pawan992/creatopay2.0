import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db } from '../config/firebase';

const savedCol = collection(db, 'savedArtworks');

export async function isArtworkSaved(userId, artworkId) {
  if (!userId || !artworkId) return false;
  const saveRef = doc(db, 'savedArtworks', `${userId}_${artworkId}`);
  const snap = await getDoc(saveRef);
  return snap.exists();
}

export async function toggleSaveArtwork(userId, artwork) {
  if (!userId) {
    throw new Error('Please log in to save artworks.');
  }
  if (!artwork?.id) {
    throw new Error('Invalid artwork selected.');
  }

  const saveId = `${userId}_${artwork.id}`;
  const saveRef = doc(db, 'savedArtworks', saveId);
  const existing = await getDoc(saveRef);

  if (existing.exists()) {
    await deleteDoc(saveRef);
    return { saved: false };
  }

  await setDoc(saveRef, {
    saveId,
    userId,
    artworkId: artwork.id,
    title: artwork.title || 'Untitled Artwork',
    imageUrl: artwork.imageUrl || '',
    artistId: artwork.artistId || '',
    artistName: artwork.artistName || 'Artist',
    category: artwork.category || 'Others',
    savedAt: serverTimestamp(),
  });

  return { saved: true };
}

export async function getSavedArtworks(userId) {
  if (!userId) return [];
  const q = query(
    savedCol,
    where('userId', '==', userId),
    orderBy('savedAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function removeSavedArtwork(userId, artworkId) {
  if (!userId || !artworkId) return;
  const saveRef = doc(db, 'savedArtworks', `${userId}_${artworkId}`);
  await deleteDoc(saveRef);
}