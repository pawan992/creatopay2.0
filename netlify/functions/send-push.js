import admin from 'firebase-admin';
import webpush from 'web-push';

function getFirebaseAdmin() {
  if (!admin.apps.length) {
    const projectId = process.env.FIREBASE_PROJECT_ID;
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const rawPrivateKey = process.env.FIREBASE_PRIVATE_KEY || '';

    if (!projectId || !clientEmail || !rawPrivateKey) {
      throw new Error('Missing Firebase Admin environment variables on Netlify.');
    }

    admin.initializeApp({
      credential: admin.credential.cert({
        projectId,
        clientEmail,
        privateKey: rawPrivateKey.replace(/\\n/g, '\n'),
      }),
    });
  }
  return admin;
}

function configureWebPush() {
  const publicKey = process.env.VAPID_PUBLIC_KEY || process.env.VITE_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || 'mailto:support@sketchstartup.app';

  if (!publicKey || !privateKey) {
    throw new Error('Missing VAPID keys on Netlify.');
  }

  webpush.setVapidDetails(subject, publicKey, privateKey);
}

function jsonResponse(statusCode, body) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
    body: JSON.stringify(body),
  };
}

export async function handler(event) {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return jsonResponse(405, { error: 'Method not allowed' });
  }

  try {
    const authHeader = event.headers.authorization || event.headers.Authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (!token) {
      return jsonResponse(401, { error: 'Missing authentication token.' });
    }

    const fbAdmin = getFirebaseAdmin();
    configureWebPush();

    // Verify caller identity via Firebase Auth
    const decoded = await fbAdmin.auth().verifyIdToken(token);
    const callerUid = decoded.uid;

    const body = JSON.parse(event.body || '{}');
    const recipientIds = Array.isArray(body.recipientIds)
      ? body.recipientIds.filter(Boolean).slice(0, 100)
      : body.recipientId
      ? [body.recipientId]
      : [];

    const isTest = Boolean(body.isTest);
    const title = String(body.title || 'SketchStartup').slice(0, 120);
    const message = String(body.message || 'You have a new notification.').slice(0, 260);
    const link = String(body.link || '/notifications').slice(0, 200);
    const tag = String(body.tag || 'sketchstartup-alert').slice(0, 60);

    const targets = recipientIds.filter((uid) => (isTest ? uid === callerUid : uid !== callerUid));
    if (targets.length === 0) {
      return jsonResponse(200, { sent: 0, skipped: true });
    }

    const db = fbAdmin.firestore();
    let totalSent = 0;
    let totalCleaned = 0;

    for (const recipientId of targets) {
      const [subsSnap, unreadSnap] = await Promise.all([
        db.collection('pushSubscriptions').where('userId', '==', recipientId).limit(10).get(),
        db
          .collection('notifications')
          .where('recipientId', '==', recipientId)
          .where('read', '==', false)
          .limit(99)
          .get(),
      ]);

      if (subsSnap.empty) continue;

      const badgeCount = Math.max(1, unreadSnap.size);
      const pushPayload = JSON.stringify({
        title,
        body: message,
        link,
        tag,
        badgeCount,
      });

      const sendResults = await Promise.allSettled(
        subsSnap.docs.map(async (subDoc) => {
          const data = subDoc.data();
          if (!data?.endpoint || !data?.keys?.p256dh || !data?.keys?.auth) {
            return;
          }

          try {
            await webpush.sendNotification(
              {
                endpoint: data.endpoint,
                keys: {
                  p256dh: data.keys.p256dh,
                  auth: data.keys.auth,
                },
              },
              pushPayload,
              { TTL: 86400 }
            );
            totalSent += 1;
          } catch (err) {
            // Remove expired or revoked push subscriptions automatically
            if (err?.statusCode === 404 || err?.statusCode === 410) {
              await subDoc.ref.delete().catch(() => {});
              totalCleaned += 1;
            } else {
              console.error('WebPush delivery error:', err?.statusCode || err?.message);
            }
          }
        })
      );

      void sendResults;
    }

    return jsonResponse(200, {
      ok: true,
      sent: totalSent,
      cleaned: totalCleaned,
    });
  } catch (err) {
    console.error('send-push function error:', err);
    return jsonResponse(500, { error: err?.message || 'Push delivery failed.' });
  }
}