import { useMemo, useEffect, useState, useCallback } from 'react';
import * as Hebcal from '@hebcal/core';
import { Cake, Flame, Phone, Trophy, Star, CheckCircle, AlertTriangle, Loader, ChevronLeft, ChevronRight, RotateCcw, Printer, Heart, Sparkles } from 'lucide-react';
import type { CommunityMember, HebrewDate } from '../types';
import { formatHebrewName } from '../types';
import {
  getCurrentParsha,
  formatHebrewDate,
  formatYahrzeit,
  getWeeklyAliyot,
  getBarMitzvahParsha,
  parshaMatchesWeek,
} from '../lib/hebrewDate';

interface Props {
  members: CommunityMember[];
  managerName?: string;
  onSelectMember?: (member: CommunityMember) => void;
}

const stripNikud = (s: string) => s.replace(/[֑-ׇ]/g, '').replace(/\d+$/, '').trim();

const TRIBE_ORDER: Record<string, number> = { 'כהן': 0, 'לוי': 1, 'ישראל': 2 };
const TRIBE_COLOR: Record<string, string> = {
  'כהן': 'bg-blue-100 text-blue-800',
  'לוי': 'bg-purple-100 text-purple-800',
  'ישראל': 'bg-stone-100 text-stone-700',
};
const SKIP_PREFIXES = ['Parashat ', 'Havdalah', 'Candle lighting', 'Erev '];

const tribeSort = (a: { tribe?: string }, b: { tribe?: string }) =>
  (TRIBE_ORDER[a.tribe ?? 'ישראל'] ?? 2) - (TRIBE_ORDER[b.tribe ?? 'ישראל'] ?? 2);

