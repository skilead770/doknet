import { Phone, Calendar, Heart, Users, BookOpen } from 'lucide-react';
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
      ? 'bg-emerald-100 text-emerald-700'
      : member.status === 'pending'
      ? 'bg-amber-100 text-amber-700'
      : 'bg-slate-100 text-slate-500';

  return (
    <button
      onClick={onClick}
      className="w-full text-right bg-white rounded-2xl shadow-sm border border-slate-200 p-5 flex flex-col gap-3 hover:shadow-md hover:border-indigo-200 transition-all duration-150 cursor-pointer"
    >
      {/* Name + status */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <h2 className="text-base font-bold text-slate-800 leading-snug truncate">
            {formatHebrewName(member.name)}
          </h2>
          <p className="text-sm text-slate-400 mt-0.5">{member.name.lastName}</p>
        </div>
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${statusClass}`}>
          {statusLabel}
        </span>
      </div>

      <div className="border-t border-slate-100" />

      {/* Details */}
      <div className="flex flex-col gap-2">
        <Row icon={<Phone size={13} className="text-indigo-400" />}>
          <span dir="ltr" className="text-slate-600 text-sm">{member.phone}</span>
        </Row>

        <Row icon={<Calendar size={13} className="text-indigo-400" />}>
          <span className="text-slate-600 text-sm">{formatHebrewDate(member.dateOfBirth)}</span>
          {member.barMitzvahParsha && (
            <>
              <span className="text-slate-300 mx-1">·</span>
              <BookOpen size={12} className="text-indigo-300 inline shrink-0" />
              <span className="text-slate-500 text-sm mr-1">פרשת {member.barMitzvahParsha}</span>
            </>
          )}
        </Row>

        {member.wife && (
          <Row icon={<Heart size={13} className="text-rose-400" />}>
            <span className="text-slate-600 text-sm">{formatHebrewName(member.wife)}</span>
          </Row>
        )}

        {member.sons.length > 0 && (
          <Row icon={<Users size={13} className="text-indigo-400" />}>
            <div className="flex flex-wrap gap-1">
              {member.sons.map((son, i) => (
                <span
                  key={i}
                  className="bg-indigo-50 text-indigo-700 text-xs font-medium px-2 py-0.5 rounded-full"
                >
                  {son.firstName} בן {member.name.firstName}
                </span>
              ))}
            </div>
          </Row>
        )}
      </div>
    </button>
  );
}

function Row({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <span className="shrink-0">{icon}</span>
      <div className="flex items-center flex-wrap gap-1 min-w-0">{children}</div>
    </div>
  );
}
