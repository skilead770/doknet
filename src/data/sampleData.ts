import type { CommunityMember } from '../types';

export const SAMPLE_MEMBERS: CommunityMember[] = [
  {
    id: 'member_001',
    name: {
      firstName: 'אברהם',
      lastName: 'כהן',
      fatherName: 'יצחק',
      gender: 'male',
    },
    phone: '050-1234567',
    email: 'avraham.cohen@gmail.com',
    dateOfBirth: { year: 5750, month: 7, day: 15 },   // ט"ו תשרי תש"נ
    barMitzvahParsha: 'סוכות',
    wife: {
      firstName: 'שרה',
      lastName: 'כהן',
      fatherName: 'משה',
      gender: 'female',
    },
    sons: [
      { firstName: 'ישמעאל', dateOfBirth: { year: 5775, month: 1, day: 10 } },
      { firstName: 'יצחק', dateOfBirth: { year: 5778, month: 3, day: 22 } },
    ],
    yahrzeits: [
      { name: 'אבא ז״ל', day: 10, month: 7 },
      { name: 'סבא ז״ל', day: 3, month: 11 },
    ],
    status: 'approved',
  },
  {
    id: 'member_002',
    name: {
      firstName: 'משה',
      lastName: 'לוי',
      fatherName: 'עמרם',
      gender: 'male',
    },
    phone: '052-9876543',
    email: 'moshe.levi@gmail.com',
    dateOfBirth: { year: 5748, month: 1, day: 7 },    // ז' ניסן תשמ"ח
    barMitzvahParsha: 'מצורע',
    wife: {
      firstName: 'ציפורה',
      lastName: 'לוי',
      fatherName: 'יתרו',
      gender: 'female',
    },
    sons: [
      { firstName: 'גרשום' },
      { firstName: 'אליעזר' },
    ],
    status: 'approved',
  },
  {
    id: 'member_003',
    name: {
      firstName: 'דוד',
      lastName: 'מזרחי',
      fatherName: 'ישי',
      gender: 'male',
    },
    phone: '054-5556666',
    email: 'david.mizrachi@gmail.com',
    dateOfBirth: { year: 5755, month: 11, day: 3 },   // ג' שבט תשנ"ה
    barMitzvahParsha: 'בשלח',
    wife: {
      firstName: 'מיכל',
      lastName: 'מזרחי',
      fatherName: 'שאול',
      gender: 'female',
    },
    sons: [],
    status: 'approved',
  },
  {
    id: 'member_004',
    name: {
      firstName: 'יעקב',
      lastName: 'פרידמן',
      fatherName: 'יצחק',
      gender: 'male',
    },
    phone: '053-1112222',
    dateOfBirth: { year: 5752, month: 9, day: 25 },   // כ"ה כסלו תשנ"ב — חנוכה
    barMitzvahParsha: 'מקץ',
    wife: {
      firstName: 'רחל',
      lastName: 'פרידמן',
      fatherName: 'לבן',
      gender: 'female',
    },
    sons: [
      { firstName: 'ראובן' },
      { firstName: 'שמעון' },
      { firstName: 'לוי' },
      { firstName: 'יהודה' },
    ],
    status: 'approved',
  },
  {
    id: 'member_005',
    name: {
      firstName: 'נחמן',
      lastName: 'ברסלב',
      fatherName: 'שמחה',
      gender: 'male',
    },
    phone: '058-3334444',
    dateOfBirth: { year: 5760, month: 5, day: 18 },
    barMitzvahParsha: 'עקב',
    wife: undefined,
    sons: [],
    status: 'pending',
  },
];
