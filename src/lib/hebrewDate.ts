import * as Hebcal from '@hebcal/core';
import type { HebrewDate, HebrewName, CommunityMember } from '../types';

export const MONTH_NAMES: Record<number, string> = {
  1: 'ניסן', 2: 'אייר', 3: 'סיוון', 4: 'תמוז', 5: 'אב', 6: 'אלול',
  7: 'תשרי', 8: 'חשוון', 9: 'כסלו', 10: 'טבת', 11: 'שבט', 12: 'אדר', 13: 'אדר ב׳',
};

export const HEB_NUMS = [
  '', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט', 'י',
  'יא', 'יב', 'יג', 'יד', 'טו', 'טז', 'יז', 'יח', 'יט', 'כ',
  'כא', 'כב', 'כג', 'כד', 'כה', 'כו', 'כז', 'כח', 'כט', 'ל',
];

export function formatHebrewDate(d: HebrewDate): string {
  const day = HEB_NUMS[d.day] ?? String(d.day);
  const month = MONTH_NAMES[d.month] ?? String(d.month);
  if (!d.year) return `${day}׳ ${month}`;
  const yearStr = Hebcal.gematriya(d.year);
  return `${day}׳ ${month} ${yearStr}`;
}

const calendarCache = new Map<number, Hebcal.Event[]>();

function getCalendarForYear(hebrewYear: number): Hebcal.Event[] {
  if (!calendarCache.has(hebrewYear)) {
    const events = Hebcal.calendar({
      year: hebrewYear,
      isHebrewYear: true,
      il: true,
      sedrot: true,
    });
    calendarCache.set(hebrewYear, events);
  }
  return calendarCache.get(hebrewYear)!;
}

export function getBarMitzvahParsha(dob: HebrewDate): string {
  if (!dob.year) return 'לא ידוע';
  try {
    const hdate = new Hebcal.HDate(dob.day, dob.month, dob.year);
    const bmYear = dob.year + 13;
    const bmDate = new Hebcal.HDate(hdate.getDate(), hdate.getMonth(), bmYear);
    const shabbat = bmDate.onOrAfter(6); // next Shabbat on or after bar mitzvah date

    const events = getCalendarForYear(shabbat.getFullYear());
    const parshaEvent = events.find(
      e => e.getDate().abs() === shabbat.abs() && e.getDesc().startsWith('Parashat ')
    );

    if (parshaEvent) {
      return normParsha(parshaEvent.render('he')) || 'לא ידוע';
    }
    return 'לא ידוע';
  } catch {
    return 'לא ידוע';
  }
}

// Normalize a parsha name: replace Hebrew maqaf ־ with ASCII - FIRST (it falls inside the
// nikud Unicode range so must be converted before stripping), then strip nikud, then prefix.
function normParsha(s: string): string {
  return s
    .replace(/־/g, '-')
    .replace(/[֑-ׇ]/g, '')
    .replace(/^פרשת\s*/, '')
    .trim();
}

export function formatYahrzeit(day: number, month: number): string {
  const d = HEB_NUMS[day] ?? String(day);
  const m = MONTH_NAMES[month] ?? String(month);
  return `${d}׳ ${m}`;
}

export const PARSHIOT = [
  'בראשית','נח','לך לך','וירא','חיי שרה','תולדות','ויצא','וישלח','וישב','מקץ','ויגש','ויחי',
  'שמות','וארא','בא','בשלח','יתרו','משפטים','תרומה','תצוה','כי תשא','ויקהל','פקודי',
  'ויקרא','צו','שמיני','תזריע','מצורע','אחרי מות','קדושים','אמור','בהר','בחוקותי',
  'במדבר','נשא','בהעלותך','שלח','קרח','חוקת','בלק','פינחס','מטות','מסעי',
  'דברים','ואתחנן','עקב','ראה','שופטים','כי תצא','כי תבוא','נצבים','וילך','האזינו','וזאת הברכה',
  'ויקהל-פקודי','תזריע-מצורע','אחרי מות-קדושים','בהר-בחוקותי','מטות-מסעי','נצבים-וילך',
];

export function getCurrentParsha(baseDate?: Date): string {
  try {
    const today = new Hebcal.HDate(baseDate ?? new Date());
    const nextShabbat = today.onOrAfter(6);
    const events = Hebcal.calendar({
      year: nextShabbat.getFullYear(),
      isHebrewYear: true,
      il: true,
      sedrot: true,
    });
    const shabbatAbs = nextShabbat.abs();
    const parshaEvent = events.find(
      e => e.getDate().abs() === shabbatAbs && e.getDesc().startsWith('Parashat ')
    );
    if (parshaEvent) {
      return normParsha(parshaEvent.render('he'));
    }
    return '';
  } catch {
    return '';
  }
}

export function parshaMatchesWeek(memberParsha: string, weekParsha: string): boolean {
  const wp = normParsha(weekParsha);
  const mp = normParsha(memberParsha);
  if (!wp || !mp) return false;
  if (wp === mp) return true;
  const weekParts = wp.split('-');
  const memberParts = mp.split('-');
  return weekParts.some(w => memberParts.some(m => m === w));
}

