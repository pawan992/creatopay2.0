import {
  collection,
  doc,
  getDocs,
  increment,
  orderBy,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { ARTWORK_STATUS, SUBMISSION_CATEGORIES } from '../constants/appConfig';
import { getArtistCertificates } from './certificateService';
import { getArtistCommissionInquiries } from './commissionService';

/**
 * Safely increments artwork viewCount once per browser session per artwork.
 */
export async function recordArtworkView(artworkId) {
  if (!artworkId || typeof window === 'undefined') return;
  const sessionKey = `sketch_viewed_${artworkId}`;

  try {
    if (window.sessionStorage.getItem(sessionKey)) return;
    window.sessionStorage.setItem(sessionKey, '1');
    await updateDoc(doc(db, 'artworks', artworkId), {
      viewCount: increment(1),
    });
  } catch {
    // Non-critical telemetry; never interrupt viewing experience
  }
}

export async function getCreatorStudioAnalytics(artistId) {
  if (!artistId) return null;

  const artworksQuery = query(
    collection(db, 'artworks'),
    where('artistId', '==', artistId),
    orderBy('createdAt', 'desc')
  );

  const [artworksSnap, certificates, inquiries] = await Promise.all([
    getDocs(artworksQuery),
    getArtistCertificates(artistId).catch(() => []),
    getArtistCommissionInquiries(artistId, 50).catch(() => []),
  ]);

  const allArtworks = artworksSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const approvedArtworks = allArtworks.filter((a) => a.status === ARTWORK_STATUS.APPROVED);
  const pendingArtworks = allArtworks.filter((a) => a.status === ARTWORK_STATUS.PENDING);
  const rejectedArtworks = allArtworks.filter((a) => a.status === ARTWORK_STATUS.REJECTED);

  const totalVotes = approvedArtworks.reduce((sum, a) => sum + (a.voteCount || 0), 0);
  const totalViews = approvedArtworks.reduce((sum, a) => sum + (a.viewCount || 0), 0);
  const challengeEntries = approvedArtworks.filter((a) => Boolean(a.challengeId));
  const openInquiries = inquiries.filter((i) => i.status === 'new').length;

  // Category performance breakdown
  const categoryStats = SUBMISSION_CATEGORIES.map((category) => {
    const items = approvedArtworks.filter((a) => a.category === category);
    const votes = items.reduce((sum, a) => sum + (a.voteCount || 0), 0);
    const views = items.reduce((sum, a) => sum + (a.viewCount || 0), 0);
    return {
      category,
      count: items.length,
      votes,
      views,
    };
  }).filter((row) => row.count > 0);

  // Top artworks ranked by votes then views
  const topArtworks = [...approvedArtworks]
    .sort((a, b) => {
      const voteDiff = (b.voteCount || 0) - (a.voteCount || 0);
      if (voteDiff !== 0) return voteDiff;
      return (b.viewCount || 0) - (a.viewCount || 0);
    })
    .slice(0, 8);

  const avgVotesPerArtwork =
    approvedArtworks.length > 0
      ? Number((totalVotes / approvedArtworks.length).toFixed(1))
      : 0;

  return {
    summary: {
      totalSubmissions: allArtworks.length,
      approvedCount: approvedArtworks.length,
      pendingCount: pendingArtworks.length,
      rejectedCount: rejectedArtworks.length,
      totalVotes,
      totalViews,
      avgVotesPerArtwork,
      challengeEntriesCount: challengeEntries.length,
      certificatesCount: certificates.length,
      totalInquiries: inquiries.length,
      openInquiries,
    },
    categoryStats,
    topArtworks,
    challengeEntries,
    certificates,
    pendingArtworks,
  };
}