export default function ManagerDashboard({ members, managerName, onSelectMember }: Props) {
  const [weekOffset, setWeekOffset] = useState(0);

  const baseDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + weekOffset * 7);
    return d;
  }, [weekOffset]);

  const parsha = useMemo(() => getCurrentParsha(baseDate), [baseDate]);

  const { shabbatLabel, todayLabel, weekHolidays } = useMemo(() => {
    try {
      const today = new Hebcal.HDate(baseDate);
      const nextShabbat = today.onOrAfter(6);
      const shabbatHD: HebrewDate = { year: nextShabbat.getFullYear(), month: nextShabbat.getMonth(), day: nextShabbat.getDate() };
      const todayHD: HebrewDate   = { year: today.getFullYear(), month: today.getMonth(), day: today.getDate() };
      const events = Hebcal.calendar({ year: today.getFullYear(), isHebrewYear: true, il: true, sedrot: false, noHolidays: false });
      const fromAbs = today.abs(), toAbs = nextShabbat.abs();
      const holidays = events
        .filter(e => { const a = e.getDate().abs(); return a >= fromAbs && a <= toAbs && !SKIP_PREFIXES.some(p => e.getDesc().startsWith(p)); })
        .map(e => e.render('he'));
      return { shabbatLabel: formatHebrewDate(shabbatHD), todayLabel: weekOffset === 0 ? formatHebrewDate(todayHD) : '', weekHolidays: holidays };
    } catch { return { shabbatLabel: '', todayLabel: '', weekHolidays: [] }; }
  }, [baseDate, weekOffset]);

  // ── Three sections with strict deduplication by memberId ──────────────────
  const { parshaSection, yahrzeitSection, birthdaySection, anniversarySection } = useMemo(() => {
    const usedIds = new Set<string>();

    // 1. Bar mitzvah parsha — member's own parsha + sons' parsha
    const parshaEntries: {
      member: CommunityMember;
      displayName: string;
      sonNote?: string;
      aliyahName: string;
      tribe?: string;
      parshaName: string;
    }[] = [];

    for (const m of members) {
      if (m.barMitzvahParsha && parshaMatchesWeek(m.barMitzvahParsha, parsha)) {
        parshaEntries.push({
          member: m,
          displayName: `${m.name.lastName} ${m.name.firstName}`,
          aliyahName: formatHebrewName(m.name),
          tribe: m.tribe,
          parshaName: m.barMitzvahParsha,
        });
        usedIds.add(m.id);
      }
      for (const son of m.sons ?? []) {
        if (!son.dateOfBirth) continue;
        const sp = getBarMitzvahParsha(son.dateOfBirth);
        if (sp !== 'לא ידוע' && parshaMatchesWeek(sp, parsha)) {
          parshaEntries.push({
            member: m,
            displayName: `${m.name.lastName} ${m.name.firstName}`,
            sonNote: `בנו ${son.firstName}`,
            aliyahName: `${son.firstName} בן ${m.name.firstName}`,
            tribe: m.tribe,
            parshaName: sp,
          });
          usedIds.add(m.id);
        }
      }
    }
    parshaEntries.sort(tribeSort);

    // 2. Yahrzeits (window: nextShabbat → +6 days), no duplicates
    const allAliyot = getWeeklyAliyot(members, baseDate);
    const yahrzeitMap = new Map<string, typeof allAliyot[0]>();
    for (const hit of allAliyot) {
      if (hit.type === 'yahrzeit' && !usedIds.has(hit.memberId) && !yahrzeitMap.has(hit.memberId)) {
        yahrzeitMap.set(hit.memberId, hit);
      }
    }
    const yahrzeitEntries = [...yahrzeitMap.values()].sort(tribeSort);
    yahrzeitMap.forEach((_, id) => usedIds.add(id));

    // 3. Birthdays — same window, no duplicates with sections 1 or 2
    const birthdayMap = new Map<string, typeof allAliyot[0]>();
    for (const hit of allAliyot) {
      if (hit.type === 'birthday' && !usedIds.has(hit.memberId) && !birthdayMap.has(hit.memberId)) {
        birthdayMap.set(hit.memberId, hit);
      }
    }
    const birthdayEntries = [...birthdayMap.values()].sort(tribeSort);
    birthdayMap.forEach((_, id) => usedIds.add(id));

    // 4. Wedding anniversaries — no duplicates with sections 1, 2 or 3
    const anniversaryMap = new Map<string, typeof allAliyot[0]>();
    for (const hit of allAliyot) {
      if (hit.type === 'anniversary' && !usedIds.has(hit.memberId) && !anniversaryMap.has(hit.memberId)) {
        anniversaryMap.set(hit.memberId, hit);
      }
    }
    const anniversaryEntries = [...anniversaryMap.values()].sort(tribeSort);

    return { parshaSection: parshaEntries, yahrzeitSection: yahrzeitEntries, birthdaySection: birthdayEntries, anniversarySection: anniversaryEntries };
  }, [members, parsha, baseDate]);

  const findMember = useCallback((id: string) => members.find(m => m.id === id), [members]);

  // All Shabbatot of the current Hebrew year (Tishrei 1 → next Tishrei 1)
  const { allShabbatot, todayNextShabbatAbs } = useMemo(() => {
    try {
      const today = new Date();
      const hToday = new Hebcal.HDate(today);
      const hebrewYear = hToday.getFullYear();
      const events = Hebcal.calendar({ year: hebrewYear, isHebrewYear: true, il: true, sedrot: true });

      const parshaByAbs = new Map<number, string>();
      const holidayByAbs = new Map<number, string>();
      for (const e of events) {
        const abs = e.getDate().abs();
        const desc = e.getDesc();
        if (desc.startsWith('Parashat ')) {
          const name = e.render('he').replace(/־/g, '-').replace(/[֑-ׇ]/g, '').replace(/^פרשת\s*/, '').trim();
          parshaByAbs.set(abs, name);
        } else if (!SKIP_PREFIXES.some(p => desc.startsWith(p)) && !holidayByAbs.has(abs)) {
          holidayByAbs.set(abs, stripNikud(e.render('he')));
        }
      }

      const rh = new Hebcal.HDate(1, 7, hebrewYear);
      const rhNext = new Hebcal.HDate(1, 7, hebrewYear + 1);
      const todayShabbatAbs = hToday.onOrAfter(6).abs();

      const shabbatot: { absDate: number; label: string }[] = [];
      let cur = rh.onOrAfter(6);
      while (cur.abs() < rhNext.abs()) {
        const abs = cur.abs();
        const parsha = parshaByAbs.get(abs);
        const holiday = holidayByAbs.get(abs);
        const hd: HebrewDate = { year: cur.getFullYear(), month: cur.getMonth(), day: cur.getDate() };
        const dateStr = formatHebrewDate(hd);
        const name = parsha ?? holiday ?? '';
        shabbatot.push({ absDate: abs, label: name ? `${name} — ${dateStr}` : dateStr });
        cur = new Hebcal.HDate(abs + 7);
      }
      return { allShabbatot: shabbatot, todayNextShabbatAbs: todayShabbatAbs };
    } catch { return { allShabbatot: [], todayNextShabbatAbs: 0 }; }
  }, []);

  // Health-check
  type CheckStatus = 'loading' | 'ok' | 'mismatch' | 'error';
  const [checkStatus, setCheckStatus] = useState<CheckStatus>('loading');
  const [checkDetail, setCheckDetail] = useState('');
  useEffect(() => {
    const now = new Date();
    const url = `https://www.hebcal.com/converter?cfg=json&gy=${now.getFullYear()}&gm=${now.getMonth() + 1}&gd=${now.getDate()}&g2h=1`;
    fetch(url).then(r => r.json()).then((data: { hy: number; hm: string; hd: number }) => {
      const local = new Hebcal.HDate(now);
      const EN: Record<number, string> = { 1:'Nisan',2:'Iyyar',3:'Sivan',4:'Tamuz',5:'Av',6:'Elul',7:'Tishrei',8:'Cheshvan',9:'Kislev',10:'Tevet',11:'Shevat',12:'Adar',13:'Adar II' };
      const m = EN[local.getMonth()] ?? '';
      if (local.getDate() === data.hd && local.getFullYear() === data.hy && m === data.hm) {
        setCheckStatus('ok'); setCheckDetail(`${data.hd} ${data.hm} ${data.hy}`);
      } else {
        setCheckStatus('mismatch'); setCheckDetail(`ספרייה: ${local.getDate()} ${m} ${local.getFullYear()} | API: ${data.hd} ${data.hm} ${data.hy}`);
      }
    }).catch(() => setCheckStatus('error'));
  }, []);

  // ── Shared row renderer ────────────────────────────────────────────────────
  const MemberRow = ({
    member, displayName, sonNote, aliyahName, tribe, sublabel, sublabelColor, avatarBg, avatarIcon,
  }: {
    member: CommunityMember; displayName: string; sonNote?: string; aliyahName: string;
    tribe?: string; sublabel: string; sublabelColor: string; avatarBg: string; avatarIcon: React.ReactNode;
  }) => (
    <div
      onClick={() => onSelectMember?.(member)}
      className={`flex items-center gap-3 border border-stone-100 rounded-2xl px-4 py-3 transition-colors ${onSelectMember ? 'cursor-pointer hover:bg-stone-50 active:scale-[0.99]' : ''}`}
    >
      <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${avatarBg}`}>
        {avatarIcon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <p className="font-extrabold text-stone-800 font-['Heebo']">
            {displayName}{sonNote ? ` — ${sonNote}` : ''}
          </p>
          {tribe && <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${TRIBE_COLOR[tribe] ?? ''}`}>{tribe}</span>}
        </div>
        <p className="text-[11px] text-stone-400 font-semibold leading-tight">{aliyahName}</p>
        <p className={`text-xs font-semibold mt-0.5 ${sublabelColor}`}>{sublabel}</p>
      </div>
      {member.phone && (
        <a href={`tel:${member.phone}`} onClick={e => e.stopPropagation()} className="flex items-center gap-1 text-xs text-blue-500 font-mono shrink-0 hover:text-blue-700" dir="ltr">
          <Phone size={12} />{member.phone}
        </a>
      )}
    </div>
  );

  const EmptyRow = ({ icon, text }: { icon: React.ReactNode; text: string }) => (
    <div className="py-6 text-center text-stone-400 flex flex-col items-center gap-2">
      <div className="opacity-25">{icon}</div>
      <p className="font-bold text-sm">{text}</p>
    </div>
  );

  return (
    <div className="flex flex-col gap-5" dir="rtl">

      {/* Print button */}
      <div className="no-print flex justify-start">
        <button onClick={() => window.print()} className="flex items-center gap-2 text-sm font-extrabold text-stone-500 hover:text-amber-700 border border-stone-200 hover:border-amber-300 bg-white px-4 py-2 rounded-xl transition-all shadow-sm">
          <Printer size={15} /> הדפס דוח שבועי
        </button>
      </div>

      {/* ── Hero ── */}
      <div className="bg-gradient-to-br from-amber-500 via-amber-600 to-yellow-600 rounded-3xl p-6 text-white shadow-lg">
        {managerName && weekOffset === 0 && <p className="no-print text-white/90 text-sm font-bold mb-3">שלום {managerName} 👋</p>}
        <p className="no-print text-amber-100 text-xs font-bold tracking-widest uppercase mb-1">מה צפוי השבת?</p>
        <h1 className="text-4xl font-black font-['Heebo'] leading-tight">
          {parsha || (weekHolidays.length > 0 ? stripNikud(weekHolidays[0]) : '—')}
        </h1>
        {shabbatLabel && <p className="text-amber-100 text-base font-bold mt-2">{shabbatLabel}</p>}
        {todayLabel   && <p className="text-amber-200 text-xs mt-0.5">היום: {todayLabel}</p>}

        {/* Week nav */}
        <div className="no-print mt-3 flex items-center gap-2" dir="ltr">
          <button onClick={() => setWeekOffset(o => o - 1)} className="flex items-center justify-center w-7 h-7 rounded-full bg-white/20 hover:bg-white/35 transition-colors shrink-0"><ChevronLeft size={16} /></button>
          <select
            value={todayNextShabbatAbs + weekOffset * 7}
            onChange={e => setWeekOffset(Math.round((parseInt(e.target.value) - todayNextShabbatAbs) / 7))}
            dir="rtl"
            className="flex-1 text-xs font-bold bg-white text-amber-800 border border-amber-200 rounded-xl px-2 py-1.5 cursor-pointer shadow-sm min-w-0"
          >
            {allShabbatot.map(s => (
              <option key={s.absDate} value={s.absDate}>{s.label}</option>
            ))}
          </select>
          <button onClick={() => setWeekOffset(o => o + 1)} className="flex items-center justify-center w-7 h-7 rounded-full bg-white/20 hover:bg-white/35 transition-colors shrink-0"><ChevronRight size={16} /></button>
          {weekOffset !== 0 && <button onClick={() => setWeekOffset(0)} className="flex items-center justify-center w-7 h-7 rounded-full bg-white/20 hover:bg-white/35 transition-colors shrink-0" title="חזור לשבת הנוכחית"><RotateCcw size={13} /></button>}
        </div>

        {/* Health check */}
        <div className="no-print mt-2 flex items-center gap-1.5 text-[10px] font-bold">
          {checkStatus === 'loading' && <span className="flex items-center gap-1 text-white/50"><Loader size={10} className="animate-spin" /> מאמת תאריך...</span>}
          {checkStatus === 'ok'      && <span className="flex items-center gap-1 text-green-300" title={checkDetail}><CheckCircle size={11} /> תאריך אומת מול hebcal.com ✓</span>}
          {checkStatus === 'mismatch'&& <span className="flex items-center gap-1 text-red-300" title={checkDetail}><AlertTriangle size={11} /> אי-התאמה: {checkDetail}</span>}
          {checkStatus === 'error'   && <span className="flex items-center gap-1 text-white/40"><AlertTriangle size={11} /> לא ניתן לאמת (אין חיבור)</span>}
        </div>

        {weekHolidays.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {weekHolidays.map((h, i) => (
              <span key={i} className="flex items-center gap-1 bg-white/20 border border-white/30 text-white text-xs font-bold px-2.5 py-1 rounded-full">
                <Star size={10} className="shrink-0" />{stripNikud(h)}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* ── Section 1: פרשת בר מצווה (regular Shabbat only) ── */}
      {parsha ? (
        <section className="bg-white rounded-3xl border border-amber-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-lg font-extrabold text-stone-800 font-['Heebo'] flex items-center gap-2">
              <Trophy size={18} className="text-amber-500" /> פרשת בר מצווה
            </h2>
            <span className="text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200 px-2.5 py-1 rounded-full">{parshaSection.length}</span>
          </div>
          <p className="text-[10px] text-stone-400 font-semibold mb-3">חברים ובניהם שפרשת הבר מצווה שלהם השבוע</p>
          <div className="flex flex-col gap-2">
            {parshaSection.length > 0 ? parshaSection.map((e, i) => (
              <MemberRow key={`parsha-${e.member.id}-${i}`}
                member={e.member} displayName={e.displayName} sonNote={e.sonNote}
                aliyahName={e.aliyahName} tribe={e.tribe}
                sublabel={`פרשת ${e.parshaName}`} sublabelColor="text-amber-600"
                avatarBg="bg-amber-100" avatarIcon={<Trophy size={16} className="text-amber-500" />}
              />
            )) : <EmptyRow icon={<Trophy size={32} />} text="אין בר מצווה לפרשה זו" />}
          </div>
        </section>
      ) : weekHolidays.length > 0 ? (
        /* ── Holiday aliyot section ── */
        <section className="bg-white rounded-3xl border border-indigo-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-lg font-extrabold text-stone-800 font-['Heebo'] flex items-center gap-2">
              <Sparkles size={18} className="text-indigo-500" /> עלייות חג
            </h2>
            <div className="flex gap-1 flex-wrap justify-end">
              {weekHolidays.map((h, i) => (
                <span key={i} className="text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded-full">{stripNikud(h)}</span>
              ))}
            </div>
          </div>
          <p className="text-[10px] text-stone-400 font-semibold mb-4">קריאת התורה מיוחדת לחג — עולים לפי שבט</p>

          {/* Kohanim */}
          {(() => {
            const kohanim = members.filter(m => m.tribe === 'כהן' && m.status === 'approved');
            return kohanim.length > 0 ? (
              <div className="mb-4">
                <p className="text-xs font-black text-blue-700 bg-blue-50 border border-blue-100 rounded-xl px-3 py-1 mb-2 inline-block">כהנים ({kohanim.length})</p>
                <div className="flex flex-col gap-1.5">
                  {kohanim.sort((a, b) => a.name.lastName.localeCompare(b.name.lastName, 'he')).map(m => (
                    <div key={m.id} onClick={() => onSelectMember?.(m)}
                      className={`flex items-center gap-3 border border-stone-100 rounded-2xl px-4 py-2.5 transition-colors ${onSelectMember ? 'cursor-pointer hover:bg-blue-50/60' : ''}`}>
                      <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                        <span className="text-blue-700 font-black text-sm">{m.name.firstName[0]}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-extrabold text-stone-800 text-sm font-['Heebo']">{m.name.lastName} {m.name.firstName}</p>
                        <p className="text-[11px] text-stone-400">{formatHebrewName(m.name)}</p>
                      </div>
                      {m.phone && <a href={`tel:${m.phone}`} onClick={e => e.stopPropagation()} className="text-xs text-blue-500 font-mono hover:text-blue-700" dir="ltr">{m.phone}</a>}
                    </div>
                  ))}
                </div>
              </div>
            ) : null;
          })()}

          {/* Leviim */}
          {(() => {
            const leviim = members.filter(m => m.tribe === 'לוי' && m.status === 'approved');
            return leviim.length > 0 ? (
              <div>
                <p className="text-xs font-black text-purple-700 bg-purple-50 border border-purple-100 rounded-xl px-3 py-1 mb-2 inline-block">לויים ({leviim.length})</p>
                <div className="flex flex-col gap-1.5">
                  {leviim.sort((a, b) => a.name.lastName.localeCompare(b.name.lastName, 'he')).map(m => (
                    <div key={m.id} onClick={() => onSelectMember?.(m)}
                      className={`flex items-center gap-3 border border-stone-100 rounded-2xl px-4 py-2.5 transition-colors ${onSelectMember ? 'cursor-pointer hover:bg-purple-50/60' : ''}`}>
                      <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center shrink-0">
                        <span className="text-purple-700 font-black text-sm">{m.name.firstName[0]}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-extrabold text-stone-800 text-sm font-['Heebo']">{m.name.lastName} {m.name.firstName}</p>
                        <p className="text-[11px] text-stone-400">{formatHebrewName(m.name)}</p>
                      </div>
                      {m.phone && <a href={`tel:${m.phone}`} onClick={e => e.stopPropagation()} className="text-xs text-purple-500 font-mono hover:text-purple-700" dir="ltr">{m.phone}</a>}
                    </div>
                  ))}
                </div>
              </div>
            ) : null;
          })()}
        </section>
      ) : null}

      {/* ── Section 2: יארצייטות ── */}
      <section className="bg-white rounded-3xl border border-orange-100 shadow-sm p-5">
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-lg font-extrabold text-stone-800 font-['Heebo'] flex items-center gap-2">
            <Flame size={18} className="text-orange-400" /> יארצייטים
          </h2>
          <span className="text-xs font-bold bg-orange-50 text-orange-700 border border-orange-200 px-2.5 py-1 rounded-full">{yahrzeitSection.length}</span>
        </div>
        <p className="text-[10px] text-stone-400 font-semibold mb-3">יארצייט בשבוע שלאחר השבת — עולים בשבת הקרובה</p>
        <div className="flex flex-col gap-2">
          {yahrzeitSection.length > 0 ? yahrzeitSection.map((hit, i) => {
            const member = findMember(hit.memberId)!;
            return (
              <MemberRow key={`yahrzeit-${hit.memberId}-${i}`}
                member={member} displayName={`${hit.memberName.lastName} ${hit.memberName.firstName}`}
                aliyahName={formatHebrewName(hit.memberName)} tribe={hit.tribe}
                sublabel={`${hit.eventLabel} — ${formatYahrzeit(hit.day, hit.month)}`} sublabelColor="text-orange-500"
                avatarBg="bg-orange-100" avatarIcon={<Flame size={16} className="text-orange-500" />}
              />
            );
          }) : <EmptyRow icon={<Flame size={32} />} text="אין יארצייט בשבוע הבא" />}
        </div>
      </section>

      {/* ── Section 3: ימי הולדת ── */}
      <section className="bg-white rounded-3xl border border-green-100 shadow-sm p-5">
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-lg font-extrabold text-stone-800 font-['Heebo'] flex items-center gap-2">
            <Cake size={18} className="text-green-500" /> ימי הולדת
          </h2>
          <span className="text-xs font-bold bg-green-50 text-green-700 border border-green-200 px-2.5 py-1 rounded-full">{birthdaySection.length}</span>
        </div>
        <p className="text-[10px] text-stone-400 font-semibold mb-3">יום הולדת בשבוע שלאחר השבת — עולים בשבת הקרובה</p>
        <div className="flex flex-col gap-2">
          {birthdaySection.length > 0 ? birthdaySection.map((hit, i) => {
            const member = findMember(hit.memberId)!;
            return (
              <MemberRow key={`birthday-${hit.memberId}-${i}`}
                member={member} displayName={`${hit.memberName.lastName} ${hit.memberName.firstName}`}
                aliyahName={formatHebrewName(hit.memberName)} tribe={hit.tribe}
                sublabel={`${hit.eventLabel} — ${formatYahrzeit(hit.day, hit.month)}`} sublabelColor="text-green-600"
                avatarBg="bg-green-100" avatarIcon={<Cake size={16} className="text-green-500" />}
              />
            );
          }) : <EmptyRow icon={<Cake size={32} />} text="אין ימי הולדת בשבוע הבא" />}
        </div>
      </section>

      {/* ── Section 4: ימי נישואין ── */}
      <section className="bg-white rounded-3xl border border-pink-100 shadow-sm p-5">
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-lg font-extrabold text-stone-800 font-['Heebo'] flex items-center gap-2">
            <Heart size={18} className="text-pink-500" /> ימי נישואין
          </h2>
          <span className="text-xs font-bold bg-pink-50 text-pink-700 border border-pink-200 px-2.5 py-1 rounded-full">{anniversarySection.length}</span>
        </div>
        <p className="text-[10px] text-stone-400 font-semibold mb-3">יום נישואין בשבוע שלאחר השבת — עולים בשבת הקרובה</p>
        <div className="flex flex-col gap-2">
          {anniversarySection.length > 0 ? anniversarySection.map((hit, i) => {
            const member = findMember(hit.memberId)!;
            return (
              <MemberRow key={`anniversary-${hit.memberId}-${i}`}
                member={member} displayName={`${hit.memberName.lastName} ${hit.memberName.firstName}`}
                aliyahName={formatHebrewName(hit.memberName)} tribe={hit.tribe}
                sublabel={`יום נישואין — ${formatYahrzeit(hit.day, hit.month)}`} sublabelColor="text-pink-500"
                avatarBg="bg-pink-100" avatarIcon={<Heart size={16} className="text-pink-500" />}
              />
            );
          }) : <EmptyRow icon={<Heart size={32} />} text="אין ימי נישואין בשבוע הבא" />}
        </div>
      </section>

    </div>
  );
}
