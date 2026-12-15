import { useMemo, useEffect, useState } from 'react';
import * as Hebcal from '@hebcal/core';
import { BookOpen, Flame, Phone, Trophy, Star, CheckCircle, AlertTriangle, Loader } from 'lucide-react';
import type { CommunityMember, HebrewDate } from '../types';
import { formatHebrewName } from '../types';
import {
  getCurrentParsha,
  parshaMatchesWeek,
  formatHebrewDate,
  formatYahrzeit,
  getWeeklyYahrzeits,
} from '../lib/hebrewDate';

interface Props {
  members: CommunityMember[];
  managerName?: string;
}

const TRIBE_ORDER: Record<string, number> = { 'כהן': 0, 'לוי': 1, 'ישראל': 2 };
const TRIBE_COLOR: Record<string, string> = {
  'כהן': 'bg-blue-100 text-blue-800',
  'לוי': 'bg-purple-100 text-purple-800',
  'ישראל': 'bg-stone-100 text-stone-700',
};

// Event description prefixes to skip (non-holiday hebcal events)
const SKIP_PREFIXES = ['Parashat ', 'Havdalah', 'Candle lighting', 'Erev '];

export default function ManagerDashboard({ members, managerName }: Props) {
  const parsha = useMemo(() => getCurrentParsha(), []);

  const { shabbatLabel, todayLabel, weekHolidays } = useMemo(() => {
    try {
      const today = new Hebcal.HDate(new Date());
      const nextShabbat = today.onOrAfter(6);
      const shabbatHD: HebrewDate = { year: nextShabbat.getFullYear(), month: nextShabbat.getMonth(), day: nextShabbat.getDate() };
      const todayHD: HebrewDate   = { year: today.getFullYear(),       month: today.getMonth(),       day: today.getDate() };

      const fromAbs = today.abs();
      const toAbs   = nextShabbat.abs();

      // Pull all events for the Hebrew year with holidays enabled
      const events = Hebcal.calendar({
        year: today.getFullYear(),
        isHebrewYear: true,
        il: true,
        sedrot: false,
        noHolidays: false,
      });

      const holidays = events
        .filter(e => {
          const abs = e.getDate().abs();
          if (abs < fromAbs || abs > toAbs) return false;
          const desc = e.getDesc();
          return !SKIP_PREFIXES.some(p => desc.startsWith(p));
        })
        .map(e => e.render('he'));

      return {
        shabbatLabel: formatHebrewDate(shabbatHD),
        todayLabel:   formatHebrewDate(todayHD),
        weekHolidays: holidays,
      };
    } catch {
      return { shabbatLabel: '', todayLabel: '', weekHolidays: [] };
    }
  }, []);

  const honorees = useMemo(() =>
    members
      .filter(m => m.barMitzvahParsha && parshaMatchesWeek(m.barMitzvahParsha, parsha))
      .sort((a, b) => (TRIBE_ORDER[a.tribe ?? 'ישראל'] ?? 2) - (TRIBE_ORDER[b.tribe ?? 'ישראל'] ?? 2)),
    [members, parsha]
  );

  const yahrzeits = useMemo(() => getWeeklyYahrzeits(members), [members]);

  // Live health-check: compare library output against Hebcal public API
  type CheckStatus = 'loading' | 'ok' | 'mismatch' | 'error';
  const [checkStatus, setCheckStatus] = useState<CheckStatus>('loading');
  const [checkDetail, setCheckDetail] = useState('');

  useEffect(() => {
    const now = new Date();
    const url = `https://www.hebcal.com/converter?cfg=json&gy=${now.getFullYear()}&gm=${now.getMonth() + 1}&gd=${now.getDate()}&g2h=1`;
    fetch(url)
      .then(r => r.json())
      .then((data: { hy: number; hm: string; hd: number; events?: string[] }) => {
        const local = new Hebcal.HDate(now);
        const MONTH_EN: Record<number, string> = {
          1:'Nisan',2:'Iyyar',3:'Sivan',4:'Tamuz',5:'Av',6:'Elul',
          7:'Tishrei',8:'Cheshvan',9:'Kislev',10:'Tevet',11:'Shevat',12:'Adar',13:'Adar II',
        };
        const localMonthEn = MONTH_EN[local.getMonth()] ?? '';
        const match =
          local.getDate()      === data.hd &&
          local.getFullYear()  === data.hy &&
          localMonthEn === data.hm;

        if (match) {
          setCheckStatus('ok');
          setCheckDetail(`${data.hd} ${data.hm} ${data.hy}`);
        } else {
          setCheckStatus('mismatch');
          setCheckDetail(`ספרייה: ${local.getDate()} ${localMonthEn} ${local.getFullYear()} | API: ${data.hd} ${data.hm} ${data.hy}`);
        }
      })
      .catch(() => setCheckStatus('error'));
  }, []);

  return (
    <div className="flex flex-col gap-5" dir="rtl">

      {/* ── Hero: Parsha + Hebrew date ── */}
      <div className="bg-gradient-to-br from-amber-500 via-amber-600 to-yellow-600 rounded-3xl p-6 text-white shadow-lg">
        {managerName && (
          <p className="text-white/90 text-sm font-bold mb-3">שלום {managerName} 👋</p>
        )}
        <p className="text-amber-100 text-xs font-bold tracking-widest uppercase mb-1">מה צפוי השבת?</p>
        <h1 className="text-4xl font-black font-['Heebo'] leading-tight">
          פרשת {parsha || '—'}
        </h1>
        {shabbatLabel && (
          <p className="text-amber-100 text-base font-bold mt-2">{shabbatLabel}</p>
        )}
        {todayLabel && (
          <p className="text-amber-200 text-xs mt-0.5">היום: {todayLabel}</p>
        )}
        <div className="mt-2 flex items-center gap-1.5 text-[10px] font-bold">
          {checkStatus === 'loading' && (
            <span className="flex items-center gap-1 text-white/50">
              <Loader size={10} className="animate-spin" /> מאמת תאריך...
            </span>
          )}
          {checkStatus === 'ok' && (
            <span className="flex items-center gap-1 text-green-300" title={checkDetail}>
              <CheckCircle size={11} /> תאריך אומת מול hebcal.com ✓
            </span>
          )}
          {checkStatus === 'mismatch' && (
            <span className="flex items-center gap-1 text-red-300" title={checkDetail}>
              <AlertTriangle size={11} /> אי-התאמה: {checkDetail}
            </span>
          )}
          {checkStatus === 'error' && (
            <span className="flex items-center gap-1 text-white/40">
              <AlertTriangle size={11} /> לא ניתן לאמת (אין חיבור)
            </span>
          )}
        </div>
        {weekHolidays.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {weekHolidays.map((h, i) => (
              <span key={i} className="flex items-center gap-1 bg-white/20 border border-white/30 text-white text-xs font-bold px-2.5 py-1 rounded-full">
                <Star size={10} className="shrink-0" />
                {h}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* ── Aliyot ── */}
      <section className="bg-white rounded-3xl border border-amber-100 shadow-sm p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-extrabold text-stone-800 font-['Heebo'] flex items-center gap-2">
            <Trophy size={20} className="text-amber-500" />
            עולים לתורה
          </h2>
          <span className="text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200 px-2.5 py-1 rounded-full">
            {honorees.length} חברים
          </span>
        </div>

        {honorees.length > 0 ? (
          <div className="flex flex-col gap-2">
            {honorees.map(m => (
              <div key={m.id} className="flex items-center gap-3 border border-stone-100 rounded-2xl px-4 py-3 hover:bg-amber-50/40 transition-colors">
                <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
                  <span className="text-amber-700 font-black">{m.name.firstName[0]}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <p className="font-extrabold text-stone-800 font-['Heebo']">{formatHebrewName(m.name)}</p>
                    {m.tribe && (
                      <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${TRIBE_COLOR[m.tribe] ?? ''}`}>
                        {m.tribe}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-amber-500 font-semibold">פרשת {m.barMitzvahParsha}</p>
                </div>
                {m.phone && (
                  <a href={`tel:${m.phone}`} className="flex items-center gap-1 text-xs text-blue-500 font-mono shrink-0 hover:text-blue-700" dir="ltr">
                    <Phone size={12} />
                    {m.phone}
                  </a>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center text-stone-400">
            <BookOpen size={32} className="mx-auto mb-2 opacity-30" />
            <p className="font-bold text-sm">לא נמצאו חברים לפרשה זו</p>
          </div>
        )}
      </section>

      {/* ── Yahrzeits ── */}
      <section className="bg-white rounded-3xl border border-orange-100 shadow-sm p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-extrabold text-stone-800 font-['Heebo'] flex items-center gap-2">
            <Flame size={20} className="text-orange-400" />
            יארצייט השבוע
          </h2>
          <span className="text-xs font-bold bg-orange-50 text-orange-700 border border-orange-200 px-2.5 py-1 rounded-full">
            {yahrzeits.length} חברים
          </span>
        </div>

        {yahrzeits.length > 0 ? (
          <div className="flex flex-col gap-2">
            {yahrzeits.map((y, i) => (
              <div key={`${y.memberId}-${i}`} className="flex items-center gap-3 border border-stone-100 rounded-2xl px-4 py-3 hover:bg-orange-50/40 transition-colors">
                <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center shrink-0">
                  <Flame size={16} className="text-orange-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-extrabold text-stone-800 font-['Heebo']">{y.memberName}</p>
                  <p className="text-xs text-stone-500">{y.yahrzeitName}</p>
                </div>
                <div className="text-left shrink-0">
                  <p className="text-xs font-bold text-orange-600">{formatYahrzeit(y.day, y.month)}</p>
                  {y.memberPhone && (
                    <a href={`tel:${y.memberPhone}`} className="text-[10px] text-blue-400 font-mono hover:text-blue-600" dir="ltr">
                      {y.memberPhone}
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center text-stone-400">
            <Flame size={32} className="mx-auto mb-2 opacity-30" />
            <p className="font-bold text-sm">אין יארצייט השבוע</p>
          </div>
        )}
      </section>

    </div>
  );
}
