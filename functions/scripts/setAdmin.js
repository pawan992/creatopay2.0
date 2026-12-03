/**
 * Usage (run from project root):
 *   node functions/scripts/setAdmin.js your-admin-email@example.com true
 * To revoke admin:
 *   node functions/scripts/setAdmin.js your-admin-email@example.com false
 *
 * Requires serviceAccountKey.json in project root (NEVER commit this file to Git).
 */
const path = require('path');
const { initializeApp, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');

const serviceAccountPath = path.resolve(process.cwd(), 'serviceAccountKey.json');
const email = process.argv[2];
const grantArg = process.argv[3];

if (!email || !['true', 'false'].includes(grantArg)) {
  console.error('Usage: node functions/scripts/setAdmin.js <user-email> <true|false>');
  process.exit(1);
}

const isAdmin = grantArg === 'true';

let serviceAccount;
try {
  serviceAccount = require(serviceAccountPath);
} catch {
  console.error(
    'serviceAccountKey.json not found in project root. Download it from Firebase Console > Project Settings > Service Accounts.'
  );
  process.exit(1);
}

initializeApp({ credential: cert(serviceAccount) });

async function run() {
  const auth = getAuth();
  const db = getFirestore();

  const userRecord = await auth.getUserByEmail(email.trim());
  await auth.setCustomUserClaims(userRecord.uid, { admin: isAdmin });

  const userRef = db.collection('users').doc(userRecord.uid);
  const snap = await userRef.get();
  if (snap.exists) {
    await userRef.update({ role: isAdmin ? 'admin' : 'artist' });
  }

  console.log(
    `Success: ${email} (uid: ${userRecord.uid}) admin claim set to ${isAdmin}. User must log out and log back in for new claims to take effect.`
  );
}

run()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Failed to update admin claim:', err.message);
    process.exit(1);
  });