import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { ARTWORK_STATUS, CHALLENGE_STATUS } from '../constants/appConfig';
import {
  broadcastChallengeNotification,
  createNotification,
  NOTIFICATION_TYPES,
} from './notificationService';

const VALID_MODERATION_STATUSES = [
  ARTWORK_STATUS.APPROVED,
  ARTWORK_STATUS.REJECTED,
  ARTWORK_STATUS.PENDING,
];

const VALID_CHALLENGE_STATUSES = [
  CHALLENGE_STATUS.UPCOMING,
  CHALLENGE_STATUS.ACTIVE,
  CHALLENGE_STATUS.CLOSED,
];

export async function fetchAdminOverview() {
  const [
    totalUsersSnap,
    approvedArtworksSnap,
    pendingArtworksSnap,
    totalChallengesSnap,
    openReportsSnap,
  ] = await Promise.all([
    getCountFromServer(collection(db, 'users')),
    getCountFromServer(
      query(collection(db, 'artworks'), where('status', '==', ARTWORK_STATUS.APPROVED))
    ),
    getCountFromServer(
      query(collection(db, 'artworks'), where('status', '==', ARTWORK_STATUS.PENDING))
    ),
    getCountFromServer(collection(db, 'challenges')),
    getCountFromServer(query(collection(db, 'reports'), where('status', '==', 'open'))),
  ]);

  return {
    totalUsers: totalUsersSnap.data().count,
    approvedArtworks: approvedArtworksSnap.data().count,
    pendingSubmissions: pendingArtworksSnap.data().count,
    totalChallenges: totalChallengesSnap.data().count,
    openReports: openReportsSnap.data().count,
  };
}

