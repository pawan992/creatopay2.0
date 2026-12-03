const UPLOAD_MARKER = '/image/upload/';

export function optimizeCloudinaryUrl(url, transformation) {
  if (!url || typeof url !== 'string') return '';
  if (!url.includes('res.cloudinary.com') || !url.includes(UPLOAD_MARKER)) {
    return url;
  }

  const [prefix, rest] = url.split(UPLOAD_MARKER);
  if (!rest) return url;

  // Avoid stacking transformations if f_auto is already injected
  if (rest.startsWith('f_auto') || rest.startsWith('q_auto')) {
    return url;
  }

  return `${prefix}${UPLOAD_MARKER}${transformation}/${rest}`;
}

export function getThumbnailUrl(url, width = 700) {
  return optimizeCloudinaryUrl(url, `f_auto,q_auto,w_${width},c_limit`);
}

export function getCardBannerUrl(url, width = 800) {
  return optimizeCloudinaryUrl(url, `f_auto,q_auto,w_${width},c_limit`);
}

export function getDetailUrl(url, width = 1400) {
  return optimizeCloudinaryUrl(url, `f_auto,q_auto:good,w_${width},c_limit`);
}

export function getAvatarUrl(url, size = 240) {
  return optimizeCloudinaryUrl(url, `f_auto,q_auto,w_${size},h_${size},c_fill,g_face`);
}

export function getTinyPaletteUrl(url) {
  return optimizeCloudinaryUrl(url, 'f_auto,q_auto:low,w_120,c_limit');
}