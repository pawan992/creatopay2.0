import {
  addDoc,
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { createNotification, NOTIFICATION_TYPES } from './notificationService';

/**
 * Subscribes to real-time messages inside a commission inquiry thread.
 * Returns the Firestore unsubscribe function.
 */
export function subscribeToCommissionMessages(inquiryId, onMessages, onError) {
  if (!inquiryId) return () => {};

  const messagesCol = collection(db, 'commissionInquiries', inquiryId, 'messages');
  const q = query(messagesCol, orderBy('createdAt', 'asc'), limit(150));

  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      onMessages(list);
    },
    (err) => {
      console.error('Commission chat listener error:', err);
      if (onError) onError(err);
    }
  );
}

/**
 * Sends a text and/or image message in a commission thread and notifies the other participant.
 */
export async function sendCommissionMessage({
  inquiry,
  senderUid,
  senderName,
  text = '',
  imageUrl = '',
}) {
  if (!inquiry?.id || !senderUid) {
    throw new Error('Missing inquiry or sender details.');
  }

  const cleanText = String(text || '').trim();
  const cleanImageUrl = String(imageUrl || '').trim();

  if (!cleanText && !cleanImageUrl) {
    throw new Error('Message must contain text or an image.');
  }

  if (cleanText.length > 1000) {
    throw new Error('Message must be 1000 characters or fewer.');
  }

  if (cleanImageUrl && !cleanImageUrl.startsWith('https://')) {
    throw new Error('Invalid image URL.');
  }

  const messagesCol = collection(db, 'commissionInquiries', inquiry.id, 'messages');
  const cleanSenderName = String(senderName || 'User').slice(0, 60);

  await addDoc(messagesCol, {
    senderUid,
    senderName: cleanSenderName,
    text: cleanText,
    imageUrl: cleanImageUrl,
    createdAt: serverTimestamp(),
  });

  // Notify the other participant (Artist <-> Client)
  const recipientId =
    senderUid === inquiry.artistId ? inquiry.senderUid : inquiry.artistId;

  if (recipientId && recipientId !== senderUid) {
    const previewMsg = cleanText
      ? cleanText.slice(0, 140)
      : 'Sent a reference / WIP image';

    createNotification({
      recipientId,
      actorId: senderUid,
      actorName: cleanSenderName,
      type: NOTIFICATION_TYPES.COMMISSION_INQUIRY,
      title: `New message from ${cleanSenderName}`,
      message: previewMsg,
      link:
        recipientId === inquiry.artistId
          ? `/artist/${inquiry.artistId}?tab=inquiries&view=received&chat=${inquiry.id}`
          : `/artist/${inquiry.senderUid}?tab=inquiries&view=sent&chat=${inquiry.id}`,
    }).catch(() => {});
  }
}