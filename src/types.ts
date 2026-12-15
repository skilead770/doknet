import type { Timestamp } from 'firebase/firestore';

export interface HebrewName {
  firstName: string;
  lastName: string;
  fatherName: string;
  gender: 'male' | 'female';
}

export function formatHebrewName(name: HebrewName): string {
  const particle = name.gender === 'female' ? 'בת' : 'בן';
  return `${name.firstName} ${particle} ${name.fatherName}`;
}

export interface HebrewDate {
  year?: number;   // e.g. 5750 — optional when only day+month known
  month: number;   // 1 = Nisan, 7 = Tishrei (Hebcal convention)
  day: number;
}

export interface Son {
  firstName: string;
  dateOfBirth?: HebrewDate;
  // lastName and fatherName are always inherited from the member
}

export interface SonInLaw {
  firstName: string;
  fatherName: string;
  lastName?: string;
}

export interface Yahrzeit {
  name: string;    // name / relation, e.g. "אבא ז״ל"
  day: number;     // Hebrew day 1-30
  month: number;   // Hebrew month 1-13
}

export type Tribe = 'כהן' | 'לוי' | 'ישראל';

export interface CommunityMember {
  id: string;
  name: HebrewName;
  tribe?: Tribe;
  phone: string;
  email?: string;
  dateOfBirth?: HebrewDate;
  barMitzvahParsha?: string;   // derived from dateOfBirth via hebcal
  wife?: HebrewName;
  sons: Son[];
  sonsInLaw?: SonInLaw[];
  weddingAnniversary?: { day: number; month: number };
  yahrzeits?: Yahrzeit[];
  userId?: string;             // Firebase Auth UID once registered
  status: 'approved' | 'pending' | 'inactive';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Manager {
  uid?: string;
  email: string;
  name: string;
  addedAt: string;
}

export interface PendingRegistration {
  id: string;
  uid: string;
  email: string;
  googleDisplayName: string;
  fullName: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  memberId?: string;
}

export type UserRole = 'manager' | 'member' | 'pending' | 'approved_unlinked' | 'unauthorized';
