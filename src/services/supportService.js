import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

const UPI_REGEX = /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z]{2,32}$/;

export function validateUpiId(rawUpiId) {
  const clean = String(rawUpiId || '').trim().toLowerCase();
  if (!clean) return { valid: true, value: '', error: '' };
  if (clean.length > 80 || !UPI_REGEX.test(clean)) {
    return {
      valid: false,
      value: clean,
      error: 'Enter a valid UPI ID (e.g., artistname@okaxis, artist@ybl, or artist@upi).',
    };
  }
  return { valid: true, value: clean, error: '' };
}

export function validateSupportUrl(rawUrl) {
  const clean = String(rawUrl || '').trim();
  if (!clean) return { valid: true, value: '', error: '' };
  if (clean.length > 200) {
    return {
      valid: false,
      value: clean,
      error: 'Support link must be 200 characters or fewer.',
    };
  }
  try {
    const parsed = new URL(clean);
    if (parsed.protocol !== 'https:') {
      return {
        valid: false,
        value: clean,
        error: 'External support link must start with https://',
      };
    }
    return { valid: true, value: clean, error: '' };
  } catch {
    return {
      valid: false,
      value: clean,
      error: 'Please enter a valid https:// URL (e.g., https://buymeacoffee.com/yourname).',
    };
  }
}

export function buildUpiPaymentLink({
  upiId,
  artistName = 'SketchStartup Artist',
  amount = '',
  note = 'Artist Support via SketchStartup',
}) {
  const cleanUpi = String(upiId || '').trim();
  if (!cleanUpi) return '';

  const params = new URLSearchParams();
  params.set('pa', cleanUpi);
  params.set('pn', String(artistName || 'Artist').slice(0, 50));
  params.set('cu', 'INR');
  params.set('tn', String(note || 'Artist Support').slice(0, 60));

  const numericAmount = Number(amount);
  if (Number.isFinite(numericAmount) && numericAmount > 0 && numericAmount <= 100000) {
    params.set('am', String(Math.round(numericAmount)));
  }

  return `upi://pay?${params.toString()}`;
}

export async function updateArtistSupportProfile(uid, { upiId = '', supportUrl = '', supportNote = '' }) {
  if (!uid) throw new Error('User ID is required.');

  const upiCheck = validateUpiId(upiId);
  if (!upiCheck.valid) throw new Error(upiCheck.error);

  const urlCheck = validateSupportUrl(supportUrl);
  if (!urlCheck.valid) throw new Error(urlCheck.error);

  const cleanNote = String(supportNote || '').trim().slice(0, 180);

  const payload = {
    upiId: upiCheck.value,
    supportUrl: urlCheck.value,
    supportNote: cleanNote,
  };

  await updateDoc(doc(db, 'users', uid), payload);
  return payload;
}