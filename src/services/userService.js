import { updateProfile } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { uploadToCloudinary } from './cloudinaryService';

const usersCol = collection(db, 'users');

export async function getFeaturedArtists(maxItems = 6) {
  const q = query(
    usersCol,
    where('disabled', '==', false),
    where('approvedArtworkCount', '>', 0),
    orderBy('approvedArtworkCount', 'desc'),
    limit(maxItems)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function getUserProfileById(uid) {
  const docRef = doc(db, 'users', uid);
  const snap = await getDoc(docRef);
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

export async function uploadAvatarImage(uid, file) {
  const { imageUrl } = await uploadToCloudinary(file, {
    folder: `sketchstartup/avatars/${uid}`,
  });
  return imageUrl;
}

export async function updateArtistProfile(
  uid,
  {
    displayName,
    specialty = '',
    bio = '',
    location = '',
    websiteUrl = '',
    commissionsOpen = false,
    commissionRate = '',
    commissionNote = '',
    avatarFile,
    currentPhotoURL,
  }
) {
  const cleanName = displayName.trim();
  const cleanSpecialty = specialty.trim();
  const cleanBio = bio.trim();
  const cleanLocation = location.trim();
  const cleanRate = commissionRate.trim();
  const cleanNote = commissionNote.trim();
  let cleanWebsite = websiteUrl.trim();

  if (cleanName.length < 2 || cleanName.length > 50) {
    throw new Error('Display name must be between 2 and 50 characters.');
  }
  if (cleanSpecialty.length > 80) {
    throw new Error('Specialty / headline must be 80 characters or fewer.');
  }
  if (cleanBio.length > 400) {
    throw new Error('Bio must be 400 characters or fewer.');
  }
  if (cleanLocation.length > 80) {
    throw new Error('Location must be 80 characters or fewer.');
  }
  if (cleanRate.length > 60) {
    throw new Error('Starting commission rate must be 60 characters or fewer.');
  }
  if (cleanNote.length > 300) {
    throw new Error('Commission details note must be 300 characters or fewer.');
  }
  if (cleanWebsite) {
    if (!/^https?:\/\//i.test(cleanWebsite)) {
      cleanWebsite = `https://${cleanWebsite}`;
    }
    try {
      const parsed = new URL(cleanWebsite);
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        throw new Error('Invalid protocol');
      }
    } catch {
      throw new Error('Please enter a valid website or portfolio URL.');
    }
  }

  let photoURL = currentPhotoURL || '';
  if (avatarFile) {
    photoURL = await uploadAvatarImage(uid, avatarFile);
  }

  const userRef = doc(db, 'users', uid);
  await updateDoc(userRef, {
    displayName: cleanName,
    specialty: cleanSpecialty,
    bio: cleanBio,
    location: cleanLocation,
    websiteUrl: cleanWebsite,
    commissionsOpen: Boolean(commissionsOpen),
    commissionRate: cleanRate,
    commissionNote: cleanNote,
    photoURL,
  });

  if (auth.currentUser && auth.currentUser.uid === uid) {
    await updateProfile(auth.currentUser, {
      displayName: cleanName,
      photoURL,
    });
  }

  return {
    displayName: cleanName,
    specialty: cleanSpecialty,
    bio: cleanBio,
    location: cleanLocation,
    websiteUrl: cleanWebsite,
    commissionsOpen: Boolean(commissionsOpen),
    commissionRate: cleanRate,
    commissionNote: cleanNote,
    photoURL,
  };
}