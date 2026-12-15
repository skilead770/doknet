import { useState } from 'react';
import { BookOpen, ChevronLeft } from 'lucide-react';
import type { CommunityMember } from '../types';

interface Props {
  members: CommunityMember[];
  onSelectMember: (m: CommunityMember) => void;
}

const HEB_ALPHA = 'אבגדהוזחטיכלמנסעפצקרשת'.split('');

const TRIBE_BORDER = {
  'כהן': 'border-r-blue-400',
  'לוי': 'border-r-purple-400',
  'ישראל': 'border-r-amber-400',
} as const;

const TRIBE_BADGE = {
  'כהן': 'bg-blue-50 text-blue-700 border-blue-200',
  'לוי': 'bg-purple-50 text-purple-700 border-purple-200',
  'ישראל': 'bg-amber-50 text-amber-700 border-amber-200',
} as const;

export default function DrawerView({ members, onSelectMember }: Props) {
  const groups = HEB_ALPHA
    .map(letter => ({ letter, items: members.filter(m => m.name.lastName[0] === letter) }))
    .filter(g => g.items.length > 0);

  const [activeIdx, setActiveIdx] = useState(0);

  if (groups.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-stone-200 p-10 flex flex-col items-center text-stone-400">
        <span className="text-4xl mb-3 opacity-30">🗂</span>
        <p className="text-base font-extrabold text-stone-700 font-['Heebo']">לא נמצאו חברים</p>
        <p className="text-sm mt-1 text-stone-500">נסו לשנות את מונחי החיפוש</p>
      </div>
    );
  }

  return (
    <div className="select-none" style={{ perspective: '1100px' }}>
      {/* ── Drawer box ── */}
      <div
        style={{
          background: 'linear-gradient(180deg, #c8b89a 0%, #b8a080 100%)',
          borderRadius: '10px',
          padding: '12px 10px 0',
          boxShadow:
            'inset 4px 0 10px rgba(0,0,0,0.25), inset -4px 0 10px rgba(0,0,0,0.25), inset 0 6px 14px rgba(0,0,0,0.3), 0 12px 40px rgba(0,0,0,0.35)',
          transformStyle: 'preserve-3d',
        }}
      >
        {/* ── Card stack ── */}
        <div style={{ position: 'relative', transformStyle: 'preserve-3d' }}>
          {groups.map((group, i) => {
            const isActive = i === activeIdx;
            const isBefore = i < activeIdx;

            const zOffset = isBefore
              ? (activeIdx - i) * 2
              : isActive
              ? 0
              : -(i - activeIdx) * 1;

            const rotateX = isBefore ? -70 : isActive ? 0 : 18;
            const cardHeight = isActive ? 'auto' : '40px';

            return (
              <div
                key={group.letter}
                onClick={() => !isActive && setActiveIdx(i)}
                style={{
                  transform: `rotateX(${rotateX}deg) translateZ(${zOffset}px)`,
                  transformOrigin: 'top center',
                  transition: 'transform 0.4s cubic-bezier(0.4,0,0.2,1)',
                  height: cardHeight,
                  overflow: 'hidden',
                  marginBottom: isActive ? '0' : isBefore ? '-28px' : '-26px',
                  position: 'relative',
                  zIndex: isActive ? 20 : isBefore ? 10 - (activeIdx - i) : 5 - (i - activeIdx),
                  cursor: isActive ? 'default' : 'pointer',
                  borderRadius: isActive ? '10px 10px 0 0' : '8px 8px 0 0',
                  background: 'white',
                  boxShadow: isActive
                    ? '0 -2px 12px rgba(0,0,0,0.15)'
                    : '0 -1px 4px rgba(0,0,0,0.1)',
                }}
              >
                {/* Tab header */}
                <div
                  style={{
                    background: isActive
                      ? 'linear-gradient(90deg, #d97706, #f59e0b)'
                      : 'linear-gradient(90deg, #d4c9b0, #c8b89a)',
                    height: '40px',
                    display: 'flex',
                    alignItems: 'center',
                    padding: '0 14px',
                    gap: '10px',
                    borderRadius: isActive ? '10px 10px 0 0' : '8px 8px 0 0',
                  }}
                >
                  <span style={{
                    fontWeight: 900,
                    fontSize: '18px',
                    color: isActive ? 'white' : '#78716c',
                    fontFamily: 'Heebo, Arial, sans-serif',
                    minWidth: '24px',
                  }}>
                    {group.letter}
                  </span>
                  <span style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    color: isActive ? 'rgba(255,255,255,0.85)' : '#a8a29e',
                  }}>
                    {group.items.length} חברים
                  </span>
                  {!isActive && !isBefore && (
                    <span style={{ marginRight: 'auto', fontSize: '10px', color: '#a8a29e' }}>
                      {group.items[0]?.name.lastName ?? ''}
                    </span>
                  )}
                </div>

                {/* Member rows — active only */}
                {isActive && (
                  <div style={{ maxHeight: '340px', overflowY: 'auto', padding: '4px 0' }}>
                    {group.items.map(member => {
                      const borderColor = member.tribe ? TRIBE_BORDER[member.tribe] : 'border-r-stone-300';
                      const badgeColor = member.tribe ? TRIBE_BADGE[member.tribe] : 'bg-stone-50 text-stone-600 border-stone-200';
                      return (
                        <button
                          key={member.id}
                          onClick={() => onSelectMember(member)}
                          className={`w-full text-right px-4 py-3 border-r-4 ${borderColor} hover:bg-amber-50/50 transition-colors flex items-center gap-3 cursor-pointer`}
                        >
                          <div className="flex-1 min-w-0 text-right">
                            <p className="font-extrabold text-stone-900 font-['Heebo'] truncate text-sm leading-tight">
                              {member.name.firstName} {member.name.lastName}
                            </p>
                            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                              {member.name.fatherName && (
                                <span className="text-xs text-stone-400">{member.name.firstName} בן {member.name.fatherName}</span>
                              )}
                              {member.barMitzvahParsha && (
                                <span className="text-xs text-amber-600 flex items-center gap-0.5">
                                  <BookOpen size={9} className="shrink-0" />
                                  {member.barMitzvahParsha}
                                </span>
                              )}
                            </div>
                            {member.phone && (
                              <p className="text-xs text-stone-400 font-mono mt-0.5" dir="ltr">{member.phone}</p>
                            )}
                          </div>
                          <div className="flex flex-col items-end gap-1 shrink-0">
                            {member.tribe && (
                              <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${badgeColor}`}>
                                {member.tribe}
                              </span>
                            )}
                            <ChevronLeft size={13} className="text-stone-300" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* ── Drawer handle ── */}
        <div style={{ display: 'flex', justifyContent: 'center', padding: '10px 0 12px', marginTop: '8px' }}>
          <div style={{
            width: '80px',
            height: '14px',
            background: 'linear-gradient(180deg, #9a8060 0%, #7a6040 100%)',
            borderRadius: '7px',
            boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.3), 0 2px 4px rgba(255,255,255,0.15)',
          }} />
        </div>
      </div>

      {/* Letter jump nav */}
      <div className="flex flex-wrap gap-1.5 mt-3">
        {groups.map((g, i) => (
          <button
            key={g.letter}
            onClick={() => setActiveIdx(i)}
            className={`w-8 h-8 rounded-xl text-sm font-black transition-all ${
              i === activeIdx
                ? 'bg-amber-600 text-white shadow-sm'
                : 'bg-white text-amber-800 border border-stone-200 hover:bg-amber-50'
            }`}
          >
            {g.letter}
          </button>
        ))}
      </div>
    </div>
  );
}
