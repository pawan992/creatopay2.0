import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { triggerBackgroundPush } from './pushService';

const notificationsCol = collection(db, 'notifications');

export const NOTIFICATION_TYPES = {
  VOTE: 'vote',
  COMMENT: 'comment',
  COMMENT_REPLY: 'comment_reply',
  FOLLOW: 'follow',
  ARTWORK_APPROVED: 'artwork_approved',
  ARTWORK_REJECTED: 'artwork_rejected',
  CHALLENGE_UPDATE: 'challenge_update',
  COMMISSION_INQUIRY: 'commission_inquiry',
  ARTIST_SPOTLIGHT: 'artist_spotlight',
  CERTIFICATE_ISSUED: 'certificate_issued',
};

const SELF_SKIP_TYPES = new Set([
  NOTIFICATION_TYPES.VOTE,
  NOTIFICATION_TYPES.COMMENT,
  NOTIFICATION_TYPES.COMMENT_REPLY,
  NOTIFICATION_TYPES.FOLLOW,
  NOTIFICATION_TYPES.COMMISSION_INQUIRY,
]);

export async function createNotification({
  recipientId,
  actorId = null,
  actorName = 'SketchStartup',
  type,
  title,
  message,
  link = '/',
}) {
  if (!recipientId || !type || !title || !message) return null;

  const resolvedActorId = actorId || auth.currentUser?.uid || 'system';
  if (SELF_SKIP_TYPES.has(type) && recipientId === resolvedActorId) {
    return null;
  }

  const cleanTitle = String(title).slice(0, 120);
  const cleanMessage = String(message).slice(0, 300);
  const cleanLink = String(link || '/').slice(0, 200);

  const docRef = await addDoc(notificationsCol, {
    recipientId,
    actorId: resolvedActorId,
    actorName: String(actorName || 'SketchStartup').slice(0, 60),
    type,
    title: cleanTitle,
    message: cleanMessage,
    link: cleanLink,
    read: false,
    createdAt: serverTimestamp(),
  });

  // Fire-and-forget background push + icon badge update via Netlify Function
  triggerBackgroundPush({
    recipientId,
    title: cleanTitle,
    message: cleanMessage,
    link: cleanLink,
    tag: `sketchstartup-${type}`,
  }).catch(() => {});

  return docRef.id;
}

export async function broadcastChallengeNotification({
  challengeId,
  challengeTitle,
  status,
  isNew = false,
}) {
  const adminUid = auth.currentUser?.uid;
  if (!adminUid || !challengeId || !challengeTitle) return;

  let title = 'Challenge Update';
  let message = `Updates are available for "${challengeTitle}".`;

  if (status === 'active') {
    title = isNew ? 'New Challenge Live!' : 'Challenge Now Open!';
    message = `"${challengeTitle}" is accepting submissions. Submit your artwork and compete on the leaderboard!`;
  } else if (status === 'closed') {
    title = 'Challenge Winners Announced';
    message = `"${challengeTitle}" has closed. Check the final leaderboard and official winners!`;
  } else if (status === 'upcoming') {
    title = 'Upcoming Challenge Announced';
    message = `Get ready! "${challengeTitle}" is coming soon to SketchStartup.`;
  }

  const usersQuery = query(
    collection(db, 'users'),
    where('disabled', '==', false),
    limit(150)
  );
  const usersSnap = await getDocs(usersQuery);

  const recipientIds = usersSnap.docs
    .map((d) => d.id)
    .filter((uid) => uid !== adminUid);

  if (recipientIds.length === 0) return;

  const link = `/challenges/${challengeId}`;

  for (let i = 0; i < recipientIds.length; i += 400) {
    const batch = writeBatch(db);
    recipientIds.slice(i, i + 400).forEach((recipientId) => {
      const notifRef = doc(notificationsCol);
      batch.set(notifRef, {
        recipientId,
        actorId: adminUid,
        actorName: 'SketchStartup',
        type: NOTIFICATION_TYPES.CHALLENGE_UPDATE,
        title,
        message,
        link,
        read: false,
        createdAt: serverTimestamp(),
      });
    });
    await batch.commit();
  }

  // Trigger background push in batches of 100 recipients
  for (let i = 0; i < recipientIds.length; i += 100) {
    triggerBackgroundPush({
      recipientIds: recipientIds.slice(i, i + 100),
      title,
      message,
      link,
      tag: `challenge-${challengeId}`,
    }).catch(() => {});
  }
}

export function subscribeToUserNotifications(userId, callback, maxItems = 40) {
  if (!userId) {
    callback([]);
    return () => {};
  }

  const q = query(
    notificationsCol,
    where('recipientId', '==', userId),
    orderBy('createdAt', 'desc'),
    limit(maxItems)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      callback(items);
    },
    (error) => {
      console.error('Notification listener error:', error);
      callback([]);
    }
  );
}

export async function markNotificationRead(notificationId) {
  if (!notificationId) return;
  await updateDoc(doc(db, 'notifications', notificationId), {
    read: true,
  });
}

export async function markAllNotificationsRead(notifications = []) {
  const unread = notifications.filter((n) => !n.read);
  if (unread.length === 0) return;

  for (let i = 0; i < unread.length; i += 400) {
    const batch = writeBatch(db);
    unread.slice(i, i + 400).forEach((n) => {
      batch.update(doc(db, 'notifications', n.id), { read: true });
    });
    await batch.commit();
  }
}

export async function deleteNotification(notificationId) {
  if (!notificationId) return;
  await deleteDoc(doc(db, 'notifications', notificationId));
}