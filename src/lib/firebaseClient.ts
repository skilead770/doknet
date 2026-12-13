import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getAuth, type Auth } from 'firebase/auth';
import {
  FIREBASE_API_KEY,
  FIREBASE_AUTH_DOMAIN,
  FIREBASE_PROJECT_ID,
  FIREBASE_STORAGE_BUCKET,
  FIREBASE_MESSAGING_SENDER_ID,
  FIREBASE_APP_ID,
} from './config';

// Firebase is optional — the app runs in local-only mode without credentials.
const hasConfig = Boolean(FIREBASE_API_KEY && FIREBASE_PROJECT_ID);

let app: FirebaseApp | null = null;
let db: Firestore | null = null;
let auth: Auth | null = null;

if (hasConfig) {
  try {
    app = getApps().length === 0
      ? initializeApp({
          apiKey: FIREBASE_API_KEY,
          authDomain: FIREBASE_AUTH_DOMAIN,
          projectId: FIREBASE_PROJECT_ID,
          storageBucket: FIREBASE_STORAGE_BUCKET,
          messagingSenderId: FIREBASE_MESSAGING_SENDER_ID,
          appId: FIREBASE_APP_ID,
        })
      : getApps()[0];
    db = getFirestore(app);
    auth = getAuth(app);
  } catch (e) {
    console.warn('[Firebase] Init failed — running in local-only mode.', e);
  }
}

export { db, auth };
