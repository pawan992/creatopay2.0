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
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { createNotification, NOTIFICATION_TYPES } from './notificationService';

const inquiriesCol = collection(db, 'commissionInquiries');
const VALID_INQUIRY_STATUSES = ['new', 'replied', 'closed'];

export async function submitCommissionInquiry({
  artistId,
  artistUsername = '',
  senderUid,
  senderName,
  senderContact,
  budget,
  projectDetails,
}) {
  if (!senderUid) {
    throw new Error('Please log in to send a commission inquiry.');
  }
  if (!artistId || artistId === senderUid) {
    throw new Error('You cannot send a commission inquiry to yourself.');
  }

  const cleanName = (senderName || '').trim();
  const cleanContact = (senderContact || '').trim();
  const cleanBudget = (budget || '').trim();
  const cleanDetails = (projectDetails || '').trim();

  if (cleanName.length < 2 || cleanName.length > 60) {
    throw new Error('Your name must be between 2 and 60 characters.');
  }
  if (cleanContact.length < 5 || cleanContact.length > 120) {
    throw new Error('Please provide a valid email address or social handle for replies.');
  }
  if (cleanBudget.length < 2 || cleanBudget.length > 60) {
    throw new Error('Please enter an approximate budget range (e.g., ₹2,000 - ₹5,000 or $50).');
  }
  if (cleanDetails.length < 15 || cleanDetails.length > 1000) {
    throw new Error('Project details must be between 15 and 1000 characters.');
  }

  const docRef = await addDoc(inquiriesCol, {
    artistId,
    senderUid,
    senderName: cleanName,
    senderContact: cleanContact,
    budget: cleanBudget,
    projectDetails: cleanDetails,
    status: 'new',
    createdAt: serverTimestamp(),
  });

  const targetLink = artistUsername
    ? `/@${artistUsername}?tab=inquiries`
    : `/artist/${artistId}?tab=inquiries`;

  createNotification({
    recipientId: artistId,
    actorId: senderUid,
    actorName: cleanName,
    type: NOTIFICATION_TYPES.COMMISSION_INQUIRY,
    title: 'New Commission Inquiry!',
    message: `${cleanName} sent a commission request (Budget: ${cleanBudget}).`,
    link: targetLink,
  }).catch(() => {});

  return { id: docRef.id };
}

export async function getArtistCommissionInquiries(artistId, maxItems = 50) {
  if (!artistId) return [];
  const q = query(
    inquiriesCol,
    where('artistId', '==', artistId),
    orderBy('createdAt', 'desc'),
    limit(maxItems)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function getSentCommissionInquiries(senderUid, maxItems = 40) {
  if (!senderUid) return [];

  const q = query(
    collection(db, 'commissionInquiries'),
    where('senderUid', '==', senderUid),
    limit(maxItems)
  );

  const snap = await getDocs(q);
  const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

  // Sort newest first in JS (avoids Firestore composite index requirement)
  return list.sort((a, b) => {
    const aMs = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
    const bMs = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
    return bMs - aMs;
  });
}

export async function updateCommissionInquiryStatus(inquiryId, status) {
  if (!inquiryId || !VALID_INQUIRY_STATUSES.includes(status)) {
    throw new Error('Invalid inquiry status.');
  }
  await updateDoc(doc(db, 'commissionInquiries', inquiryId), {
    status,
  });
}

export async function deleteCommissionInquiry(inquiryId) {
  if (!inquiryId) return;
  await deleteDoc(doc(db, 'commissionInquiries', inquiryId));
}