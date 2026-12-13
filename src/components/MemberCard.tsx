import { Phone, User, Users, Calendar, BookOpen } from 'lucide-react';
import type { CommunityMember } from '../types';
import { formatHebrewName } from '../types';

interface Props {
  member: CommunityMember;
}

export default function MemberCard({ member }: Props) {
  const statusColor = member.status === 'approved'
    ? 'bg-green-100 text-green-700'
    : member.status === 'pending'
    ? 'bg-yellow-100 text-yellow-700'
    : 'bg-slate-100 text-slate-500';

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 flex flex-col gap-3">
      {/* Header row */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-slate-800 leading-tight">
            {formatHebrewName(member.name)}
          </h2>
          {member.name.lastName && (
            <p className="text-sm text-slate-500">{member.name.lastName}</p>
          )}
        </div>
        <span className={`text-xs font-semibold px-2 py-1 rounded-full ${statusColor} shrink-0`}>
          {member.status === 'approved' ? 'פעיל' : member.status === 'pending' ? 'ממתין' : 'לא פעיל'}
        </span>
      </div>

      {/* Phone */}
      <div className="flex items-center gap-2 text-sm text-slate-600">
        <Phone size={14} className="text-blue-500 shrink-0" />
        <span dir="ltr">{member.phone}</span>
      </div>

      {/* Date of birth + parsha */}
      <div className="flex items-center gap-2 text-sm text-slate-600">
        <Calendar size={14} className="text-blue-500 shrink-0" />
        <span>
          {member.dateOfBirth.day} / {member.dateOfBirth.month} / {member.dateOfBirth.year}
        </span>
        {member.barMitzvahParsha && (
          <>
            <span className="text-slate-300">•</span>
            <BookOpen size={14} className="text-blue-500 shrink-0" />
            <span>פרשת {member.barMitzvahParsha}</span>
          </>
        )}
      </div>

      {/* Wife */}
      {member.wife && (
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <User size={14} className="text-pink-400 shrink-0" />
          <span>אשה: {formatHebrewName(member.wife)}</span>
        </div>
      )}

      {/* Sons */}
      {member.sons.length > 0 && (
        <div className="flex items-start gap-2 text-sm text-slate-600">
          <Users size={14} className="text-blue-400 shrink-0 mt-0.5" />
          <div className="flex flex-wrap gap-1">
            <span className="text-slate-500 ml-1">בנים:</span>
            {member.sons.map((son, i) => (
              <span key={i} className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full text-xs font-medium">
                {son.firstName} בן {member.name.firstName}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
