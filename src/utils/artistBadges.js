export function getArtistBadges(artist, approvedArtworks = []) {
  const badges = [];
  const approvedCount = approvedArtworks.length || artist?.approvedArtworkCount || 0;
  const totalVotes = approvedArtworks.reduce((sum, item) => sum + (item.voteCount || 0), 0);
  const hasChallengeEntry = approvedArtworks.some((item) => Boolean(item.challengeId));

  if (artist?.verified === true) {
    badges.push({
      id: 'verified',
      label: 'Verified Artist',
      description: 'Verified by the SketchStartup moderation team.',
      tone: 'gold',
      icon: 'verified',
    });
  }

  if (totalVotes >= 100) {
    badges.push({
      id: 'crowd_favourite',
      label: 'Crowd Favourite',
      description: 'Earned 100+ verified community votes across approved artworks.',
      tone: 'gold',
      icon: 'award',
    });
  } else if (totalVotes >= 25) {
    badges.push({
      id: 'rising_talent',
      label: 'Rising Talent',
      description: 'Earned 25+ verified community votes.',
      tone: 'emerald',
      icon: 'flame',
    });
  }

  if (approvedCount >= 5) {
    badges.push({
      id: 'studio_regular',
      label: 'Prolific Creator',
      description: 'Published 5 or more approved artworks.',
      tone: 'violet',
      icon: 'layers',
    });
  } else if (approvedCount >= 1) {
    badges.push({
      id: 'published_artist',
      label: 'Published Artist',
      description: 'Has approved artwork featured in the public gallery.',
      tone: 'violet',
      icon: 'sparkles',
    });
  }

  if (hasChallengeEntry) {
    badges.push({
      id: 'challenge_contender',
      label: 'Challenge Contender',
      description: 'Participated in an official SketchStartup creative challenge.',
      tone: 'sky',
      icon: 'trophy',
    });
  }

  return badges;
}