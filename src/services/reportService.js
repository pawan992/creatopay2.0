import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebase';

const reportsCol = collection(db, 'reports');

function validateReason(reason) {
  const cleanReason = String(reason || '').trim();
  if (cleanReason.length < 3 || cleanReason.length > 400) {
    throw new Error('Report reason must be between 3 and 400 characters.');
  }
  return cleanReason;
}

export async function submitArtworkReport({
  reporterId,
  artworkId,
  artworkTitle = 'Artwork',
  reason,
}) {
  if (!reporterId) {
    throw new Error('Please log in to submit a report.');
  }
  if (!artworkId) {
    throw new Error('Invalid artwork.');
  }

  const cleanReason = validateReason(reason);

  const docRef = await addDoc(reportsCol, {
    targetType: 'artwork',
    reporterId,
    artworkId,
    artworkTitle: String(artworkTitle || 'Artwork').slice(0, 120),
    reason: cleanReason,
    status: 'open',
    createdAt: serverTimestamp(),
  });

  return docRef.id;
}

export async function submitCommentReport({
  reporterId,
  artworkId,
  artworkTitle = 'Artwork',
  commentId,
  commentText = '',
  commentAuthorName = 'User',
  reason,
}) {
  if (!reporterId) {
    throw new Error('Please log in to report a comment.');
  }
  if (!artworkId || !commentId) {
    throw new Error('Invalid comment reference.');
  }

  const cleanReason = validateReason(reason);

  const docRef = await addDoc(reportsCol, {
    targetType: 'comment',
    reporterId,
    artworkId,
    artworkTitle: String(artworkTitle || 'Artwork').slice(0, 120),
    commentId,
    commentText: String(commentText || '').slice(0, 500),
    commentAuthorName: String(commentAuthorName || 'User').slice(0, 60),
    reason: cleanReason,
    status: 'open',
    createdAt: serverTimestamp(),
  });

  return docRef.id;
}