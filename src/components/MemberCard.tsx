import type { CommunityMember } from '../types';
import { formatHebrewName } from '../types';
import { formatHebrewDate } from '../lib/hebrewDate';

interface Props {
  member: CommunityMember;
  onClick: () => void;
}

export default function MemberCard({ member, onClick }: Props) {
  const statusLabel = member.status === 'approved' ? 'פעיל' : member.status === 'pending' ? 'ממתין' : 'לא פעיל';
  const statusClass =
    member.status === 'approved'
      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
      : member.status === 'pending'
      ? 'bg-amber-100 text-amber-900 border border-amber-300'
      : 'bg-slate-100 text-slate-500';

  const initial = member.name.firstName[0] ?? '?';

  const subtitle = [
    member.phone,
    member.barMitzvahParsha ? `פרשת ${member.barMitzvahParsha}` : null,
  ].filter(Boolean).join(' · ');

  return (
    <button
      onClick={onClick}
      className="w-full text-right p-3.5 sm:p-4 rounded-2xl border border-amber-100 bg-amber-50/30 hover:bg-amber-50/70 transition-all flex items-center justify-between gap-3 cursor-pointer"
    >
      {/* Initials avatar */}
      <div className="w-9 h-9 rounded-full bg-amber-200 text-amber-900 flex items-center justify-center font-bold text-sm shrink-0">
        {initial}
      </div>

      {/* Name + subtitle */}
      <div className="flex-1 min-w-0 text-right">
        <p className="font-extrabold text-amber-950 font-['Heebo'] truncate leading-snug">
          {formatHebrewName(member.name)}
        </p>
        <p className="text-xs text-amber-700 truncate mt-0.5">{subtitle}</p>
        {member.wife && (
          <p className="text-xs text-amber-600 truncate mt-0.5">
            אשה: {formatHebrewName(member.wife)}
          </p>
        )}
      </div>

      {/* Hebrew date */}
      <div className="hidden sm:block text-xs text-amber-700 shrink-0 text-left">
        {formatHebrewDate(member.dateOfBirth)}
      </div>

      {/* Tribe + status */}
      <div className="flex flex-col items-end gap-1 shrink-0">
        {member.tribe && (
          <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
            member.tribe === 'כהן' ? 'bg-blue-100 text-blue-800' :
            member.tribe === 'לוי' ? 'bg-purple-100 text-purple-800' :
            'bg-slate-100 text-slate-600'
          }`}>
            {member.tribe}
          </span>
        )}
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${statusClass}`}>
          {statusLabel}
        </span>
      </div>
    </button>
  );
}
