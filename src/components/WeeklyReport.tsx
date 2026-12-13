import { useState, useMemo } from 'react';
import * as Hebcal from '@hebcal/core';
import { BookOpen, Phone, Trophy } from 'lucide-react';
import type { CommunityMember, HebrewDate } from '../types';
import { formatHebrewName } from '../types';
import {
  getCurrentParsha,
  parshaMatchesWeek,
  PARSHIOT,
  formatHebrewDate,
} from '../lib/hebrewDate';

interface Props {
  members: CommunityMember[];
}

export default function WeeklyReport({ members }: Props) {
  const [selectedParsha, setSelectedParsha] = useState<string>(() => getCurrentParsha());

  const shabbatLabel = useMemo(() => {
    try {
      const nextShabbat = new Hebcal.HDate(new Date()).onOrAfter(6);
      const hd: HebrewDate = {
        year: nextShabbat.getFullYear(),
        month: nextShabbat.getMonth(),
        day: nextShabbat.getDate(),
      };
      return formatHebrewDate(hd);
    } catch {
      return '';
    }
  }, []);

  const TRIBE_ORDER: Record<string, number> = { 'כהן': 0, 'לוי': 1, 'ישראל': 2 };

  const honorees = members
    .filter(m => m.barMitzvahParsha && parshaMatchesWeek(m.barMitzvahParsha, selectedParsha))
    .sort((a, b) => (TRIBE_ORDER[a.tribe ?? 'ישראל'] ?? 2) - (TRIBE_ORDER[b.tribe ?? 'ישראל'] ?? 2));

  return (
    <div className="flex flex-col gap-4" dir="rtl">
      {/* Parsha header card */}
      <div className="bg-gradient-to-r from-amber-500 via-amber-600 to-yellow-500 rounded-3xl p-5 text-white shadow-md">
        <div className="flex items-center gap-2 mb-1">
          <BookOpen size={18} className="shrink-0" />
          <span className="text-xs font-bold text-amber-100 uppercase tracking-wider">שבת</span>
        </div>
        <select
          value={selectedParsha}
          onChange={e => setSelectedParsha(e.target.value)}
          className="w-full bg-white/20 border border-white/30 text-white rounded-xl px-3 py-2 font-extrabold font-['Heebo'] text-lg focus:outline-none focus:ring-2 focus:ring-white/50 mb-2"
        >
          <option value="" className="text-slate-800 bg-white">-- בחר פרשה --</option>
          {PARSHIOT.map(p => (
            <option key={p} value={p} className="text-slate-800 bg-white">פרשת {p}</option>
          ))}
        </select>
        {shabbatLabel && (
          <p className="text-amber-100 text-sm">{shabbatLabel}</p>
        )}
      </div>

      {/* Honorees card */}
      <div className="bg-white rounded-3xl border border-amber-200/80 shadow-sm p-5">
        <div className="flex items-center justify-between border-b border-amber-100 pb-3 mb-3">
          <h3 className="text-xl font-extrabold text-amber-950 font-['Heebo'] flex items-center gap-2">
            <Trophy size={20} className="text-amber-600 shrink-0" />
            עולים לתורה
          </h3>
          <span className="text-xs font-semibold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-full border border-amber-200">
            {honorees.length} {honorees.length === 1 ? 'חבר' : 'חברים'}
          </span>
        </div>

        {honorees.length > 0 ? (
          <div className="flex flex-col gap-2">
            {honorees.map(member => (
              <div
                key={member.id}
                className="p-3.5 rounded-2xl border border-amber-100 bg-amber-50/30 flex items-center gap-3"
              >
                <div className="w-9 h-9 rounded-full bg-amber-200 text-amber-900 flex items-center justify-center font-bold text-sm shrink-0">
                  {member.name.firstName[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-extrabold text-amber-950 font-['Heebo'] truncate">
                      {formatHebrewName(member.name)}
                    </p>
                    {member.tribe && (
                      <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full shrink-0 ${
                        member.tribe === 'כהן' ? 'bg-blue-100 text-blue-800' :
                        member.tribe === 'לוי' ? 'bg-purple-100 text-purple-800' :
                        'bg-slate-100 text-slate-600'
                      }`}>{member.tribe}</span>
                    )}
                  </div>
                  <p className="text-xs text-amber-500 font-semibold">
                    פרשת {member.barMitzvahParsha}
                  </p>
                </div>
                {member.phone && (
                  <a
                    href={`tel:${member.phone}`}
                    className="flex items-center gap-1 text-xs text-amber-600 font-semibold shrink-0 hover:text-amber-800 transition-colors"
                    dir="ltr"
                  >
                    <Phone size={13} />
                    {member.phone}
                  </a>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="py-10 text-center text-amber-400">
            <BookOpen size={36} className="mx-auto mb-3 opacity-40" />
            <p className="font-extrabold text-amber-950 font-['Heebo']">
              {selectedParsha ? 'אין חברים עם פרשת בר מצווה זו' : 'בחר פרשה כדי לראות את העולים'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
