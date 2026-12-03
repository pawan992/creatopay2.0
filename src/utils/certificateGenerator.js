import QRCode from 'qrcode';
import { getThumbnailUrl } from './cloudinaryOptimize';

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function wrapTextLines(ctx, text, maxWidth, maxLines = 2) {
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
  return lines;
}

function loadCorsImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed'));

    const safeUrl = getThumbnailUrl(url, 800);
    try {
      const parsed = new URL(safeUrl);
      parsed.searchParams.set('cert_cors', '1');
      img.src = parsed.toString();
    } catch {
      img.src = safeUrl;
    }
  });
}

function loadDataUrlImage(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('QR load failed'));
    img.src = dataUrl;
  });
}

function formatIssueDate(timestamp) {
  if (!timestamp) {
    return new Date().toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }
  const d = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return d.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export async function renderCertificateCanvas(cert) {
  const WIDTH = 1920;
  const HEIGHT = 1357; // Crisp A4 Landscape ratio

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');

  const isWinner = cert.rank && cert.rank <= 3;
  const primaryAccent = isWinner ? '#F5C451' : '#8B5CF6';
  const secondaryAccent = isWinner ? '#8B5CF6' : '#F5C451';

  // 1. Dark Studio Background
  ctx.fillStyle = '#0B0B0F';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Subtle ambient lighting
  const topLeftGlow = ctx.createRadialGradient(220, 180, 30, 220, 180, 780);
  topLeftGlow.addColorStop(0, isWinner ? 'rgba(245, 196, 81, 0.16)' : 'rgba(139, 92, 246, 0.20)');
  topLeftGlow.addColorStop(1, 'rgba(11, 11, 15, 0)');
  ctx.fillStyle = topLeftGlow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const bottomRightGlow = ctx.createRadialGradient(WIDTH - 240, HEIGHT - 180, 30, WIDTH - 240, HEIGHT - 180, 760);
  bottomRightGlow.addColorStop(0, isWinner ? 'rgba(139, 92, 246, 0.16)' : 'rgba(245, 196, 81, 0.12)');
  bottomRightGlow.addColorStop(1, 'rgba(11, 11, 15, 0)');
  ctx.fillStyle = bottomRightGlow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // 2. Double Luxury Certificate Border
  drawRoundedRect(ctx, 48, 48, WIDTH - 96, HEIGHT - 96, 36);
  ctx.strokeStyle = primaryAccent;
  ctx.lineWidth = 3;
  ctx.stroke();

  drawRoundedRect(ctx, 68, 68, WIDTH - 136, HEIGHT - 136, 26);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 3. Top Header Brand & Verification Pill
  ctx.textAlign = 'left';
  ctx.font = '800 42px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
  ctx.fillStyle = '#F8FAFC';
  ctx.fillText('SketchStartup', 120, 158);

  ctx.font = '600 18px Inter, system-ui, sans-serif';
  ctx.fillStyle = '#A1A1AA';
  ctx.fillText('OFFICIAL VERIFIABLE CREDENTIAL', 120, 192);

  // Top-Right Award Pill
  const awardLabel = (cert.awardTitle || 'CERTIFICATE OF ACHIEVEMENT').toUpperCase();
  ctx.font = '800 22px Inter, system-ui, sans-serif';
  const pillW = Math.min(680, ctx.measureText(awardLabel).width + 72);
  const pillH = 58;
  const pillX = WIDTH - 120 - pillW;
  const pillY = 122;

  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 29);
  ctx.fillStyle = isWinner ? 'rgba(245, 196, 81, 0.15)' : 'rgba(139, 92, 246, 0.18)';
  ctx.fill();
  ctx.strokeStyle = primaryAccent;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = primaryAccent;
  ctx.fillText(awardLabel, pillX + pillW / 2, pillY + pillH / 2 + 1);
  ctx.textBaseline = 'alphabetic';

  // Horizontal divider
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(120, 234);
  ctx.lineTo(WIDTH - 120, 234);
  ctx.stroke();

  // 4. Left Main Column: Recipient & Challenge Details
  const leftX = 120;
  const leftMaxW = 1040;
  ctx.textAlign = 'left';

  ctx.font = '600 22px Inter, system-ui, sans-serif';
  ctx.fillStyle = '#A1A1AA';
  ctx.fillText('THIS CERTIFICATE IS PROUDLY PRESENTED TO', leftX, 336);

  // Artist Name
  ctx.font = '800 76px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
  ctx.fillStyle = '#F8FAFC';
  const artistLines = wrapTextLines(ctx, cert.artistName || 'Artist', leftMaxW, 2);
  let y = 428;
  for (const line of artistLines) {
    ctx.fillText(line, leftX, y);
    y += 88;
  }

  // Accent Underline
  ctx.fillStyle = primaryAccent;
  drawRoundedRect(ctx, leftX, y - 56, 160, 6, 3);
  ctx.fill();

  // Recognition Body Copy
  y += 14;
  ctx.font = '500 28px Inter, system-ui, sans-serif';
  ctx.fillStyle = '#D4D4D8';
  const descText =
    cert.subtitle ||
    'In recognition of outstanding artistic craft and verified participation in an official SketchStartup challenge.';
  const descLines = wrapTextLines(ctx, descText, leftMaxW, 2);
  for (const line of descLines) {
    ctx.fillText(line, leftX, y);
    y += 42;
  }

  // Challenge & Artwork Details Card
  const infoCardY = Math.max(y + 30, 650);
  drawRoundedRect(ctx, leftX, infoCardY, leftMaxW, 270, 24);
  ctx.fillStyle = '#12121A';
  ctx.fill();
  ctx.strokeStyle = '#242436';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = '600 19px Inter, system-ui, sans-serif';
  ctx.fillStyle = '#71717A';
  ctx.fillText('CHALLENGE', leftX + 36, infoCardY + 52);

  ctx.font = '700 32px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
  ctx.fillStyle = '#F8FAFC';
  const chLines = wrapTextLines(ctx, cert.challengeTitle || 'SketchStartup Challenge', leftMaxW - 72, 1);
  ctx.fillText(chLines[0] || '', leftX + 36, infoCardY + 94);

  ctx.font = '600 19px Inter, system-ui, sans-serif';
  ctx.fillStyle = '#71717A';
  ctx.fillText('SUBMITTED ARTWORK', leftX + 36, infoCardY + 154);

  ctx.font = '700 28px Inter, system-ui, sans-serif';
  ctx.fillStyle = primaryAccent;
  const artLines = wrapTextLines(ctx, `"${cert.artworkTitle || 'Artwork'}"`, leftMaxW - 72, 1);
  ctx.fillText(artLines[0] || '', leftX + 36, infoCardY + 194);

  // Rank & Votes strip inside details card
  ctx.font = '600 22px Inter, system-ui, sans-serif';
  ctx.fillStyle = '#A1A1AA';
  const statsLine = `Final Standing: #${cert.rank || 1} of ${cert.totalEntries || 1} entries   •   Verified Votes: ${cert.voteCount ?? 0}   •   Category: ${cert.category || 'Art'}`;
  ctx.fillText(statsLine, leftX + 36, infoCardY + 240);

  // 5. Right Column: Artwork Showcase Frame
  const frameX = 1230;
  const frameY = 300;
  const frameW = 570;
  const frameH = 620;

  drawRoundedRect(ctx, frameX, frameY, frameW, frameH, 28);
  ctx.fillStyle = '#12121A';
  ctx.fill();
  ctx.strokeStyle = isWinner ? 'rgba(245, 196, 81, 0.5)' : 'rgba(139, 92, 246, 0.45)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  if (cert.artworkImageUrl) {
    try {
      const artImg = await loadCorsImage(cert.artworkImageUrl);
      const pad = 22;
      const maxW = frameW - pad * 2;
      const maxH = frameH - pad * 2;
      const scale = Math.min(maxW / artImg.width, maxH / artImg.height);
      const drawW = artImg.width * scale;
      const drawH = artImg.height * scale;
      const drawX = frameX + (frameW - drawW) / 2;
      const drawY = frameY + (frameH - drawH) / 2;

      ctx.save();
      drawRoundedRect(ctx, drawX, drawY, drawW, drawH, 16);
      ctx.clip();
      ctx.drawImage(artImg, drawX, drawY, drawW, drawH);
      ctx.restore();
    } catch {
      ctx.textAlign = 'center';
      ctx.font = '600 22px Inter, system-ui, sans-serif';
      ctx.fillStyle = '#71717A';
      ctx.fillText('Artwork Preview Unavailable', frameX + frameW / 2, frameY + frameH / 2);
    }
  }

  // 6. Bottom Verification Footer (Issue Date + Signature + Scannable QR Code)
  const footerY = 1045;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(120, footerY - 35);
  ctx.lineTo(WIDTH - 120, footerY - 35);
  ctx.stroke();

  // Issue Date & Certificate ID
  ctx.textAlign = 'left';
  ctx.font = '600 18px Inter, system-ui, sans-serif';
  ctx.fillStyle = '#71717A';
  ctx.fillText('DATE ISSUED', 120, footerY + 26);

  ctx.font = '700 28px Inter, system-ui, sans-serif';
  ctx.fillStyle = '#F8FAFC';
  ctx.fillText(formatIssueDate(cert.issuedAt), 120, footerY + 66);

  ctx.font = '600 18px Inter, system-ui, sans-serif';
  ctx.fillStyle = '#71717A';
  ctx.fillText('CERTIFICATE ID', 120, footerY + 132);

  ctx.font = '700 26px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = primaryAccent;
  ctx.fillText(cert.certId || cert.id, 120, footerY + 170);

  // Official Signatory Block
  ctx.font = '700 32px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
  ctx.fillStyle = '#F8FAFC';
  ctx.fillText('SketchStartup', 640, footerY + 72);

  ctx.strokeStyle = secondaryAccent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(640, footerY + 92);
  ctx.lineTo(960, footerY + 92);
  ctx.stroke();

  ctx.font = '500 20px Inter, system-ui, sans-serif';
  ctx.fillStyle = '#A1A1AA';
  ctx.fillText('Platform Moderation & Curation Board', 640, footerY + 128);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://sketchstartup.com';
  const verifyUrl = `${origin}/verify/${cert.certId || cert.id}`;

  ctx.font = '500 18px Inter, system-ui, sans-serif';
  ctx.fillStyle = '#71717A';
  ctx.fillText(`Verify online: ${verifyUrl}`, 640, footerY + 168);

  // Real Scannable QR Code on Bottom Right
  try {
    const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
      width: 196,
      margin: 1,
      color: {
        dark: '#0B0B0F',
        light: '#FFFFFF',
      },
    });
    const qrImg = await loadDataUrlImage(qrDataUrl);
    const qrBoxSize = 200;
    const qrX = WIDTH - 120 - qrBoxSize;
    const qrY = footerY - 8;

    drawRoundedRect(ctx, qrX - 10, qrY - 10, qrBoxSize + 20, qrBoxSize + 20, 18);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.drawImage(qrImg, qrX, qrY, qrBoxSize, qrBoxSize);
  } catch (err) {
    console.warn('QR generation skipped:', err);
  }

  return canvas;
}

export async function generateCertificateDataUrl(cert) {
  const canvas = await renderCertificateCanvas(cert);
  return canvas.toDataURL('image/png', 1.0);
}

export async function downloadCertificatePng(cert) {
  const canvas = await renderCertificateCanvas(cert);
  const safeId = String(cert.certId || cert.id || 'certificate').replace(/[^a-zA-Z0-9-_]/g, '');

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Could not export certificate PNG.'));
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${safeId}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      resolve(blob);
    }, 'image/png');
  });
}