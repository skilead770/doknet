import { X, Phone, Calendar, BookOpen, Heart, Users } from 'lucide-react';
import type { CommunityMember } from '../types';
import { formatHebrewName } from '../types';
import { formatHebrewDate } from '../lib/hebrewDate';

interface Props {
  member: CommunityMember;
  onClose: () => void;
}

export default function MemberDetailModal({ member, onClose }: Props) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-white w-full sm:max-w-lg sm:rounded-2xl rounded-t-2xl shadow-2xl flex flex-col max-h-[90dvh] overflow-hidden">
        {/* Header */}
        <div className="bg-indigo-700 px-6 py-5 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-4 left-4 p-1.5 rounded-full hover:bg-white/20 transition-colors"
          >
            <X size={18} />
          </button>
          <h2 className="text-xl font-bold leading-snug">{formatHebrewName(member.name)}</h2>
          <p className="text-indigo-200 text-sm mt-0.5">{member.name.lastName}</p>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 px-6 py-5 flex flex-col gap-6">
          {/* פרטים אישיים */}
          <Section title="פרטים אישיים">
            <DetailRow icon={<Phone size={15} className="text-indigo-400" />} label="טלפון">
              <a href={`tel:${member.phone}`} className="text-indigo-600 underline underline-offset-2" dir="ltr">
                {member.phone}
              </a>
            </DetailRow>
            <DetailRow icon={<Calendar size={15} className="text-indigo-400" />} label="תאריך לידה">
              <span>{formatHebrewDate(member.dateOfBirth)}</span>
            </DetailRow>
            {member.barMitzvahParsha && (
              <DetailRow icon={<BookOpen size={15} className="text-indigo-400" />} label="פרשת בר מצווה">
                <span>פרשת {member.barMitzvahParsha}</span>
              </DetailRow>
            )}
          </Section>

          {/* משפחה */}
          {(member.wife || member.sons.length > 0) && (
            <Section title="משפחה">
              {member.wife && (
                <DetailRow icon={<Heart size={15} className="text-rose-400" />} label="אשה">
                  <span>{formatHebrewName(member.wife)}</span>
                </DetailRow>
              )}
              {member.sons.length > 0 && (
                <DetailRow icon={<Users size={15} className="text-indigo-400" />} label="בנים">
                  <div className="flex flex-col gap-1">
                    {member.sons.map((son, i) => (
                      <span key={i} className="text-slate-700">
                        {son.firstName} {member.name.lastName} בן {member.name.firstName}
                      </span>
                    ))}
                  </div>
                </DetailRow>
              )}
            </Section>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-100 px-6 py-4 flex gap-3">
          <button
            onClick={() => alert('בקרוב')}
            className="flex-1 bg-indigo-600 text-white rounded-xl py-2.5 font-semibold text-sm hover:bg-indigo-700 transition-colors"
          >
            עריכה
          </button>
          <button
            onClick={onClose}
            className="flex-1 bg-slate-100 text-slate-700 rounded-xl py-2.5 font-semibold text-sm hover:bg-slate-200 transition-colors"
          >
            סגירה
          </button>
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">{title}</h3>
      <div className="flex flex-col gap-3">{children}</div>
    </div>
  );
}

function DetailRow({
  icon, label, children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 shrink-0">{icon}</span>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-slate-400 mb-0.5">{label}</p>
        <div className="text-sm text-slate-800 font-medium">{children}</div>
      </div>
    </div>
  );
}
