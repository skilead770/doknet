import { useState } from 'react';
import { Phone, BookOpen, Flame, X } from 'lucide-react';
import type { CommunityMember } from '../types';
import { formatYahrzeit } from '../lib/hebrewDate';

interface Props {
  member: CommunityMember;
  onViewDetails: () => void;
}

const TRIBE_GRADIENT = {
  'כהן': 'linear-gradient(135deg, #3b82f6, #1d4ed8)',
  'לוי': 'linear-gradient(135deg, #a855f7, #6d28d9)',
  'ישראל': 'linear-gradient(135deg, #f59e0b, #b45309)',
} as const;

const TRIBE_BADGE = {
  'כהן': 'bg-blue-100 text-blue-800',
  'לוי': 'bg-purple-100 text-purple-800',
  'ישראל': 'bg-amber-100 text-amber-800',
} as const;

export default function FlipCard({ member, onViewDetails }: Props) {
  const [flipped, setFlipped] = useState(false);

  const gradient = member.tribe ? TRIBE_GRADIENT[member.tribe] : 'linear-gradient(135deg, #94a3b8, #475569)';
  const badgeClass = member.tribe ? TRIBE_BADGE[member.tribe] : 'bg-slate-100 text-slate-700';
  const initial = member.name.firstName[0] ?? '?';

  return (
    <div
      style={{ perspective: '900px' }}
      className="relative h-56"
      onClick={() => !flipped && setFlipped(true)}
    >
      {/* Card wrapper — rotates */}
      <div
        style={{
          transformStyle: 'preserve-3d',
          transition: 'transform 0.55s cubic-bezier(0.4, 0, 0.2, 1)',
          transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
          position: 'relative',
          width: '100%',
          height: '100%',
        }}
      >
        {/* ── FRONT ── */}
        <div
          style={{ backfaceVisibility: 'hidden', position: 'absolute', inset: 0 }}
          className="rounded-2xl overflow-hidden shadow-md hover:shadow-xl hover:-translate-y-1 transition-shadow duration-200 cursor-pointer flex flex-col"
        >
          {/* Gradient header */}
          <div style={{ background: gradient }} className="flex-1 flex flex-col items-center justify-center pt-4 pb-6 relative px-3">
            {member.tribe && (
              <span className="absolute top-2 right-2 text-[10px] font-black text-white/90 bg-white/25 px-2 py-0.5 rounded-full border border-white/30">
                {member.tribe}
              </span>
            )}
            <div className="w-14 h-14 rounded-full bg-white/25 border-2 border-white/50 flex items-center justify-center">
              <span className="text-2xl font-black text-white drop-shadow">{initial}</span>
            </div>
          </div>
          {/* Name pill */}
          <div className="mx-3 -mt-5 bg-white rounded-xl shadow-sm border border-amber-100/60 px-3 py-2 z-10 relative mb-3">
            <p className="font-black text-stone-900 font-['Heebo'] text-center text-sm leading-tight truncate">
              {member.name.firstName} {member.name.lastName}
            </p>
            {member.name.fatherName && (
              <p className="text-[10px] text-amber-500 text-center">{member.name.firstName} בן {member.name.fatherName}</p>
            )}
          </div>
          <p className="text-center text-[10px] text-stone-400 pb-2">הקש לפרטים</p>
        </div>

        {/* ── BACK ── */}
        <div
          style={{
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
            position: 'absolute',
            inset: 0,
          }}
          className="rounded-2xl bg-white border border-amber-200 shadow-lg flex flex-col overflow-hidden"
          onClick={e => e.stopPropagation()}
        >
          {/* Back header */}
          <div className="bg-amber-50 border-b border-amber-100 px-3 py-2 flex items-center justify-between">
            <p className="font-black text-amber-950 font-['Heebo'] text-sm truncate flex-1">
              {member.name.firstName} {member.name.lastName}
            </p>
            {member.tribe && (
              <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ml-2 shrink-0 ${badgeClass}`}>
                {member.tribe}
              </span>
            )}
          </div>

          {/* Details */}
          <div className="flex-1 px-3 py-2 flex flex-col gap-1.5 overflow-hidden">
            {member.barMitzvahParsha && (
              <div className="flex items-center gap-1.5 text-xs text-stone-700">
                <BookOpen size={11} className="text-amber-500 shrink-0" />
                <span className="truncate">פרשת {member.barMitzvahParsha}</span>
              </div>
            )}
            {member.phone && (
              <a
                href={`tel:${member.phone}`}
                onClick={e => e.stopPropagation()}
                className="flex items-center gap-1.5 text-xs text-blue-600 font-mono hover:underline"
                dir="ltr"
              >
                <Phone size={11} className="shrink-0 text-blue-400" />
                {member.phone}
              </a>
            )}
            {member.yahrzeits && member.yahrzeits.length > 0 && (
              <div className="flex items-center gap-1.5 text-xs text-stone-500">
                <Flame size={11} className="text-amber-400 shrink-0" />
                <span className="truncate">
                  {member.yahrzeits[0].name}: {formatYahrzeit(member.yahrzeits[0].day, member.yahrzeits[0].month)}
                  {member.yahrzeits.length > 1 && ` +${member.yahrzeits.length - 1}`}
                </span>
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="px-3 pb-3 flex gap-2">
            <button
              onClick={() => onViewDetails()}
              className="flex-1 bg-amber-600 hover:bg-amber-700 text-white rounded-xl py-1.5 text-xs font-extrabold transition-colors"
            >
              פרטים מלאים
            </button>
            <button
              onClick={() => setFlipped(false)}
              className="w-8 h-8 flex items-center justify-center bg-stone-100 hover:bg-stone-200 rounded-xl transition-colors"
            >
              <X size={14} className="text-stone-500" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
