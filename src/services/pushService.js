import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from '../config/firebase';

const VAPID_PUBLIC_KEY = (import.meta.env.VITE_VAPID_PUBLIC_KEY || '').trim();

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

async function hashEndpoint(endpoint) {
  const input = String(endpoint || '');
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    try {
      const encoded = new TextEncoder().encode(input);
      const buffer = await window.crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(buffer))
        .slice(0, 12)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      // Fallback below
    }
  }

  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}

/**
 * Updates or clears the installed PWA's App Icon Badge count
 */
export async function syncAppBadge(unreadCount = 0) {
  if (typeof navigator === 'undefined') return;
  const count = Number(unreadCount) || 0;

  try {
    if (count > 0 && typeof navigator.setAppBadge === 'function') {
      await navigator.setAppBadge(count);
    } else if (typeof navigator.clearAppBadge === 'function') {
      await navigator.clearAppBadge();
    }
  } catch {
    // Ignore unsupported platform/browser environments
  }
}

export function isPushSupported() {
  if (typeof window === 'undefined') return false;
  return (
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export function isIosBrowserNotStandalone() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;
  return isIos && !isStandalone;
}

export async function getPushSubscriptionStatus() {
  if (!isPushSupported()) {
    return { supported: false, permission: 'unsupported', subscribed: false };
  }

  const permission = Notification.permission;
  if (permission !== 'granted') {
    return { supported: true, permission, subscribed: false };
  }

  try {
    const registration = await navigator.serviceWorker.ready;
    const existing = await registration.pushManager.getSubscription();
    return {
      supported: true,
      permission,
      subscribed: Boolean(existing),
    };
  } catch {
    return { supported: true, permission, subscribed: false };
  }
}

export async function subscribeToPushNotifications(userId) {
  if (!userId) throw new Error('Please log in to enable push notifications.');
  if (!isPushSupported()) {
    throw new Error('This browser does not support background push notifications.');
  }
  if (!VAPID_PUBLIC_KEY) {
    throw new Error('Push VAPID public key is not configured yet.');
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error('Notification permission was blocked. Please allow it in browser settings.');
  }

  let registration = await navigator.serviceWorker.getRegistration('/sw.js');
  if (!registration) {
    registration = await navigator.serviceWorker.register('/sw.js');
  }
  registration = await navigator.serviceWorker.ready;

  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
    });
  }

  const subJson = subscription.toJSON();
  if (!subJson?.endpoint || !subJson?.keys?.p256dh || !subJson?.keys?.auth) {
    throw new Error('Failed to generate a valid device push subscription.');
  }

  const endpointHash = await hashEndpoint(subJson.endpoint);
  const subDocId = `${userId}_${endpointHash}`;

  await setDoc(doc(db, 'pushSubscriptions', subDocId), {
    userId,
    endpoint: subJson.endpoint,
    keys: {
      p256dh: subJson.keys.p256dh,
      auth: subJson.keys.auth,
    },
    userAgent: (navigator.userAgent || '').slice(0, 180),
    updatedAt: serverTimestamp(),
  });

  return { subDocId, subscribed: true };
}

export async function unsubscribeFromPushNotifications(userId) {
  if (!isPushSupported()) return;

  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    if (!subscription) return;

    const endpoint = subscription.endpoint;
    await subscription.unsubscribe();

    if (userId && endpoint) {
      const endpointHash = await hashEndpoint(endpoint);
      await deleteDoc(doc(db, 'pushSubscriptions', `${userId}_${endpointHash}`)).catch(() => {});
    }
  } catch (err) {
    console.error('Unsubscribe push error:', err);
    throw new Error('Could not disable push alerts right now.');
  }
}

export async function triggerBackgroundPush({
  recipientId,
  recipientIds,
  title,
  message,
  link = '/notifications',
  tag = 'sketchstartup-alert',
  isTest = false,
}) {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) return null;

    const idToken = await currentUser.getIdToken();
    const res = await fetch('/.netlify/functions/send-push', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        recipientId,
        recipientIds,
        title,
        message,
        link,
        tag,
        isTest,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, sent: 0, error: data.error || `Server error (${res.status})` };
    }
    return data;
  } catch (err) {
    return { ok: false, sent: 0, error: err?.message || 'Push endpoint unreachable.' };
  }
}