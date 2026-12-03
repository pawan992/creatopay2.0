function drawRoundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapLines(ctx, text, maxWidth, maxLines = 2) {
  const words = (text || '').trim().split(/\s+/);
  const lines = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    const lastIdx = maxLines - 1;
    let clipped = lines[lastIdx];
    while (clipped.length > 3 && ctx.measureText(`${clipped}...`).width > maxWidth) {
      clipped = clipped.slice(0, -1);
    }
    lines[lastIdx] = `${clipped}...`;
  }
  return lines;
}

function loadCorsImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load artwork image for export.'));

    try {
      const parsed = new URL(url);
      // Avoid stale non-CORS cached image in Chrome/Safari
      parsed.searchParams.set('story_export', '1');
      img.src = parsed.toString();
    } catch {
      img.src = url;
    }
  });
}

function getRankBadgeLabel(rank, isClosed) {
  if (!rank) return 'FEATURED ARTWORK';
  if (rank === 1) return isClosed ? 'OFFICIAL WINNER  •  1ST PLACE' : 'LEADERBOARD #1  •  1ST PLACE';
  if (rank === 2) return isClosed ? 'CHALLENGE WINNER  •  2ND PLACE' : 'LEADERBOARD #2  •  2ND PLACE';
  if (rank === 3) return isClosed ? 'CHALLENGE WINNER  •  3RD PLACE' : 'LEADERBOARD #3  •  3RD PLACE';
  return `CHALLENGE ENTRY  •  RANK #${rank}`;
}

