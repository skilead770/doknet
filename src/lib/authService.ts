import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut,
  browserLocalPersistence,
  setPersistence,
  type User,
} from 'firebase/auth';
import {
  collection,
  getDocs,
  query,
  where,
  doc,
  setDoc,
  updateDoc,
  runTransaction,
} from 'firebase/firestore';
import { auth, db } from './firebaseClient';
import { SUPER_ADMIN_EMAIL } from './config';
import type { Manager, PendingRegistration, UserRole, CommunityMember } from '../types';

export interface AuthSession {
  user: User;
  role: UserRole;
  memberData?: CommunityMember;
  managerData?: Manager;
}

const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: 'select_account' });

export async function signInWithGoogle(): Promise<User> {
  if (!auth) throw new Error('Firebase Auth not configured');
  await setPersistence(auth, browserLocalPersistence);
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function signOut() {
  if (!auth) return;
  return firebaseSignOut(auth);
}

export async function resolveUserRole(user: User): Promise<{
  role: UserRole;
  memberData?: CommunityMember;
  managerData?: Manager;
}> {
  if (!db) return { role: 'unauthorized' };
  const email = user.email?.toLowerCase() ?? '';

  // 1. Super admin
  if (SUPER_ADMIN_EMAIL && email === SUPER_ADMIN_EMAIL.toLowerCase()) {
    const managerData: Manager = {
      uid: user.uid,
      email,
      name: user.displayName ?? 'מנהל ראשי',
      addedAt: new Date().toISOString(),
    };
    return { role: 'manager', managerData };
  }

  // 2. Check managers collection
  const managerSnap = await getDocs(
    query(collection(db, 'managers'), where('email', '==', email))
  );
  if (!managerSnap.empty) {
    const managerData = managerSnap.docs[0].data() as Manager;
    return { role: 'manager', managerData };
  }

  // 3. Check members collection (linked by email or userId)
  const memberByEmail = await getDocs(
    query(collection(db, 'members'), where('email', '==', email))
  );
  if (!memberByEmail.empty) {
    const memberData = memberByEmail.docs[0].data() as CommunityMember;
    if (memberData.status === 'approved') return { role: 'member', memberData };
  }

  const memberByUid = await getDocs(
    query(collection(db, 'members'), where('userId', '==', user.uid))
  );
  if (!memberByUid.empty) {
    const memberData = memberByUid.docs[0].data() as CommunityMember;
    if (memberData.status === 'approved') return { role: 'member', memberData };
  }

  // 4. Check pending registrations
  const pendingSnap = await getDocs(
    query(collection(db, 'pendingRegistrations'), where('uid', '==', user.uid))
  );
  if (!pendingSnap.empty) {
    const reg = pendingSnap.docs[0].data() as PendingRegistration;
    if (reg.status === 'pending') return { role: 'pending' };
    if (reg.status === 'approved') {
      if (reg.memberId) {
        const linked = await getDocs(
          query(collection(db, 'members'), where('userId', '==', user.uid))
        );
        if (!linked.empty) {
          return { role: 'member', memberData: linked.docs[0].data() as CommunityMember };
        }
      }
      // Approved but not linked to a member record yet
      return { role: 'approved_unlinked' };
    }
  }

  return { role: 'unauthorized' };
}

export async function submitRegistration(user: User, fullName: string): Promise<void> {
  if (!db) throw new Error('Firestore not configured');
  const id = user.uid;
  const reg: PendingRegistration = {
    id,
    uid: user.uid,
    email: user.email?.toLowerCase() ?? '',
    googleDisplayName: user.displayName ?? '',
    fullName,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  await setDoc(doc(db, 'pendingRegistrations', id), reg);
}

export async function approveRegistration(reg: PendingRegistration, memberId?: string): Promise<void> {
  if (!db) throw new Error('Firestore not configured');
  await runTransaction(db, async (tx) => {
    const regRef = doc(db!, 'pendingRegistrations', reg.id);
    const snap = await tx.get(regRef);
    if (snap.data()?.status !== 'pending') throw new Error('Registration already processed');
    tx.update(regRef, { status: 'approved', memberId: memberId ?? null });
    if (memberId) {
      tx.update(doc(db!, 'members', memberId), {
        userId: reg.uid,
        email: reg.email,
        status: 'approved',
      });
    }
  });
}

export async function rejectRegistration(regId: string): Promise<void> {
  if (!db) throw new Error('Firestore not configured');
  await updateDoc(doc(db, 'pendingRegistrations', regId), { status: 'rejected' });
}

export async function claimMemberRecord(uid: string, email: string, memberId: string): Promise<void> {
  if (!db) throw new Error('Firestore not configured');
  await updateDoc(doc(db, 'members', memberId), { userId: uid, email, status: 'approved' });
  // Mark pending registration as linked
  const pendingSnap = await getDocs(query(collection(db, 'pendingRegistrations'), where('uid', '==', uid)));
  if (!pendingSnap.empty) {
    await updateDoc(pendingSnap.docs[0].ref, { memberId, status: 'approved' });
  }
}

// Link an already-approved (but unlinked) registration to a member record
export async function linkRegistration(reg: PendingRegistration, memberId: string): Promise<void> {
  if (!db) throw new Error('Firestore not configured');
  await updateDoc(doc(db, 'pendingRegistrations', reg.id), { memberId });
  await updateDoc(doc(db, 'members', memberId), { userId: reg.uid, email: reg.email, status: 'approved' });
}

export async function addManager(email: string, name: string): Promise<void> {
  if (!db) throw new Error('Firestore not configured');
  const id = email.toLowerCase(); // email as doc ID so Firestore rules can check managers/{email}
  const manager: Manager = { email: id, name, addedAt: new Date().toISOString() };
  await setDoc(doc(db, 'managers', id), manager, { merge: true });
}
