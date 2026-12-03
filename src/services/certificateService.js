import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { ARTWORK_STATUS, CHALLENGE_STATUS } from '../constants/appConfig';
import { NOTIFICATION_TYPES } from './notificationService';

const certificatesCol = collection(db, 'certificates');
const notificationsCol = collection(db, 'notifications');

function toMillis(timestamp) {
  if (!timestamp) return Number.MAX_SAFE_INTEGER;
  if (typeof timestamp.toMillis === 'function') return timestamp.toMillis();
  return new Date(timestamp).getTime() || Number.MAX_SAFE_INTEGER;
}

export function buildCertificateId(challengeId, artworkId, year = new Date().getFullYear()) {
  const chPart = String(challengeId || '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 4)
    .toUpperCase()
    .padEnd(4, 'X');
  const artPart = String(artworkId || '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 6)
    .toUpperCase()
    .padEnd(6, 'X');
  return `SKETCH-${year}-${chPart}-${artPart}`;
}

export function getAwardMeta(rank) {
  if (rank === 1) {
    return {
      tier: 'winner_1',
      awardTitle: '1st Place Winner',
      subtitle: 'Awarded for securing the #1 top-voted entry in this official SketchStartup challenge.',
    };
  }
  if (rank === 2) {
    return {
      tier: 'winner_2',
      awardTitle: '2nd Place Winner',
      subtitle: 'Awarded for securing the #2 top-voted entry in this official SketchStartup challenge.',
    };
  }
  if (rank === 3) {
    return {
      tier: 'winner_3',
      awardTitle: '3rd Place Winner',
      subtitle: 'Awarded for securing the #3 top-voted entry in this official SketchStartup challenge.',
    };
  }
  return {
    tier: 'participant',
    awardTitle: 'Certificate of Participation',
    subtitle: 'Awarded for an approved original artwork submission in this official SketchStartup challenge.',
  };
}

export async function getCertificateById(certId) {
  const cleanId = String(certId || '').trim().toUpperCase();
  if (!cleanId) return null;
  const snap = await getDoc(doc(db, 'certificates', cleanId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

export async function getArtistCertificates(artistId) {
  if (!artistId) return [];
  const q = query(
    certificatesCol,
    where('artistId', '==', artistId),
    orderBy('issuedAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function getChallengeCertificates(challengeId) {
  if (!challengeId) return [];
  const q = query(
    certificatesCol,
    where('challengeId', '==', challengeId),
    orderBy('rank', 'asc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

/**
 * Admin-only batch issuance for a closed challenge.
 * Ranks all approved entries transparently (voteCount desc, earlier createdAt tie-breaker),
 * writes verifiable certificate docs, and notifies each recipient.
 */
export async function issueChallengeCertificatesAdmin(challenge) {
  if (!challenge?.id) {
    throw new Error('Invalid challenge selected.');
  }
  if (challenge.status !== CHALLENGE_STATUS.CLOSED) {
    throw new Error('Close the challenge first before issuing official certificates.');
  }

  const adminUid = auth.currentUser?.uid || 'admin';

  // Fetch all approved challenge entries
  const entriesQuery = query(
    collection(db, 'artworks'),
    where('challengeId', '==', challenge.id),
    where('status', '==', ARTWORK_STATUS.APPROVED),
    orderBy('voteCount', 'desc'),
    orderBy('createdAt', 'desc')
  );
  const entriesSnap = await getDocs(entriesQuery);

  if (entriesSnap.empty) {
    throw new Error('No approved entries found for this challenge.');
  }

  const rankedEntries = entriesSnap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => {
      const voteDiff = (b.voteCount || 0) - (a.voteCount || 0);
      if (voteDiff !== 0) return voteDiff;
      return toMillis(a.createdAt) - toMillis(b.createdAt);
    });

  // Check existing certs so we don't duplicate notifications if re-run
  const existingCerts = await getChallengeCertificates(challenge.id).catch(() => []);
  const existingIds = new Set(existingCerts.map((c) => c.id));

  const endDateObj = challenge.endDate?.toDate
    ? challenge.endDate.toDate()
    : new Date();
  const issueYear = endDateObj.getFullYear();

  const totalEntries = rankedEntries.length;
  const createdList = [];

  for (let i = 0; i < rankedEntries.length; i += 200) {
    const chunk = rankedEntries.slice(i, i + 200);
    const batch = writeBatch(db);

    chunk.forEach((entry, idx) => {
      const rank = i + idx + 1;
      const certId = buildCertificateId(challenge.id, entry.id, issueYear);
      const award = getAwardMeta(rank);

      const certData = {
        certId,
        challengeId: challenge.id,
        challengeTitle: challenge.title || 'SketchStartup Challenge',
        artworkId: entry.id,
        artworkTitle: entry.title || 'Untitled Artwork',
        artworkImageUrl: entry.imageUrl || '',
        category: entry.category || 'Others',
        artistId: entry.artistId,
        artistName: entry.artistName || 'Artist',
        rank,
        totalEntries,
        voteCount: entry.voteCount ?? 0,
        tier: award.tier,
        awardTitle: award.awardTitle,
        subtitle: award.subtitle,
        issuedBy: adminUid,
        issuedAt: serverTimestamp(),
      };

      batch.set(doc(db, 'certificates', certId), certData);
      createdList.push(certData);

      // Only send notification when newly issued
      if (!existingIds.has(certId) && entry.artistId) {
        const notifRef = doc(notificationsCol);
        batch.set(notifRef, {
          recipientId: entry.artistId,
          actorId: adminUid,
          actorName: 'SketchStartup Awards',
          type: NOTIFICATION_TYPES.CERTIFICATE_ISSUED,
          title: `Certificate Issued: ${award.awardTitle}`,
          message: `Your official verifiable certificate for "${challenge.title}" (Rank #${rank}) is ready to download and share!`,
          link: `/verify/${certId}`,
          read: false,
          createdAt: serverTimestamp(),
        });
      }
    });

    await batch.commit();
  }

  return {
    issuedCount: createdList.length,
    certificates: createdList,
  };
}