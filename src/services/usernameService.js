import { doc, getDoc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebase';

const RESERVED_HANDLES = new Set([
  'admin',
  'admins',
  'explore',
  'challenges',
  'challenge',
  'submit',
  'saved',
  'notifications',
  'login',
  'signup',
  'forgot-password',
  'artist',
  'artists',
  'artwork',
  'artworks',
  'sketchstartup',
  'support',
  'help',
  'about',
  'settings',
  'api',
  'terms',
  'privacy',
]);

export function normalizeUsername(raw) {
  return (raw || '').trim().replace(/^@+/, '').toLowerCase();
}

export function validateUsernameFormat(raw) {
  const handle = normalizeUsername(raw);
  if (!handle) {
    return { valid: true, handle: '', error: '' }; // Empty allowed to clear handle
  }
  if (handle.length < 3 || handle.length > 24) {
    return { valid: false, handle, error: 'Username must be between 3 and 24 characters.' };
  }
  if (!/^[a-z0-9_]+$/.test(handle)) {
    return {
      valid: false,
      handle,
      error: 'Only lowercase letters, numbers, and underscores (_) are allowed.',
    };
  }
  if (handle.startsWith('_') || handle.endsWith('_') || handle.includes('__')) {
    return {
      valid: false,
      handle,
      error: 'Username cannot start/end with "_" or contain consecutive underscores.',
    };
  }
  if (RESERVED_HANDLES.has(handle)) {
    return { valid: false, handle, error: 'This username is reserved. Please choose another.' };
  }
  return { valid: true, handle, error: '' };
}

export async function checkUsernameAvailability(raw, currentUid = null) {
  const check = validateUsernameFormat(raw);
  if (!check.valid) {
    return { available: false, handle: check.handle, error: check.error };
  }
  if (!check.handle) {
    return { available: true, handle: '', error: '' };
  }

  const ref = doc(db, 'usernames', check.handle);
  const snap = await getDoc(ref);

  if (!snap.exists()) {
    return { available: true, handle: check.handle, error: '' };
  }

  if (currentUid && snap.data()?.uid === currentUid) {
    return { available: true, handle: check.handle, error: '' };
  }

  return {
    available: false,
    handle: check.handle,
    error: `@${check.handle} is already taken.`,
  };
}

export async function resolveUsernameToUid(rawHandle) {
  const handle = normalizeUsername(rawHandle);
  if (!handle) return null;
  const snap = await getDoc(doc(db, 'usernames', handle));
  if (!snap.exists()) return null;
  return snap.data()?.uid || null;
}

export async function claimOrChangeUsername(uid, newRawUsername, previousUsername = '') {
  const check = validateUsernameFormat(newRawUsername);
  if (!check.valid) {
    throw new Error(check.error);
  }

  const nextHandle = check.handle;
  const oldHandle = normalizeUsername(previousUsername);

  if (nextHandle === oldHandle) {
    return nextHandle;
  }

  const userRef = doc(db, 'users', uid);

  await runTransaction(db, async (tx) => {
    const newHandleRef = nextHandle ? doc(db, 'usernames', nextHandle) : null;
    const oldHandleRef = oldHandle ? doc(db, 'usernames', oldHandle) : null;

    const newSnap = newHandleRef ? await tx.get(newHandleRef) : null;
    const oldSnap = oldHandleRef ? await tx.get(oldHandleRef) : null;

    if (newSnap && newSnap.exists() && newSnap.data()?.uid !== uid) {
      throw new Error(`@${nextHandle} is already taken by another artist.`);
    }

    if (oldSnap && oldSnap.exists() && oldSnap.data()?.uid === uid) {
      tx.delete(oldHandleRef);
    }

    if (newHandleRef) {
      tx.set(newHandleRef, {
        uid,
        username: nextHandle,
        createdAt: serverTimestamp(),
      });
    }

    tx.update(userRef, {
      username: nextHandle,
    });
  });

  return nextHandle;
}