import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  startAfter,
  where,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { ARTWORK_STATUS, SUBMISSION_CATEGORIES } from '../constants/appConfig';
import { uploadToCloudinary, validateImageFile } from './cloudinaryService';
import { parseProcessVideoUrl } from '../utils/processVideo';

const artworksCol = collection(db, 'artworks');

export { validateImageFile };

function toMillis(timestamp) {
  if (!timestamp) return 0;
  if (typeof timestamp.toMillis === 'function') return timestamp.toMillis();
  return new Date(timestamp).getTime() || 0;
}

export function parseArtworkTags(rawInput) {
  if (!rawInput) return [];
  const rawList = Array.isArray(rawInput) ? rawInput : String(rawInput).split(/[,\s]+/);
  const unique = [];

  for (const item of rawList) {
    const cleaned = String(item)
      .trim()
      .replace(/^#+/, '')
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '')
      .replace(/^-+|-+$/g, '')
      .slice(0, 24);

    if (cleaned.length >= 2 && !unique.includes(cleaned)) {
      unique.push(cleaned);
    }
    if (unique.length >= 5) break;
  }

  return unique;
}

export async function getFeaturedArtworks(maxItems = 6) {
  const q = query(
    artworksCol,
    where('status', '==', ARTWORK_STATUS.APPROVED),
    orderBy('voteCount', 'desc'),
    orderBy('createdAt', 'desc'),
    limit(maxItems)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function getExploreArtworks({
  category = 'All',
  tag = '',
  sortBy = 'newest',
  pageSize = 12,
  lastVisible = null,
} = {}) {
  const constraints = [where('status', '==', ARTWORK_STATUS.APPROVED)];
  const cleanTag = parseArtworkTags(tag)[0] || '';

  if (cleanTag) {
    constraints.push(where('tags', 'array-contains', cleanTag));
  } else if (category && category !== 'All') {
    constraints.push(where('category', '==', category));
  }

  if (sortBy === 'most_voted') {
    constraints.push(orderBy('voteCount', 'desc'), orderBy('createdAt', 'desc'));
  } else {
    constraints.push(orderBy('createdAt', 'desc'));
  }

  if (lastVisible) {
    constraints.push(startAfter(lastVisible));
  }

  constraints.push(limit(pageSize));

  const q = query(artworksCol, ...constraints);
  const snapshot = await getDocs(q);

  return {
    items: snapshot.docs.map((d) => ({ id: d.id, ...d.data() })),
    lastVisible: snapshot.docs[snapshot.docs.length - 1] || null,
    hasMore: snapshot.docs.length === pageSize,
  };
}

export async function getFollowingFeedArtworks({
  followingIds = [],
  category = 'All',
  tag = '',
  sortBy = 'newest',
  maxItems = 36,
} = {}) {
  const uniqueIds = Array.from(new Set(followingIds.filter(Boolean)));
  if (uniqueIds.length === 0) return [];

  const chunks = [];
  for (let i = 0; i < uniqueIds.length; i += 10) {
    chunks.push(uniqueIds.slice(i, i + 10));
  }

  const chunkSnapshots = await Promise.all(
    chunks.map((chunk) =>
      getDocs(
        query(
          artworksCol,
          where('artistId', '==', chunk[0]),
          where('status', '==', ARTWORK_STATUS.APPROVED),
          orderBy('createdAt', 'desc'),
          limit(maxItems)
        )
      )
    )
  ).catch(() => []);

  // Use 'in' query across each 10-artist chunk
  const inSnapshots = await Promise.all(
    chunks.map((chunk) =>
      getDocs(
        query(
          artworksCol,
          where('artistId', 'in', chunk),
          where('status', '==', ARTWORK_STATUS.APPROVED),
          orderBy('createdAt', 'desc'),
          limit(maxItems)
        )
      )
    )
  );

  const mergedMap = new Map();
  (inSnapshots.length > 0 ? inSnapshots : chunkSnapshots).forEach((snap) => {
    snap.docs.forEach((d) => {
      if (!mergedMap.has(d.id)) {
        mergedMap.set(d.id, { id: d.id, ...d.data() });
      }
    });
  });

  let list = Array.from(mergedMap.values());
  const cleanTag = parseArtworkTags(tag)[0] || '';

  if (cleanTag) {
    list = list.filter((item) => Array.isArray(item.tags) && item.tags.includes(cleanTag));
  }
  if (category && category !== 'All') {
    list = list.filter((item) => item.category === category);
  }

  if (sortBy === 'most_voted') {
    list.sort((a, b) => {
      const voteDiff = (b.voteCount || 0) - (a.voteCount || 0);
      if (voteDiff !== 0) return voteDiff;
      return toMillis(b.createdAt) - toMillis(a.createdAt);
    });
  } else {
    list.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
  }

  return list.slice(0, maxItems);
}

export async function getArtworkById(artworkId) {
  const docRef = doc(db, 'artworks', artworkId);
  const snap = await getDoc(docRef);
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

export async function getArtworksByChallenge(challengeId, maxItems = 40) {
  const q = query(
    artworksCol,
    where('challengeId', '==', challengeId),
    where('status', '==', ARTWORK_STATUS.APPROVED),
    orderBy('voteCount', 'desc'),
    orderBy('createdAt', 'desc'),
    limit(maxItems)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function getArtworksByArtist(artistId, includeAllStatuses = false) {
  const constraints = [where('artistId', '==', artistId)];
  if (!includeAllStatuses) {
    constraints.push(where('status', '==', ARTWORK_STATUS.APPROVED));
  }
  constraints.push(orderBy('createdAt', 'desc'));

  const q = query(artworksCol, ...constraints);
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function getMoreArtworksByArtist(artistId, excludeArtworkId, maxItems = 3) {
  if (!artistId) return [];
  const q = query(
    artworksCol,
    where('artistId', '==', artistId),
    where('status', '==', ARTWORK_STATUS.APPROVED),
    orderBy('createdAt', 'desc'),
    limit(maxItems + 1)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((item) => item.id !== excludeArtworkId)
    .slice(0, maxItems);
}

export async function getSimilarArtworks(artwork, maxItems = 3) {
  if (!artwork?.category) return [];
  const q = query(
    artworksCol,
    where('status', '==', ARTWORK_STATUS.APPROVED),
    where('category', '==', artwork.category),
    orderBy('voteCount', 'desc'),
    orderBy('createdAt', 'desc'),
    limit(maxItems + 6)
  );
  const snapshot = await getDocs(q);
  const targetTags = new Set(Array.isArray(artwork.tags) ? artwork.tags : []);

  const candidates = snapshot.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((item) => item.id !== artwork.id);

  if (targetTags.size > 0) {
    candidates.sort((a, b) => {
      const aMatches = (a.tags || []).filter((t) => targetTags.has(t)).length;
      const bMatches = (b.tags || []).filter((t) => targetTags.has(t)).length;
      if (bMatches !== aMatches) return bMatches - aMatches;
      return (b.voteCount || 0) - (a.voteCount || 0);
    });
  }

  return candidates.slice(0, maxItems);
}

export async function createArtworkSubmission({
  user,
  userProfile,
  title,
  description,
  category,
  toolsUsed = '',
  tagsInput = '',
  processVideoUrl = '',
  file,
  wipFiles = [],
  challenge = null,
  onProgress,
}) {
  const cleanTitle = title.trim();
  const cleanDescription = description.trim();
  const cleanTools = toolsUsed.trim();
  const parsedTags = parseArtworkTags(tagsInput);
  const videoCheck = parseProcessVideoUrl(processVideoUrl);

  if (cleanTitle.length < 3 || cleanTitle.length > 100) {
    throw new Error('Title must be between 3 and 100 characters.');
  }
  if (cleanDescription.length < 10 || cleanDescription.length > 1200) {
    throw new Error('Description must be between 10 and 1200 characters.');
  }
  if (!SUBMISSION_CATEGORIES.includes(category)) {
    throw new Error('Please select a valid artwork category.');
  }
  if (cleanTools.length > 120) {
    throw new Error('Tools / medium used must be 120 characters or fewer.');
  }
  if (!videoCheck.valid) {
    throw new Error(videoCheck.error);
  }

  const validWipFiles = Array.isArray(wipFiles) ? wipFiles.slice(0, 2) : [];
  for (const wipFile of validWipFiles) {
    const wipErr = validateImageFile(wipFile);
    if (wipErr) {
      throw new Error(`Process photo error: ${wipErr}`);
    }
  }

  const hasWip = validWipFiles.length > 0;
  const mainWeight = hasWip ? 70 : 100;

  const { imageUrl, publicId } = await uploadToCloudinary(file, {
    folder: `sketchstartup/artworks/${user.uid}`,
    onProgress: (pct) => {
      if (onProgress) onProgress(Math.round((pct * mainWeight) / 100));
    },
  });

  const wipImages = [];
  const wipPublicIds = [];

  if (hasWip) {
    const perWipWeight = 30 / validWipFiles.length;
    for (let i = 0; i < validWipFiles.length; i += 1) {
      const basePct = 70 + i * perWipWeight;
      const uploaded = await uploadToCloudinary(validWipFiles[i], {
        folder: `sketchstartup/wip/${user.uid}`,
        onProgress: (pct) => {
          if (onProgress) {
            onProgress(Math.min(99, Math.round(basePct + (pct * perWipWeight) / 100)));
          }
        },
      });
      wipImages.push(uploaded.imageUrl);
      wipPublicIds.push(uploaded.publicId);
    }
  }

  if (onProgress) onProgress(100);

  const docRef = await addDoc(artworksCol, {
    artistId: user.uid,
    artistName: userProfile?.displayName || user.displayName || 'Artist',
    artistPhotoURL: userProfile?.photoURL || user.photoURL || '',
    title: cleanTitle,
    titleLower: cleanTitle.toLowerCase(),
    description: cleanDescription,
    category,
    toolsUsed: cleanTools,
    tags: parsedTags,
    processVideoUrl: videoCheck.url,
    imageUrl,
    imagePublicId: publicId,
    wipImages,
    wipPublicIds,
    challengeId: challenge ? challenge.id : null,
    challengeTitle: challenge ? challenge.title : null,
    status: ARTWORK_STATUS.PENDING,
    voteCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return {
    id: docRef.id,
    imageUrl,
    imagePublicId: publicId,
    wipImages,
    tags: parsedTags,
    processVideoUrl: videoCheck.url,
  };
}