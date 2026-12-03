import { deleteDoc, doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { getMoreArtworksByArtist } from './artworkService';
import { createNotification, NOTIFICATION_TYPES } from './notificationService';

const spotlightRef = doc(db, 'siteConfig', 'spotlight');

export async function getArtistOfTheWeek() {
  const snap = await getDoc(spotlightRef);
  if (!snap.exists()) return null;
  const data = snap.data();
  if (!data?.artistId) return null;
  return { id: snap.id, ...data };
}

export async function setArtistOfTheWeek({ artist, note = '', featuredArtworkUrl = '' }) {
  if (!artist?.id && !artist?.uid) {
    throw new Error('Select a valid artist for the spotlight.');
  }

  const artistId = artist.uid || artist.id;
  const cleanNote = (note || '').trim();
  if (cleanNote.length < 10 || cleanNote.length > 300) {
    throw new Error('Curator spotlight note must be between 10 and 300 characters.');
  }

  let highlightImage = (featuredArtworkUrl || '').trim();
  if (!highlightImage) {
    const artistWorks = await getMoreArtworksByArtist(artistId, null, 1).catch(() => []);
    highlightImage = artistWorks[0]?.imageUrl || '';
  }

  const payload = {
    artistId,
    displayName: artist.displayName || 'Artist',
    username: artist.username || '',
    photoURL: artist.photoURL || '',
    specialty: artist.specialty || '',
    bio: artist.bio || '',
    verified: Boolean(artist.verified),
    approvedArtworkCount: artist.approvedArtworkCount ?? 0,
    featuredArtworkUrl: highlightImage,
    note: cleanNote,
    updatedBy: auth.currentUser?.uid || 'admin',
    updatedAt: serverTimestamp(),
  };

  await setDoc(spotlightRef, payload);

  const portfolioLink = artist.username ? `/@${artist.username}` : `/artist/${artistId}`;
  createNotification({
    recipientId: artistId,
    actorId: auth.currentUser?.uid || 'admin',
    actorName: 'SketchStartup Curators',
    type: NOTIFICATION_TYPES.ARTIST_SPOTLIGHT,
    title: 'You Are Artist of the Week!',
    message: `Congratulations! Your portfolio is now featured in the Home Page Spotlight.`,
    link: portfolioLink,
  }).catch(() => {});

  return payload;
}

export async function clearArtistOfTheWeek() {
  await deleteDoc(spotlightRef);
}