import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { createNotification, NOTIFICATION_TYPES } from './notificationService';

const commentsCol = collection(db, 'comments');
const reportsCol = collection(db, 'reports');

export async function getArtworkComments(artworkId, maxItems = 60) {
  if (!artworkId) return [];
  const q = query(
    commentsCol,
    where('artworkId', '==', artworkId),
    where('status', '==', 'visible'),
    orderBy('createdAt', 'desc'),
    limit(maxItems)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function addArtworkComment({
  artworkId,
  artworkTitle,
  artworkArtistId,
  user,
  userProfile,
  text,
}) {
  if (!user?.uid) {
    throw new Error('You must be logged in to post a comment.');
  }

  const cleanText = (text || '').trim();
  if (cleanText.length < 2 || cleanText.length > 500) {
    throw new Error('Comment must be between 2 and 500 characters.');
  }

  const authorName = userProfile?.displayName || user.displayName || 'Artist';
  const authorPhotoURL = userProfile?.photoURL || user.photoURL || '';

  const docRef = await addDoc(commentsCol, {
    artworkId,
    artworkTitle: artworkTitle || 'Untitled Artwork',
    authorId: user.uid,
    authorName,
    authorPhotoURL,
    text: cleanText,
    status: 'visible',
    createdAt: serverTimestamp(),
  });

  // Notify artwork artist about new feedback (skip self-comments)
  if (artworkArtistId && artworkArtistId !== user.uid) {
    const snippet = cleanText.length > 90 ? `${cleanText.slice(0, 90)}...` : cleanText;
    createNotification({
      recipientId: artworkArtistId,
      actorId: user.uid,
      actorName: authorName,
      type: NOTIFICATION_TYPES.COMMENT,
      title: `New Comment on "${artworkTitle || 'Your Artwork'}"`,
      message: `${authorName}: "${snippet}"`,
      link: `/artwork/${artworkId}`,
    }).catch(() => {});
  }

  return {
    id: docRef.id,
    artworkId,
    artworkTitle: artworkTitle || 'Untitled Artwork',
    authorId: user.uid,
    authorName,
    authorPhotoURL,
    text: cleanText,
    status: 'visible',
    createdAt: new Date(),
  };
}

export async function deleteComment(commentId) {
  if (!commentId) throw new Error('Invalid comment ID.');
  await deleteDoc(doc(db, 'comments', commentId));
}

export async function reportComment({
  reporterId,
  artworkId,
  artworkTitle,
  commentId,
  commentText,
  commentAuthorName,
  reason,
}) {
  const cleanReason = (reason || '').trim();
  if (cleanReason.length < 3 || cleanReason.length > 400) {
    throw new Error('Please describe the issue (3 to 400 characters).');
  }

  await addDoc(reportsCol, {
    targetType: 'comment',
    reporterId,
    artworkId,
    artworkTitle: artworkTitle || 'Artwork',
    commentId,
    commentText: (commentText || '').slice(0, 300),
    commentAuthorName: commentAuthorName || 'User',
    reason: cleanReason,
    status: 'open',
    createdAt: serverTimestamp(),
    resolvedAt: null,
  });
}