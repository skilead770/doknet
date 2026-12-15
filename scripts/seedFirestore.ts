/**
 * One-time seed: uploads all members from src/data/membersData.ts to Firestore.
 * Run ONCE after Firebase project is connected:  npm run seed
 *
 * Requires GOOGLE_APPLICATION_CREDENTIALS env var pointing to a service account JSON,
 * OR run after `firebase login` (uses Application Default Credentials).
 */
import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { MEMBERS_DATA } from '../src/data/membersData.js';

const projectId = process.env.VITE_FIREBASE_PROJECT_ID ?? process.env.FIREBASE_PROJECT_ID;
if (!projectId) {
  console.error('Set VITE_FIREBASE_PROJECT_ID (or FIREBASE_PROJECT_ID) before running this script.');
  process.exit(1);
}

if (getApps().length === 0) {
  initializeApp({ projectId });
}

const db = getFirestore();
const col = db.collection('members');

async function seed() {
  console.log(`Seeding ${MEMBERS_DATA.length} members to project "${projectId}"...`);
  const batch = db.batch();
  let count = 0;

  for (const member of MEMBERS_DATA) {
    batch.set(col.doc(member.id), {
      ...member,
      createdAt: new Date(),
    });
    count++;
    // Firestore batch limit is 500 writes
    if (count % 490 === 0) {
      await batch.commit();
      console.log(`  Committed ${count}...`);
    }
  }
  await batch.commit();
  console.log(`Done. ${count} members written.`);
}

seed().catch(e => { console.error(e); process.exit(1); });
