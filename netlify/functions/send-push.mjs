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

async function verifyFirebaseTokenViaRest(idToken) {
  const apiKey = (
    process.env.VITE_FIREBASE_API_KEY ||
    process.env.FIREBASE_API_KEY ||
    ''
  ).trim();

  if (!apiKey) {
    throw new Error('Netlify par VITE_FIREBASE_API_KEY missing hai.');
  }

  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    }
  );

  const data = await res.json().catch(() => ({}));
  const uid = data?.users?.[0]?.localId;

  if (!res.ok || !uid) {
    throw new Error('Invalid or expired login session. Please refresh and try again.');
  }

  return uid;
}

export const handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return jsonResponse(405, { error: 'Method not allowed' });
  }

  try {
    const [appMod, firestoreMod, webpushMod] = await Promise.all([
      import('firebase-admin/app'),
      import('firebase-admin/firestore'),
      import('web-push'),
    ]);

    const fbApp = appMod.initializeApp ? appMod : appMod.default;
    const fbFirestore = firestoreMod.getFirestore ? firestoreMod : firestoreMod.default;
    const webpush = webpushMod.setVapidDetails ? webpushMod : webpushMod.default;

    // 1. Initialize Firebase Admin (Firestore only — avoids jwks-rsa/jose conflict)
    const existingApps = typeof fbApp.getApps === 'function' ? fbApp.getApps() : [];
    if (existingApps.length === 0) {
      const projectId = (process.env.FIREBASE_PROJECT_ID || '').trim();
      const clientEmail = (process.env.FIREBASE_CLIENT_EMAIL || '').trim();
      const rawPrivateKey = (process.env.FIREBASE_PRIVATE_KEY || '').trim();

      if (!projectId || !clientEmail || !rawPrivateKey) {
        return jsonResponse(500, {
          error:
            'Netlify par FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL ya FIREBASE_PRIVATE_KEY missing hai.',
        });
      }

      const privateKey = rawPrivateKey
        .replace(/^["']|["'],?$/g, '')
        .replace(/\\n/g, '\n')
        .replace(/\r/g, '');

      fbApp.initializeApp({
        credential: fbApp.cert({
          projectId,
          clientEmail,
          privateKey,
        }),
      });
    }

    // 2. Configure VAPID
    const publicKey = (
      process.env.VAPID_PUBLIC_KEY ||
      process.env.VITE_VAPID_PUBLIC_KEY ||
      ''
    ).trim();
    const privateKey = (process.env.VAPID_PRIVATE_KEY || '').trim();
    let subject = (process.env.VAPID_SUBJECT || 'mailto:support@sketchstartup.app').trim();

    if (!publicKey || !privateKey) {
      return jsonResponse(500, {
        error: 'Netlify par VAPID_PUBLIC_KEY ya VAPID_PRIVATE_KEY missing hai.',
      });
    }

    if (!subject.startsWith('mailto:') && !subject.startsWith('https://')) {
      subject = `mailto:${subject}`;
    }

    webpush.setVapidDetails(subject, publicKey, privateKey);

    // 3. Verify Caller Firebase ID Token via Google REST API
    const authHeader = event.headers.authorization || event.headers.Authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (!token) {
      return jsonResponse(401, { error: 'Missing authentication token.' });
    }

    const callerUid = await verifyFirebaseTokenViaRest(token);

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
      return jsonResponse(200, { ok: true, sent: 0, skipped: true });
    }

    const db = fbFirestore.getFirestore();
    let totalSent = 0;
    let totalCleaned = 0;
    let lastError = '';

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

      if (subsSnap.empty) {
        if (isTest) {
          lastError =
            'Is device ka subscription Firestore me nahi mila. Disable karke dubara Enable Push Alerts karein.';
        }
        continue;
      }

      const badgeCount = Math.max(1, unreadSnap.size);
      const pushPayload = JSON.stringify({
        title,
        body: message,
        link,
        tag,
        badgeCount,
      });

      await Promise.allSettled(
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
            if (err?.statusCode === 404 || err?.statusCode === 410) {
              await subDoc.ref.delete().catch(() => {});
              totalCleaned += 1;
            } else {
              lastError = err?.body || err?.message || `WebPush HTTP ${err?.statusCode || 'error'}`;
              console.error('WebPush delivery error:', lastError);
            }
          }
        })
      );
    }

    return jsonResponse(200, {
      ok: true,
      sent: totalSent,
      cleaned: totalCleaned,
      error: totalSent === 0 ? lastError : '',
    });
  } catch (err) {
    console.error('send-push function error:', err);
    return jsonResponse(500, { error: err?.message || 'Push delivery failed.' });
  }
};