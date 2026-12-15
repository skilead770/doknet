import { readFileSync, writeFileSync } from 'fs';
import { resolve } from 'path';

const HEB_TO_NUM: Record<string, number> = {
  'א':1,'ב':2,'ג':3,'ד':4,'ה':5,'ו':6,'ז':7,'ח':8,'ט':9,
  'י':10,'יא':11,'יב':12,'יג':13,'יד':14,'טו':15,'טז':16,
  'יז':17,'יח':18,'יט':19,'כ':20,'כא':21,'כב':22,'כג':23,
  'כד':24,'כה':25,'כו':26,'כז':27,'כח':28,'כט':29,'ל':30,
};

const MONTH_TO_NUM: Record<string, number> = {
  'ניסן':1,'נסן':1,'אייר':2,'סיוון':3,'סיון':3,'תמוז':4,'אב':5,'אלול':6,
  'תשרי':7,'חשוון':8,'חשון':8,'כסלו':9,'טבת':10,'שבט':11,
  'אדר':12,'אדרא':12,'אדרב':13,
};

function parseDay(raw: string): number | null {
  const clean = raw.replace(/['"״׳`\s]/g, '');
  return HEB_TO_NUM[clean] ?? null;
}

function parseMonth(raw: string): number | null {
  const m = raw.replace(/^[בהו]/, '').replace(/['"\s]/g, '');
  return MONTH_TO_NUM[m] ?? null;
}

function parseDate(str: string): { day: number; month: number } | null {
  if (!str.trim()) return null;
  const s = str.replace(/\(.*?\)/g, '').replace(/\s*[-–].*$/, '').trim();
  const parts = s.split(/\s+/);
  if (parts.length < 2) return null;
  const monthStr = parts[parts.length - 1];
  const dayStr = parts.slice(0, -1).join('');
  const day = parseDay(dayStr);
  const month = parseMonth(monthStr);
  if (!day || !month) return null;
  return { day, month };
}

function parseYahrzeits(cell: string, label: string): { name: string; day: number; month: number }[] {
  if (!cell.trim()) return [];
  // split on comma but not inside parens
  const entries: string[] = [];
  let depth = 0, cur = '';
  for (const ch of cell) {
    if (ch === '(') { depth++; cur += ch; }
    else if (ch === ')') { depth--; cur += ch; }
    else if (ch === ',' && depth === 0) { entries.push(cur.trim()); cur = ''; }
    else cur += ch;
  }
  if (cur.trim()) entries.push(cur.trim());

  return entries.flatMap(p => {
    const parenMatch = p.match(/^\(([^)]+)\)/);
    const datePart = parenMatch ? parenMatch[1].replace(/[-–].*$/, '').trim() : p;
    const d = parseDate(datePart);
    return d ? [{ name: label, ...d }] : [];
  });
}

function parseName(hebName: string): { firstName: string; fatherName: string } {
  const idx = hebName.indexOf(' בן ');
  if (idx === -1) return { firstName: hebName.trim(), fatherName: '' };
  const firstName = hebName.slice(0, idx).trim();
  const fatherRaw = hebName.slice(idx + 4).trim();
  const fatherName = fatherRaw.replace(/\s*ה(כהן|לוי)$/, '').trim();
  return { firstName, fatherName };
}

function parseTribe(t: string): 'כהן' | 'לוי' | 'ישראל' | undefined {
  const v = t.trim().replace(/\s+/g, '');
  if (v === 'כהן') return 'כהן';
  if (v === 'לוי') return 'לוי';
  if (v === 'ישראל') return 'ישראל';
  return undefined;
}

// Normalize parsha name from CSV to match PARSHIOT list
function normalizeParsha(raw: string): string {
  if (!raw.trim()) return '';
  return raw.trim()
    .replace(/\s+/g, ' ')
    // spacing variants
    .replace(/מטות מסעי/, 'מטות-מסעי')
    .replace(/בהר בחוקותי/, 'בהר-בחוקותי')
    .replace(/אחרי מות קדושים/, 'אחרי מות-קדושים')
    .replace(/תזריע מצורע/, 'תזריע-מצורע')
    .replace(/ויקהל פקודי/, 'ויקהל-פקודי')
    .replace(/נ[יצ]צ?בים[\s-]וילך/, 'נצבים-וילך')
    .replace(/כי תבא/, 'כי תבוא')
    .replace(/כי תבוא/, 'כי תבוא');
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let cur = '', inQ = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
      else inQ = !inQ;
    } else if (c === ',' && !inQ) { result.push(cur); cur = ''; }
    else cur += c;
  }
  result.push(cur);
  return result;
}

const csv = readFileSync(resolve('./docs/doknet-1st-source.csv'), 'utf-8');
const lines = csv.split('\n').map(l => l.trim()).filter(Boolean);
const rows = lines.slice(1);

const members: object[] = [];
let n = 1;
let skipped = 0;

for (const line of rows) {
  const c = parseCSVLine(line);
  const lastName  = c[0]?.trim() ?? '';
  const hebName   = c[3]?.trim() ?? '';
  const tribeStr  = c[4]?.trim() ?? '';
  const dobStr    = c[5]?.trim() ?? '';
  const parshaRaw = c[6]?.trim() ?? '';
  const yz1       = c[7]?.trim() ?? '';
  const yz2       = c[8]?.trim() ?? '';
  const yz3       = c[9]?.trim() ?? '';

  if (!lastName && !hebName) { skipped++; continue; }

  const { firstName, fatherName } = parseName(hebName);
  const displayName = firstName || (c[1]?.trim() ?? '');

  if (!displayName && !lastName) { skipped++; continue; }

  const tribe = parseTribe(tribeStr);
  const dob   = parseDate(dobStr);
  const parsha = normalizeParsha(parshaRaw);
  const yahrzeits = [
    ...parseYahrzeits(yz1, 'יארצייט'),
    ...parseYahrzeits(yz2, 'יארצייט (אבא)'),
    ...parseYahrzeits(yz3, 'יארצייט (אשה)'),
  ];

  const member: Record<string, unknown> = {
    id: `member_${String(n++).padStart(3, '0')}`,
    name: { firstName: displayName, lastName, fatherName, gender: 'male' },
    phone: '',
    sons: [],
    status: 'approved',
  };
  if (tribe) member.tribe = tribe;
  if (dob) member.dateOfBirth = dob;
  if (parsha) member.barMitzvahParsha = parsha;
  if (yahrzeits.length) member.yahrzeits = yahrzeits;

  members.push(member);
}

const out = `// AUTO-GENERATED from docs/doknet-1st-source.csv — do not edit manually
import type { CommunityMember } from '../types';

export const MEMBERS_DATA: CommunityMember[] = ${JSON.stringify(members, null, 2)} as CommunityMember[];
`;

writeFileSync(resolve('./src/data/membersData.ts'), out, 'utf-8');
console.log(`Generated ${members.length} members → src/data/membersData.ts (skipped ${skipped} empty rows)`);
