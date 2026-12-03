import { getTinyPaletteUrl } from './cloudinaryOptimize';

function rgbToHex(r, g, b) {
  const toHex = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function colorDistance(a, b) {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function getSaturation(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === 0) return 0;
  return (max - min) / max;
}

function isLightColor(r, g, b) {
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62;
}

function loadCorsPaletteImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load image for palette extraction.'));

    const tinyUrl = getTinyPaletteUrl(url);
    try {
      const parsed = new URL(tinyUrl);
      parsed.searchParams.set('palette_cors', '1');
      img.src = parsed.toString();
    } catch {
      img.src = tinyUrl;
    }
  });
}

export async function extractDominantColors(imageUrl, maxColors = 5) {
  if (!imageUrl) return [];

  const img = await loadCorsPaletteImage(imageUrl);

  const sampleSize = 64;
  const canvas = document.createElement('canvas');
  canvas.width = sampleSize;
  canvas.height = sampleSize;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, sampleSize, sampleSize);

  const { data } = ctx.getImageData(0, 0, sampleSize, sampleSize);
  const buckets = new Map();
  const step = 20;

  for (let i = 0; i < data.length; i += 4) {
    const alpha = data[i + 3];
    if (alpha < 180) continue;

    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const key = `${Math.floor(r / step)}_${Math.floor(g / step)}_${Math.floor(b / step)}`;
    const existing = buckets.get(key);
    if (existing) {
      existing.rSum += r;
      existing.gSum += g;
      existing.bSum += b;
      existing.count += 1;
    } else {
      buckets.set(key, { rSum: r, gSum: g, bSum: b, count: 1 });
    }
  }

  const candidates = Array.from(buckets.values()).map((bucket) => {
    const r = bucket.rSum / bucket.count;
    const g = bucket.gSum / bucket.count;
    const b = bucket.bSum / bucket.count;
    const saturation = getSaturation(r, g, b);
    // Mild saturation boost ensures key accent tones surface alongside neutral backgrounds
    const score = bucket.count * (1 + saturation * 0.85);
    return { r, g, b, count: bucket.count, score };
  });

  candidates.sort((a, b) => b.score - a.score);

  const picked = [];
  const minDistance = 46;

  for (const candidate of candidates) {
    if (picked.length >= maxColors) break;
    const tooClose = picked.some((item) => colorDistance(item, candidate) < minDistance);
    if (!tooClose) {
      picked.push(candidate);
    }
  }

  // Fallback for monochrome/charcoal art where shades are closer than minDistance
  if (picked.length < maxColors) {
    for (const candidate of candidates) {
      if (picked.length >= maxColors) break;
      const tooClose = picked.some((item) => colorDistance(item, candidate) < 20);
      if (!tooClose) {
        picked.push(candidate);
      }
    }
  }

  return picked.map((c) => ({
    hex: rgbToHex(c.r, c.g, c.b),
    isLight: isLightColor(c.r, c.g, c.b),
  }));
}