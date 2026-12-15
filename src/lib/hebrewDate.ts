import * as Hebcal from '@hebcal/core';
import type { HebrewDate } from '../types';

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
      return parshaEvent.render('he').replace(/^פרשת\s*/, '') || 'לא ידוע';
    }
    return 'לא ידוע';
  } catch {
    return 'לא ידוע';
  }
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

export function getCurrentParsha(): string {
  try {
    const today = new Hebcal.HDate(new Date());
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
      return parshaEvent.render('he').replace(/^פרשת\s*/, '');
    }
    return '';
  } catch {
    return '';
  }
}

export function parshaMatchesWeek(memberParsha: string, weekParsha: string): boolean {
  if (!memberParsha || !weekParsha) return false;
  if (memberParsha === weekParsha) return true;
  const weekParts = weekParsha.split('-');
  const memberParts = memberParsha.split('-');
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

export function getWeeklyYahrzeits(members: import('../types').CommunityMember[]): YahrzeitHit[] {
  try {
    const today = new Hebcal.HDate(new Date());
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

export function hebrewDateFromGregorian(date: Date): HebrewDate {
  const hd = new Hebcal.HDate(date);
  return {
    year: hd.getFullYear(),
    month: hd.getMonth(),
    day: hd.getDate(),
  };
}