export interface YahrzeitHit {
  memberId: string;
  memberName: string;
  memberPhone: string;
  yahrzeitName: string;
  day: number;
  month: number;
}

export function getWeeklyYahrzeits(members: import('../types').CommunityMember[], baseDate?: Date): YahrzeitHit[] {
  try {
    const today = new Hebcal.HDate(baseDate ?? new Date());
    const nextShabbat = today.onOrAfter(6);
    const fromAbs = today.abs();
    const toAbs = nextShabbat.abs();
    const curYear = today.getFullYear();

    const hits: YahrzeitHit[] = [];
    for (const m of members) {
      if (!m.yahrzeits?.length) continue;
      for (const y of m.yahrzeits) {
        for (const yr of [curYear, curYear + 1]) {
          try {
            const hd = new Hebcal.HDate(y.day, y.month, yr);
            const abs = hd.abs();
            if (abs >= fromAbs && abs <= toAbs) {
              hits.push({
                memberId: m.id,
                memberName: `${m.name.lastName} ${m.name.firstName}`,
                memberPhone: m.phone,
                yahrzeitName: y.name,
                day: y.day,
                month: y.month,
              });
              break;
            }
          } catch { /* invalid date (e.g. Adar in non-leap year) */ }
        }
      }
    }
    return hits;
  } catch {
    return [];
  }
}

export interface AliyotHit {
  memberId: string;
  memberName: HebrewName;
  memberPhone: string;
  tribe?: string;
  type: 'birthday' | 'yahrzeit' | 'anniversary';
  eventLabel: string;   // e.g. "יום הולדת", "יום הולדת בנו יוסף", "יארצייט אבא ז״ל"
  day: number;
  month: number;
  absDate: number;
}

// Returns members who get an aliyah on the UPCOMING Shabbat because their
// birthday or yahrzeit falls in the week that follows it (Shabbat – Friday).
export function getWeeklyAliyot(members: CommunityMember[], baseDate?: Date): AliyotHit[] {
  try {
    const today = new Hebcal.HDate(baseDate ?? new Date());
    const nextShabbat = today.onOrAfter(6);
    const fromAbs = nextShabbat.abs();       // this coming Shabbat
    const toAbs   = nextShabbat.abs() + 6;  // following Friday
    const curYear = today.getFullYear();
    const hits: AliyotHit[] = [];

    const checkDate = (day: number, month: number): number | null => {
      for (const yr of [curYear, curYear + 1]) {
        try {
          const abs = new Hebcal.HDate(day, month, yr).abs();
          if (abs >= fromAbs && abs <= toAbs) return abs;
        } catch { /* leap-year Adar edge cases */ }
      }
      return null;
    };

    for (const m of members) {
      // Member's own Hebrew birthday
      if (m.dateOfBirth?.day && m.dateOfBirth?.month) {
        const abs = checkDate(m.dateOfBirth.day, m.dateOfBirth.month);
        if (abs !== null) {
          hits.push({
            memberId: m.id, memberName: m.name, memberPhone: m.phone, tribe: m.tribe,
            type: 'birthday', eventLabel: 'יום הולדת',
            day: m.dateOfBirth.day, month: m.dateOfBirth.month, absDate: abs,
          });
        }
      }

      // Sons' birthdays
      for (const son of m.sons ?? []) {
        if (son.dateOfBirth?.day && son.dateOfBirth?.month) {
          const abs = checkDate(son.dateOfBirth.day, son.dateOfBirth.month);
          if (abs !== null) {
            hits.push({
              memberId: m.id, memberName: m.name, memberPhone: m.phone, tribe: m.tribe,
              type: 'birthday', eventLabel: `יום הולדת בנו ${son.firstName}`,
              day: son.dateOfBirth.day, month: son.dateOfBirth.month, absDate: abs,
            });
          }
        }
      }

      // Yahrzeits
      for (const y of m.yahrzeits ?? []) {
        const abs = checkDate(y.day, y.month);
        if (abs !== null) {
          hits.push({
            memberId: m.id, memberName: m.name, memberPhone: m.phone, tribe: m.tribe,
            type: 'yahrzeit', eventLabel: y.name.startsWith('יארצייט') ? y.name : `יארצייט ${y.name}`,
            day: y.day, month: y.month, absDate: abs,
          });
        }
      }

      // Wedding anniversary
      if (m.weddingAnniversary?.day && m.weddingAnniversary?.month) {
        const abs = checkDate(m.weddingAnniversary.day, m.weddingAnniversary.month);
        if (abs !== null) {
          hits.push({
            memberId: m.id, memberName: m.name, memberPhone: m.phone, tribe: m.tribe,
            type: 'anniversary', eventLabel: 'יום נישואין',
            day: m.weddingAnniversary.day, month: m.weddingAnniversary.month, absDate: abs,
          });
        }
      }
    }

    return hits;
  } catch {
    return [];
  }
}

export function hebrewDateFromGregorian(date: Date): HebrewDate {
  const hd = new Hebcal.HDate(date);
  return {
    year: hd.getFullYear(),
    month: hd.getMonth(),
    day: hd.getDate(),
  };
}