export async function fetchArtworksByStatus(status = ARTWORK_STATUS.PENDING, maxItems = 60) {
  const q = query(
    collection(db, 'artworks'),
    where('status', '==', status),
    orderBy('createdAt', 'desc'),
    limit(maxItems)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function moderateArtworkStatus(artworkId, nextStatus) {
  if (!artworkId || !VALID_MODERATION_STATUSES.includes(nextStatus)) {
    throw new Error('Invalid moderation request.');
  }

  const artworkRef = doc(db, 'artworks', artworkId);

  const txResult = await runTransaction(db, async (tx) => {
    const artworkSnap = await tx.get(artworkRef);
    if (!artworkSnap.exists()) {
      throw new Error('Artwork not found.');
    }

    const artwork = artworkSnap.data();
    const prevStatus = artwork.status;

    if (prevStatus === nextStatus) {
      return { artworkId, status: nextStatus, prevStatus, artwork };
    }

    const wasApproved = prevStatus === ARTWORK_STATUS.APPROVED;
    const isNowApproved = nextStatus === ARTWORK_STATUS.APPROVED;
    const countDelta = isNowApproved && !wasApproved ? 1 : !isNowApproved && wasApproved ? -1 : 0;

    const artistRef = artwork.artistId ? doc(db, 'users', artwork.artistId) : null;
    const challengeRef = artwork.challengeId ? doc(db, 'challenges', artwork.challengeId) : null;

    const artistSnap = artistRef && countDelta !== 0 ? await tx.get(artistRef) : null;
    const challengeSnap = challengeRef && countDelta !== 0 ? await tx.get(challengeRef) : null;

    tx.update(artworkRef, {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });

    if (artistSnap && artistSnap.exists()) {
      const currentCount = artistSnap.data().approvedArtworkCount || 0;
      tx.update(artistRef, {
        approvedArtworkCount: Math.max(0, currentCount + countDelta),
      });
    }

    if (challengeSnap && challengeSnap.exists()) {
      const currentEntryCount = challengeSnap.data().entryCount || 0;
      tx.update(challengeRef, {
        entryCount: Math.max(0, currentEntryCount + countDelta),
        updatedAt: serverTimestamp(),
      });
    }

    return { artworkId, status: nextStatus, prevStatus, artwork };
  });

  if (txResult.prevStatus !== nextStatus && txResult.artwork?.artistId) {
    const titleText = txResult.artwork.title || 'your artwork';

    if (nextStatus === ARTWORK_STATUS.APPROVED) {
      createNotification({
        recipientId: txResult.artwork.artistId,
        actorId: auth.currentUser?.uid || 'admin',
        actorName: 'SketchStartup Moderation',
        type: NOTIFICATION_TYPES.ARTWORK_APPROVED,
        title: 'Artwork Approved!',
        message: `"${titleText}" has been approved and is now live in the public gallery.`,
        link: `/artwork/${artworkId}`,
      }).catch(() => {});
    } else if (nextStatus === ARTWORK_STATUS.REJECTED) {
      createNotification({
        recipientId: txResult.artwork.artistId,
        actorId: auth.currentUser?.uid || 'admin',
        actorName: 'SketchStartup Moderation',
        type: NOTIFICATION_TYPES.ARTWORK_REJECTED,
        title: 'Artwork Not Approved',
        message: `"${titleText}" was not approved during review. Check your profile submissions for status.`,
        link: `/artist/${txResult.artwork.artistId}`,
      }).catch(() => {});
    }
  }

  return { artworkId, status: nextStatus };
}

export async function deleteArtworkAdmin(artworkId) {
  if (!artworkId) {
    throw new Error('Invalid artwork ID.');
  }

  const artworkRef = doc(db, 'artworks', artworkId);

  await runTransaction(db, async (tx) => {
    const artworkSnap = await tx.get(artworkRef);
    if (!artworkSnap.exists()) {
      throw new Error('Artwork not found.');
    }

    const artwork = artworkSnap.data();
    const wasApproved = artwork.status === ARTWORK_STATUS.APPROVED;

    const artistRef = artwork.artistId ? doc(db, 'users', artwork.artistId) : null;
    const challengeRef = artwork.challengeId ? doc(db, 'challenges', artwork.challengeId) : null;

    const artistSnap = artistRef && wasApproved ? await tx.get(artistRef) : null;
    const challengeSnap = challengeRef && wasApproved ? await tx.get(challengeRef) : null;

    tx.delete(artworkRef);

    if (artistSnap && artistSnap.exists()) {
      const currentCount = artistSnap.data().approvedArtworkCount || 0;
      tx.update(artistRef, {
        approvedArtworkCount: Math.max(0, currentCount - 1),
      });
    }

    if (challengeSnap && challengeSnap.exists()) {
      const currentEntryCount = challengeSnap.data().entryCount || 0;
      tx.update(challengeRef, {
        entryCount: Math.max(0, currentEntryCount - 1),
        updatedAt: serverTimestamp(),
      });
    }
  });

  const [votesSnap, reportsSnap, commentsSnap] = await Promise.all([
    getDocs(query(collection(db, 'votes'), where('artworkId', '==', artworkId))),
    getDocs(query(collection(db, 'reports'), where('artworkId', '==', artworkId))),
    getDocs(query(collection(db, 'comments'), where('artworkId', '==', artworkId))),
  ]);

  const docsToDelete = [...votesSnap.docs, ...reportsSnap.docs, ...commentsSnap.docs];
  for (let i = 0; i < docsToDelete.length; i += 400) {
    const batch = writeBatch(db);
    docsToDelete.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }

  return { deleted: true, artworkId };
}

export async function fetchRecentCommentsAdmin(maxItems = 80) {
  const q = query(collection(db, 'comments'), orderBy('createdAt', 'desc'), limit(maxItems));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function deleteCommentAdmin(commentId) {
  if (!commentId) throw new Error('Invalid comment ID.');

  await deleteDoc(doc(db, 'comments', commentId));

  const linkedReports = await getDocs(
    query(collection(db, 'reports'), where('commentId', '==', commentId))
  );

  if (!linkedReports.empty) {
    const batch = writeBatch(db);
    linkedReports.docs.forEach((d) => {
      batch.update(d.ref, {
        status: 'resolved',
        resolvedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  }

  return { deleted: true, commentId };
}

function validateAndNormalizeChallenge(payload) {
  const title = (payload.title || '').trim();
  const description = (payload.description || '').trim();
  const rules = (payload.rules || '').trim();
  const coverImage = (payload.coverImage || '').trim();
  const status = payload.status || CHALLENGE_STATUS.UPCOMING;

  if (title.length < 3 || title.length > 120) {
    throw new Error('Challenge title must be between 3 and 120 characters.');
  }
  if (description.length < 10 || description.length > 2000) {
    throw new Error('Description must be between 10 and 2000 characters.');
  }
  if (!VALID_CHALLENGE_STATUSES.includes(status)) {
    throw new Error('Invalid challenge status.');
  }

  const startDateObj = new Date(payload.startDate);
  const endDateObj = new Date(payload.endDate);
  if (Number.isNaN(startDateObj.getTime()) || Number.isNaN(endDateObj.getTime())) {
    throw new Error('Please select valid start and deadline dates.');
  }
  if (endDateObj.getTime() <= startDateObj.getTime()) {
    throw new Error('Submission deadline must be after the start date.');
  }

  return {
    title,
    description,
    rules,
    coverImage,
    status,
    startDate: Timestamp.fromDate(startDateObj),
    endDate: Timestamp.fromDate(endDateObj),
  };
}

export async function createChallengeAdmin(payload) {
  const data = validateAndNormalizeChallenge(payload);
  const docRef = await addDoc(collection(db, 'challenges'), {
    ...data,
    entryCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  if (data.status === CHALLENGE_STATUS.ACTIVE || data.status === CHALLENGE_STATUS.UPCOMING) {
    broadcastChallengeNotification({
      challengeId: docRef.id,
      challengeTitle: data.title,
      status: data.status,
      isNew: true,
    }).catch(() => {});
  }

  return { id: docRef.id, title: data.title, status: data.status };
}

export async function updateChallengeAdmin(challengeId, payload) {
  if (!challengeId) throw new Error('Challenge ID is required.');
  const data = validateAndNormalizeChallenge(payload);

  const challengeRef = doc(db, 'challenges', challengeId);
  const prevSnap = await getDoc(challengeRef);
  const prevStatus = prevSnap.exists() ? prevSnap.data().status : null;

  await updateDoc(challengeRef, {
    ...data,
    updatedAt: serverTimestamp(),
  });

  if (
    prevStatus !== data.status &&
    (data.status === CHALLENGE_STATUS.ACTIVE || data.status === CHALLENGE_STATUS.CLOSED)
  ) {
    broadcastChallengeNotification({
      challengeId,
      challengeTitle: data.title,
      status: data.status,
      isNew: false,
    }).catch(() => {});
  }

  return { id: challengeId, title: data.title, status: data.status, updated: true };
}

export async function deleteChallengeAdmin(challengeId) {
  if (!challengeId) throw new Error('Challenge ID is required.');
  await deleteDoc(doc(db, 'challenges', challengeId));
  return { id: challengeId, deleted: true };
}

export async function fetchAllUsersAdmin(maxItems = 100) {
  const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(maxItems));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function toggleUserDisabledAdmin(uid, disabled) {
  if (!uid) throw new Error('User ID is required.');
  if (auth.currentUser && auth.currentUser.uid === uid) {
    throw new Error('You cannot disable your own admin account.');
  }

  await updateDoc(doc(db, 'users', uid), {
    disabled: Boolean(disabled),
  });
  return { uid, disabled: Boolean(disabled) };
}

export async function toggleUserVerifiedAdmin(uid, verified) {
  if (!uid) throw new Error('User ID is required.');

  await updateDoc(doc(db, 'users', uid), {
    verified: Boolean(verified),
  });
  return { uid, verified: Boolean(verified) };
}

export async function fetchReportsAdmin(maxItems = 60) {
  const q = query(collection(db, 'reports'), orderBy('createdAt', 'desc'), limit(maxItems));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function resolveReportAdmin(reportId, status) {
  if (!reportId || !['resolved', 'dismissed'].includes(status)) {
    throw new Error('Invalid report status.');
  }

  await updateDoc(doc(db, 'reports', reportId), {
    status,
    resolvedAt: serverTimestamp(),
  });
  return { reportId, status };
}