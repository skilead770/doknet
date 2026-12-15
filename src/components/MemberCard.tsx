import { BookOpen, ChevronLeft } from 'lucide-react';
import type { CommunityMember } from '../types';

interface Props {
  member: CommunityMember;
  onClick: () => void;
}

const TRIBE_BORDER = {
  'כהן': 'border-r-blue-400',
  'לוי': 'border-r-purple-400',
  'ישראל': 'border-r-amber-400',
} as const;

const TRIBE_AVATAR = {
  'כהן': 'bg-blue-100 text-blue-800',
  'לוי': 'bg-purple-100 text-purple-800',
  'ישראל': 'bg-amber-100 text-amber-800',
} as const;

const TRIBE_BADGE = {
  'כהן': 'bg-blue-50 text-blue-700 border-blue-200',
  'לוי': 'bg-purple-50 text-purple-700 border-purple-200',
  'ישראל': 'bg-amber-50 text-amber-700 border-amber-200',
} as const;

export default function MemberCard({ member, onClick }: Props) {
  const borderColor = member.tribe ? TRIBE_BORDER[member.tribe] : 'border-r-stone-300';
  const avatarColor = member.tribe ? TRIBE_AVATAR[member.tribe] : 'bg-stone-100 text-stone-700';
  const badgeColor = member.tribe ? TRIBE_BADGE[member.tribe] : 'bg-stone-50 text-stone-600 border-stone-200';
  const initial = member.name.firstName[0] ?? '?';

  return (
    <button
      onClick={onClick}
      className={`w-full text-right px-4 py-3 border-r-4 ${borderColor} hover:bg-amber-50/50 active:bg-amber-100/60 transition-colors flex items-center gap-3 cursor-pointer`}
    >
      {/* Avatar */}
      <div className={`w-10 h-10 rounded-full ${avatarColor} flex items-center justify-center font-black text-sm shrink-0`}>
        {initial}
      </div>

      {/* Main content */}
      <div className="flex-1 min-w-0 text-right">
        <p className="font-extrabold text-stone-900 font-['Heebo'] truncate leading-tight">
          {member.name.firstName} {member.name.lastName}
        </p>
        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
          {member.name.fatherName && (
            <span className="text-xs text-stone-400 truncate">{member.name.firstName} בן {member.name.fatherName}</span>
          )}
          {member.barMitzvahParsha && (
            <span className="text-xs text-amber-600 flex items-center gap-0.5 truncate">
              <BookOpen size={10} className="shrink-0" />
              {member.barMitzvahParsha}
            </span>
          )}
        </div>
        {member.phone && (
          <p className="text-xs text-stone-400 mt-0.5 font-mono" dir="ltr">{member.phone}</p>
        )}
      </div>

      {/* Right side */}
      <div className="flex flex-col items-end gap-1.5 shrink-0">
        {member.tribe && (
          <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${badgeColor}`}>
            {member.tribe}
          </span>
        )}
        <ChevronLeft size={14} className="text-stone-300" />
      </div>
    </button>
  );
}
