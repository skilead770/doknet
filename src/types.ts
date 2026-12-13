import type { Timestamp } from 'firebase/firestore';

export interface HebrewName {
  firstName: string;
  lastName: string;
  fatherName: string;
  gender: 'male' | 'female';
}

export function formatHebrewName(name: HebrewName): string {
  const particle = name.gender === 'female' ? 'בת' : 'בן';
  return `${name.firstName} ${name.lastName} ${particle} ${name.fatherName}`;
}

export interface HebrewDate {
  year: number;    // e.g. 5750
  month: number;   // 1 = Nisan, 7 = Tishrei (Hebcal convention)
  day: number;
}

export interface Son {
  firstName: string;
  dateOfBirth?: HebrewDate;
  // lastName and fatherName are always inherited from the member
}

export interface Yahrzeit {
  name: string;    // name / relation, e.g. "אבא ז״ל"
  day: number;     // Hebrew day 1-30
  month: number;   // Hebrew month 1-13
}

export interface CommunityMember {
  id: string;
  name: HebrewName;
  phone: string;
  email?: string;
  dateOfBirth: HebrewDate;
  barMitzvahParsha?: string;   // derived from dateOfBirth via hebcal
  wife?: HebrewName;
  sons: Son[];
  yahrzeits?: Yahrzeit[];
  userId?: string;             // Firebase Auth UID once registered
  status: 'approved' | 'pending' | 'inactive';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}
