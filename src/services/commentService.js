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

export async function getArtworkComments(artworkId, maxItems = 100) {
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
  artwork,
  user,
  userProfile,
  text,
  parentId = null,
  replyToAuthorId = null,
  replyToAuthorName = '',
}) {
  if (!user?.uid) {
    throw new Error('Please log in to post a comment.');
  }
  if (!artwork?.id) {
    throw new Error('Invalid artwork.');
  }

  const cleanText = (text || '').trim();
  if (cleanText.length < 2 || cleanText.length > 500) {
    throw new Error('Comment must be between 2 and 500 characters.');
  }

  const authorName = userProfile?.displayName || user.displayName || 'Artist';
  const authorPhotoURL = userProfile?.photoURL || user.photoURL || '';
  const authorUsername = userProfile?.username || '';
  const cleanReplyAuthorName = (replyToAuthorName || '').trim().slice(0, 60);

  const payload = {
    artworkId: artwork.id,
    artworkTitle: artwork.title || 'Artwork',
    authorId: user.uid,
    authorName,
    authorPhotoURL,
    authorUsername,
    text: cleanText,
    parentId: parentId || null,
    replyToAuthorId: parentId ? replyToAuthorId || null : null,
    replyToAuthorName: parentId ? cleanReplyAuthorName : '',
    status: 'visible',
    createdAt: serverTimestamp(),
  };

  const docRef = await addDoc(commentsCol, payload);

  const snippet = cleanText.length > 90 ? `${cleanText.slice(0, 90)}...` : cleanText;

  if (parentId) {
    // 1. Notify the comment author being replied to
    if (replyToAuthorId && replyToAuthorId !== user.uid) {
      createNotification({
        recipientId: replyToAuthorId,
        actorId: user.uid,
        actorName: authorName,
        type: NOTIFICATION_TYPES.COMMENT_REPLY,
        title: `${authorName} replied to your comment`,
        message: `"${snippet}" on "${artwork.title || 'Artwork'}"`,
        link: `/artwork/${artwork.id}`,
      }).catch(() => {});
    }

    // 2. Also notify artwork owner if they are neither the replier nor the replied-to user
    if (
      artwork.artistId &&
      artwork.artistId !== user.uid &&
      artwork.artistId !== replyToAuthorId
    ) {
      createNotification({
        recipientId: artwork.artistId,
        actorId: user.uid,
        actorName: authorName,
        type: NOTIFICATION_TYPES.COMMENT,
        title: `New reply on "${artwork.title || 'your artwork'}"`,
        message: `${authorName}: "${snippet}"`,
        link: `/artwork/${artwork.id}`,
      }).catch(() => {});
    }
  } else if (artwork.artistId && artwork.artistId !== user.uid) {
    createNotification({
      recipientId: artwork.artistId,
      actorId: user.uid,
      actorName: authorName,
      type: NOTIFICATION_TYPES.COMMENT,
      title: `New comment on "${artwork.title || 'your artwork'}"`,
      message: `${authorName}: "${snippet}"`,
      link: `/artwork/${artwork.id}`,
    }).catch(() => {});
  }

  return {
    id: docRef.id,
    ...payload,
    createdAt: new Date(),
  };
}

export async function deleteArtworkComment(commentId) {
  if (!commentId) return;
  await deleteDoc(doc(db, 'comments', commentId));
}