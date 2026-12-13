import { GoogleAuthProvider, signInWithPopup, signOut as firebaseSignOut } from 'firebase/auth';
import { auth } from './firebaseClient';

const provider = new GoogleAuthProvider();

export async function signInWithGoogle() {
  if (!auth) throw new Error('Firebase Auth not configured');
  return signInWithPopup(auth, provider);
}

export async function signOut() {
  if (!auth) return;
  return firebaseSignOut(auth);
}
