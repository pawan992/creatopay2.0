import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../config/firebase';

const collectionsCol = collection(db, 'collections');

export async function getArtistCollections(artistId) {
  if (!artistId) return [];
  const q = query(
    collectionsCol,
    where('artistId', '==', artistId),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function createArtistCollection({
  artistId,
  title,
  description,
  artworkIds = [],
  coverImage = '',
}) {
  const cleanTitle = (title || '').trim();
  const cleanDesc = (description || '').trim();

  if (cleanTitle.length < 2 || cleanTitle.length > 60) {
    throw new Error('Collection title must be between 2 and 60 characters.');
  }
  if (cleanDesc.length > 250) {
    throw new Error('Collection description must be 250 characters or fewer.');
  }
  if (!Array.isArray(artworkIds) || artworkIds.length === 0) {
    throw new Error('Select at least one approved artwork for this collection.');
  }
  if (artworkIds.length > 30) {
    throw new Error('A collection can include at most 30 artworks.');
  }

  const docRef = await addDoc(collectionsCol, {
    artistId,
    title: cleanTitle,
    description: cleanDesc,
    artworkIds,
    coverImage: coverImage || '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return {
    id: docRef.id,
    artistId,
    title: cleanTitle,
    description: cleanDesc,
    artworkIds,
    coverImage: coverImage || '',
  };
}

export async function updateArtistCollection(
  collectionId,
  { title, description, artworkIds = [], coverImage = '' }
) {
  const cleanTitle = (title || '').trim();
  const cleanDesc = (description || '').trim();

  if (cleanTitle.length < 2 || cleanTitle.length > 60) {
    throw new Error('Collection title must be between 2 and 60 characters.');
  }
  if (cleanDesc.length > 250) {
    throw new Error('Collection description must be 250 characters or fewer.');
  }
  if (!Array.isArray(artworkIds) || artworkIds.length === 0) {
    throw new Error('Select at least one approved artwork for this collection.');
  }
  if (artworkIds.length > 30) {
    throw new Error('A collection can include at most 30 artworks.');
  }

  await updateDoc(doc(db, 'collections', collectionId), {
    title: cleanTitle,
    description: cleanDesc,
    artworkIds,
    coverImage: coverImage || '',
    updatedAt: serverTimestamp(),
  });

  return {
    id: collectionId,
    title: cleanTitle,
    description: cleanDesc,
    artworkIds,
    coverImage: coverImage || '',
  };
}

export async function deleteArtistCollection(collectionId) {
  if (!collectionId) throw new Error('Invalid collection ID.');
  await deleteDoc(doc(db, 'collections', collectionId));
}