export async function renderStoryCardCanvas({
  title = 'Untitled Artwork',
  artistName = 'Artist',
  artistUsername = '',
  imageUrl,
  category = '',
  voteCount = 0,
  challengeTitle = '',
  rank = null,
  isClosed = false,
  theme = 'violet', // 'violet' | 'gold'
}) {
  const WIDTH = 1080;
  const HEIGHT = 1920;

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');

  const isGoldTheme = theme === 'gold' || rank === 1;
  const primaryAccent = isGoldTheme ? '#F5C451' : '#8B5CF6';
  const secondaryAccent = isGoldTheme ? '#8B5CF6' : '#F5C451';

  // 1. Base near-black background
  ctx.fillStyle = '#0B0B0F';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // 2. Ambient radial studio glows
  const topGlow = ctx.createRadialGradient(WIDTH / 2, 240, 40, WIDTH / 2, 240, 680);
  topGlow.addColorStop(0, isGoldTheme ? 'rgba(245, 196, 81, 0.24)' : 'rgba(139, 92, 246, 0.28)');
  topGlow.addColorStop(1, 'rgba(11, 11, 15, 0)');
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, WIDTH, 920);

  const bottomGlow = ctx.createRadialGradient(WIDTH / 2, HEIGHT - 200, 30, WIDTH / 2, HEIGHT - 200, 620);
  bottomGlow.addColorStop(0, isGoldTheme ? 'rgba(139, 92, 246, 0.18)' : 'rgba(245, 196, 81, 0.16)');
  bottomGlow.addColorStop(1, 'rgba(11, 11, 15, 0)');
  ctx.fillStyle = bottomGlow;
  ctx.fillRect(0, HEIGHT - 820, WIDTH, 820);

  // 3. Outer subtle border frame
  drawRoundedRect(ctx, 44, 44, WIDTH - 88, HEIGHT - 88, 42);
  ctx.strokeStyle = isGoldTheme ? 'rgba(245, 196, 81, 0.35)' : 'rgba(139, 92, 246, 0.32)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // 4. Top Brand Header
  ctx.textAlign = 'center';
  ctx.font = '800 44px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
  ctx.fillStyle = '#F8FAFC';
  ctx.fillText('SketchStartup', WIDTH / 2, 148);

  // Badge Pill
  const badgeText = getRankBadgeLabel(rank, isClosed);
  ctx.font = '700 24px Inter, system-ui, sans-serif';
  const badgePaddingX = 42;
  const badgeW = Math.min(WIDTH - 160, ctx.measureText(badgeText).width + badgePaddingX * 2);
  const badgeH = 58;
  const badgeX = (WIDTH - badgeW) / 2;
  const badgeY = 186;

  drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 29);
  ctx.fillStyle = isGoldTheme ? 'rgba(245, 196, 81, 0.16)' : 'rgba(139, 92, 246, 0.18)';
  ctx.fill();
  ctx.strokeStyle = isGoldTheme ? 'rgba(245, 196, 81, 0.65)' : 'rgba(139, 92, 246, 0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = primaryAccent;
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, WIDTH / 2, badgeY + badgeH / 2 + 1);
  ctx.textBaseline = 'alphabetic';

  // 5. Artwork Frame (Preserves full original aspect ratio — never crops artist's work)
  const frameX = 88;
  const frameY = 290;
  const frameW = WIDTH - 176; // 904
  const frameH = 980;

  drawRoundedRect(ctx, frameX, frameY, frameW, frameH, 34);
  ctx.fillStyle = '#12121A';
  ctx.fill();
  ctx.strokeStyle = '#242436';
  ctx.lineWidth = 3;
  ctx.stroke();

  if (imageUrl) {
    const artworkImg = await loadCorsImage(imageUrl);
    const pad = 26;
    const maxW = frameW - pad * 2;
    const maxH = frameH - pad * 2;
    const scale = Math.min(maxW / artworkImg.width, maxH / artworkImg.height);
    const drawW = artworkImg.width * scale;
    const drawH = artworkImg.height * scale;
    const drawX = frameX + (frameW - drawW) / 2;
    const drawY = frameY + (frameH - drawH) / 2;

    ctx.save();
    drawRoundedRect(ctx, drawX, drawY, drawW, drawH, 20);
    ctx.clip();
    ctx.drawImage(artworkImg, drawX, drawY, drawW, drawH);
    ctx.restore();
  }

  // 6. Artwork Title & Artist Info Block
  let cursorY = 1368;
  ctx.textAlign = 'center';
  ctx.font = '800 54px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
  ctx.fillStyle = '#F8FAFC';

  const titleLines = wrapLines(ctx, title, WIDTH - 180, 2);
  for (const line of titleLines) {
    ctx.fillText(line, WIDTH / 2, cursorY);
    cursorY += 68;
  }

  // Artist attribution
  cursorY += 8;
  ctx.font = '600 34px Inter, system-ui, sans-serif';
  ctx.fillStyle = '#A1A1AA';
  const artistLine = artistUsername
    ? `by ${artistName}  •  @${artistUsername}`
    : `by ${artistName}`;
  ctx.fillText(artistLine, WIDTH / 2, cursorY);

  // Challenge subtitle (if any)
  if (challengeTitle) {
    cursorY += 54;
    ctx.font = '700 28px Inter, system-ui, sans-serif';
    ctx.fillStyle = secondaryAccent;
    const challengeLines = wrapLines(ctx, `Challenge: ${challengeTitle}`, WIDTH - 200, 1);
    ctx.fillText(challengeLines[0], WIDTH / 2, cursorY);
  }

  // 7. Stats Pill Row (Category + Votes)
  cursorY += 66;
  const pills = [];
  if (category) pills.push(category);
  pills.push(`${voteCount ?? 0} ${voteCount === 1 ? 'Vote' : 'Votes'}`);

  ctx.font = '700 26px Inter, system-ui, sans-serif';
  const pillGap = 22;
  const pillMetrics = pills.map((p) => ({
    label: p,
    width: ctx.measureText(p).width + 58,
  }));
  const totalPillsW =
    pillMetrics.reduce((sum, p) => sum + p.width, 0) + pillGap * (pillMetrics.length - 1);
  let pillX = (WIDTH - totalPillsW) / 2;

  for (const pill of pillMetrics) {
    drawRoundedRect(ctx, pillX, cursorY, pill.width, 58, 29);
    ctx.fillStyle = '#181824';
    ctx.fill();
    ctx.strokeStyle = '#2A2A40';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#F8FAFC';
    ctx.textBaseline = 'middle';
    ctx.fillText(pill.label, pillX + pill.width / 2, cursorY + 30);
    ctx.textBaseline = 'alphabetic';
    pillX += pill.width + pillGap;
  }

  // 8. Footer CTA
  const host = typeof window !== 'undefined' ? window.location.host : 'sketchstartup.com';
  const footerHandle = artistUsername ? `${host}/@${artistUsername}` : host;

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(160, HEIGHT - 180);
  ctx.lineTo(WIDTH - 160, HEIGHT - 180);
  ctx.stroke();

  ctx.font = '500 24px Inter, system-ui, sans-serif';
  ctx.fillStyle = '#71717A';
  ctx.fillText('Discover Art • Take Challenges • Get Recognised', WIDTH / 2, HEIGHT - 130);

  ctx.font = '700 28px Inter, system-ui, sans-serif';
  ctx.fillStyle = primaryAccent;
  ctx.fillText(footerHandle, WIDTH / 2, HEIGHT - 84);

  return canvas;
}

export async function generateStoryCardDataUrl(options) {
  const canvas = await renderStoryCardCanvas(options);
  return canvas.toDataURL('image/png', 1.0);
}

export async function downloadStoryCardPng(options, filenameBase = 'sketchstartup-card') {
  const canvas = await renderStoryCardCanvas(options);
  const safeName = filenameBase
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Could not generate PNG image.'));
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${safeName || 'sketchstartup-story'}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      resolve(blob);
    }, 'image/png');
  });
}