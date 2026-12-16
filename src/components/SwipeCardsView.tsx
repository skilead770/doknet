import { useState, useRef, useEffect, useMemo } from 'react';
import { ChevronUp, ChevronDown, Phone, BookOpen, Heart } from 'lucide-react';
import type { CommunityMember } from '../types';
import { formatHebrewName } from '../types';

const HEB_ALPHA = 'אבגדהוזחטיכלמנסעפצקרשת'.split('');

const TRIBE_THEME: Record<string, { header: string; badge: string }> = {
  'כהן':   { header: 'from-blue-500 to-blue-600',    badge: 'bg-blue-100 text-blue-700 border-blue-200' },
  'לוי':   { header: 'from-purple-500 to-purple-600', badge: 'bg-purple-100 text-purple-700 border-purple-200' },
  'ישראל': { header: 'from-amber-500 to-amber-600',  badge: 'bg-amber-100 text-amber-700 border-amber-200' },
};
const DEFAULT_THEME = TRIBE_THEME['ישראל'];

interface Props {
  members: CommunityMember[];
  onSelectMember: (m: CommunityMember) => void;
}

function MemberCard({ member, onSelect }: { member: CommunityMember; onSelect: () => void }) {
  const t = member.tribe ? TRIBE_THEME[member.tribe] ?? DEFAULT_THEME : DEFAULT_THEME;
  return (
    <div
      onClick={onSelect}
      className="w-full h-full bg-white rounded-3xl shadow-lg border border-stone-100 overflow-hidden flex flex-col cursor-pointer"
      dir="rtl"
    >
      <div className={`bg-gradient-to-br ${t.header} px-6 pt-5 pb-4`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-white/75 text-sm font-bold">{member.name.firstName}</p>
            <h2 className="text-white font-black text-[2rem] font-['Heebo'] leading-tight truncate">
              {member.name.lastName}
            </h2>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
            <span className="text-white font-black text-2xl">{member.name.lastName[0]}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 mt-3 flex-wrap">
          {member.tribe && (
            <span className="bg-white/25 text-white text-xs font-black px-3 py-1 rounded-full">{member.tribe}</span>
          )}
          {member.barMitzvahParsha && (
            <span className="bg-white/15 text-white/90 text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
              <BookOpen size={10} /> {member.barMitzvahParsha}
            </span>
          )}
        </div>
      </div>
      <div className="flex-1 px-6 py-4 flex flex-col gap-3 overflow-hidden">
        <div>
          <p className="text-[10px] text-stone-400 font-bold uppercase tracking-wider mb-0.5">שם לעליה</p>
          <p className="font-bold text-stone-700 font-['Heebo'] text-sm">{formatHebrewName(member.name)}</p>
        </div>
        {member.phone && (
          <a href={`tel:${member.phone}`} onClick={e => e.stopPropagation()} className="flex items-center gap-2 text-blue-600 w-fit">
            <Phone size={13} className="shrink-0" />
            <span className="text-sm font-mono" dir="ltr">{member.phone}</span>
          </a>
        )}
        {member.wife?.firstName && (
          <div className="flex items-center gap-2">
            <Heart size={12} className="text-pink-400 shrink-0" />
            <span className="text-sm font-bold text-stone-600">{member.wife.firstName}</span>
          </div>
        )}
        {(member.sons?.length ?? 0) > 0 && (
          <div>
            <p className="text-[10px] text-stone-400 font-bold uppercase tracking-wider mb-1.5">בנים</p>
            <div className="flex flex-wrap gap-1.5">
              {member.sons!.map((s, i) => (
                <span key={i} className={`text-xs font-bold px-2.5 py-1 rounded-full border ${t.badge}`}>{s.firstName}</span>
              ))}
            </div>
          </div>
        )}
      </div>
      <p className="text-center text-[10px] text-stone-300 font-bold pb-3">לחץ לפרטים מלאים</p>
    </div>
  );
}

export default function SwipeCardsView({ members, onSelectMember }: Props) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [animKey, setAnimKey] = useState(0);
  const touchRef = useRef<HTMLDivElement>(null);
  const startYRef = useRef(0);
  // Refs so event listeners never go stale (registered once, always read current values)
  const currentIdxRef = useRef(0);
  const sortedLenRef  = useRef(0);

  const sorted = useMemo(() =>
    [...members].sort((a, b) => a.name.lastName.localeCompare(b.name.lastName, 'he')),
    [members]
  );

  // Keep refs in sync
  useEffect(() => { currentIdxRef.current = currentIdx; }, [currentIdx]);
  useEffect(() => { sortedLenRef.current  = sorted.length; }, [sorted.length]);

  const letterMap = useMemo(() => {
    const map: Partial<Record<string, number>> = {};
    sorted.forEach((m, i) => {
      const l = m.name.lastName[0];
      if (l && !(l in map)) map[l] = i;
    });
    return map;
  }, [sorted]);

  const presentLetters = HEB_ALPHA.filter(l => l in letterMap);

  function goTo(idx: number) {
    const clamped = Math.max(0, Math.min(sorted.length - 1, idx));
    if (clamped === currentIdxRef.current) return;
    currentIdxRef.current = clamped;
    setCurrentIdx(clamped);
    setAnimKey(k => k + 1);
  }

  // Registered once — reads live values through refs, no stale-closure risk
  useEffect(() => {
    const el = touchRef.current;
    if (!el) return;
    const onStart = (e: TouchEvent) => { startYRef.current = e.touches[0].clientY; };
    const onMove  = (e: TouchEvent) => { e.preventDefault(); };
    const onEnd   = (e: TouchEvent) => {
      const dy = e.changedTouches[0].clientY - startYRef.current;
      const cur = currentIdxRef.current;
      const len = sortedLenRef.current;
      if (dy < -40 && cur < len - 1) { currentIdxRef.current = cur + 1; setCurrentIdx(cur + 1); setAnimKey(k => k + 1); }
      if (dy >  40 && cur > 0)       { currentIdxRef.current = cur - 1; setCurrentIdx(cur - 1); setAnimKey(k => k + 1); }
    };
    el.addEventListener('touchstart', onStart, { passive: true });
    el.addEventListener('touchmove',  onMove,  { passive: false });
    el.addEventListener('touchend',   onEnd,   { passive: true });
    return () => {
      el.removeEventListener('touchstart', onStart);
      el.removeEventListener('touchmove',  onMove);
      el.removeEventListener('touchend',   onEnd);
    };
  }, []); // empty — never re-registers

  if (sorted.length === 0) return (
    <div className="bg-white rounded-3xl border border-stone-200 p-10 flex flex-col items-center text-stone-400">
      <p className="font-extrabold text-stone-700 font-['Heebo']">לא נמצאו חברים</p>
    </div>
  );

  const current = sorted[currentIdx];

  return (
    <>
      {/* Keyframe injected once */}
      <style>{`
        @keyframes card-enter {
          from { transform: translateY(44px); opacity: 0.5; }
          to   { transform: translateY(0);    opacity: 1; }
        }
        .card-enter { animation: card-enter 0.32s cubic-bezier(0.25,0.1,0.25,1) both; }
      `}</style>

      <div className="select-none" dir="rtl">
        {/* Counter row */}
        <div className="flex items-center justify-between mb-2 px-1">
          <span className="text-sm font-black text-stone-700 font-['Heebo']">
            {current.name.lastName} {current.name.firstName}
          </span>
          <span className="text-xs font-bold text-stone-400 font-mono">{currentIdx + 1} / {sorted.length}</span>
        </div>

        <div className="flex gap-1.5" dir="ltr">
          {/* Card stack area */}
          <div
            ref={touchRef}
            className="flex-1 min-w-0 relative"
            style={{ height: 460, perspective: '1100px', perspectiveOrigin: 'center 15%', touchAction: 'none' }}
          >
            {/* Decorative depth cards (static, give "stack" illusion) */}
            <div className="absolute inset-x-3 inset-y-0 rounded-3xl bg-white border border-stone-100 opacity-30"
              style={{ transform: 'rotateX(-18deg) translateY(-11%) translateZ(-160px)', transformOrigin: 'top center' }} />
            <div className="absolute inset-x-1.5 inset-y-0 rounded-3xl bg-white border border-stone-100 opacity-50"
              style={{ transform: 'rotateX(-10deg) translateY(-6%) translateZ(-80px)', transformOrigin: 'top center' }} />

            {/* Active card — key+animKey forces re-mount + re-animation on each nav */}
            <div
              key={`${current.id}-${animKey}`}
              className="absolute inset-0 pb-3 card-enter"
              style={{ zIndex: 10 }}
            >
              <MemberCard member={current} onSelect={() => onSelectMember(current)} />
            </div>
          </div>

          {/* Alphabet index bar */}
          <div className="flex flex-col justify-center gap-px py-1 shrink-0">
            {presentLetters.map(letter => {
              const isActive = current.name.lastName[0] === letter;
              const t = current.tribe ? TRIBE_THEME[current.tribe] ?? DEFAULT_THEME : DEFAULT_THEME;
              const activeBg = t.header.includes('blue') ? 'bg-blue-600' : t.header.includes('purple') ? 'bg-purple-600' : 'bg-amber-600';
              return (
                <button
                  key={letter}
                  onClick={() => goTo(letterMap[letter]!)}
                  className={`w-6 h-6 rounded-md text-[11px] font-black transition-all flex items-center justify-center ${
                    isActive ? `${activeBg} text-white shadow-sm` : 'text-stone-400 hover:text-amber-600 hover:bg-amber-50'
                  }`}
                >
                  {letter}
                </button>
              );
            })}
          </div>
        </div>

        {/* Arrow nav */}
        <div className="flex items-center justify-center gap-4 mt-3">
          <button
            onClick={() => goTo(currentIdx - 1)}
            disabled={currentIdx === 0}
            className="w-9 h-9 rounded-full bg-white border border-stone-200 shadow-sm flex items-center justify-center text-stone-500 disabled:opacity-25 hover:bg-stone-50 transition-all active:scale-95"
          >
            <ChevronUp size={18} />
          </button>
          <span className="text-[11px] text-stone-400 font-bold">החליקו לגלישה בין חברים</span>
          <button
            onClick={() => goTo(currentIdx + 1)}
            disabled={currentIdx === sorted.length - 1}
            className="w-9 h-9 rounded-full bg-white border border-stone-200 shadow-sm flex items-center justify-center text-stone-500 disabled:opacity-25 hover:bg-stone-50 transition-all active:scale-95"
          >
            <ChevronDown size={18} />
          </button>
        </div>
      </div>
    </>
  );
}
