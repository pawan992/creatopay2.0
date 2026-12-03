export const ARTWORK_CATEGORIES = [
  'All',
  'Sketches',
  'Paintings',
  'Digital Art',
  'Traditional Art',
  'Others',
];

export const SUBMISSION_CATEGORIES = ARTWORK_CATEGORIES.filter((c) => c !== 'All');

export const ARTWORK_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
};

export const CHALLENGE_STATUS = {
  UPCOMING: 'upcoming',
  ACTIVE: 'active',
  CLOSED: 'closed',
};

export const IMAGE_UPLOAD_CONFIG = {
  MAX_SIZE_BYTES: 5 * 1024 * 1024, // 5 MB
  ACCEPTED_TYPES: ['image/jpeg', 'image/png', 'image/webp'],
};