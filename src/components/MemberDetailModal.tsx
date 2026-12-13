import { X, Phone, Calendar, BookOpen, Heart, Users, Flame, Mail, Star } from 'lucide-react';
import type { CommunityMember } from '../types';
import { formatHebrewName } from '../types';
import { formatHebrewDate, formatYahrzeit } from '../lib/hebrewDate';

interface Props {
  member: CommunityMember;
  onClose: () => void;
  loggedInMember?: CommunityMember | null;
  onEdit?: (member: CommunityMember) => void;
}

export default function MemberDetailModal({ member, onClose, loggedInMember, onEdit }: Props) {
  const canEdit = loggedInMember?.id === member.id;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-white w-full sm:max-w-lg sm:rounded-3xl rounded-t-3xl shadow-2xl border border-amber-200 flex flex-col max-h-[90dvh] overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-amber-500 via-amber-600 to-yellow-500 px-6 py-5 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-4 left-4 p-1.5 rounded-full hover:bg-white/20 transition-colors"
          >
            <X size={18} />
          </button>
          <h2 className="text-xl font-black font-['Heebo'] leading-snug text-white">
            {formatHebrewName(member.name)}
          </h2>
          <p className="text-amber-100 text-sm mt-0.5">{member.name.lastName}</p>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 px-6 py-5 flex flex-col gap-5">
          {/* פרטים אישיים */}
          <Section title="פרטים אישיים">
            {member.tribe && (
              <DetailRow icon={<Star size={15} className={member.tribe === 'כהן' ? 'text-blue-500' : member.tribe === 'לוי' ? 'text-purple-500' : 'text-amber-500'} />} label="שבט">
                <span className={`font-black text-sm px-2.5 py-0.5 rounded-full ${
                  member.tribe === 'כהן' ? 'bg-blue-100 text-blue-800' :
                  member.tribe === 'לוי' ? 'bg-purple-100 text-purple-800' :
                  'bg-slate-100 text-slate-700'
                }`}>{member.tribe}</span>
              </DetailRow>
            )}
            <DetailRow icon={<Phone size={15} className="text-amber-500" />} label="טלפון">
              <a href={`tel:${member.phone}`} className="text-amber-700 underline underline-offset-2 font-semibold" dir="ltr">
                {member.phone}
              </a>
            </DetailRow>
            {member.email && (
              <DetailRow icon={<Mail size={15} className="text-amber-500" />} label="אימייל">
                <a href={`mailto:${member.email}`} className="text-amber-700 underline underline-offset-2 font-semibold" dir="ltr">
                  {member.email}
                </a>
              </DetailRow>
            )}
            <DetailRow icon={<Calendar size={15} className="text-amber-500" />} label="תאריך לידה">
              <span className="font-semibold text-amber-950">{formatHebrewDate(member.dateOfBirth)}</span>
            </DetailRow>
            {member.barMitzvahParsha && (
              <DetailRow icon={<BookOpen size={15} className="text-amber-500" />} label="פרשת בר מצווה">
                <span className="font-semibold text-amber-950">פרשת {member.barMitzvahParsha}</span>
              </DetailRow>
            )}
          </Section>

          {/* משפחה */}
          {(member.wife || member.sons.length > 0 || (member.sonsInLaw && member.sonsInLaw.length > 0) || member.weddingAnniversary) && (
            <Section title="משפחה">
              {member.wife && (
                <DetailRow icon={<Heart size={15} className="text-rose-400" />} label="אשה">
                  <span className="font-semibold text-amber-950">{formatHebrewName(member.wife)}</span>
                </DetailRow>
              )}
              {member.weddingAnniversary && (
                <DetailRow icon={<Star size={15} className="text-rose-300" />} label="תאריך נישואין">
                  <span className="font-semibold text-amber-950">{formatYahrzeit(member.weddingAnniversary.day, member.weddingAnniversary.month)}</span>
                </DetailRow>
              )}
              {member.sons.length > 0 && (
                <DetailRow icon={<Users size={15} className="text-amber-500" />} label="בנים">
                  <div className="flex flex-col gap-1">
                    {member.sons.map((son, i) => (
                      <span key={i} className="font-semibold text-amber-950">
                        {son.firstName} {member.name.lastName} בן {member.name.firstName}
                      </span>
                    ))}
                  </div>
                </DetailRow>
              )}
              {member.sonsInLaw && member.sonsInLaw.length > 0 && (
                <DetailRow icon={<Users size={15} className="text-purple-400" />} label="חתנים">
                  <div className="flex flex-col gap-1">
                    {member.sonsInLaw.map((sil, i) => (
                      <span key={i} className="font-semibold text-amber-950">
                        {sil.firstName} בן {sil.fatherName}
                      </span>
                    ))}
                  </div>
                </DetailRow>
              )}
            </Section>
          )}

          {/* יארצייטים */}
          {member.yahrzeits && member.yahrzeits.length > 0 && (
            <Section title="יארצייטים">
              {member.yahrzeits.map((yz, i) => (
                <DetailRow key={i} icon={<Flame size={15} className="text-amber-500" />} label={yz.name}>
                  <span className="font-semibold text-amber-950">{formatYahrzeit(yz.day, yz.month)}</span>
                </DetailRow>
              ))}
            </Section>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-amber-100 px-6 py-4 flex gap-3">
          <button
            onClick={() => canEdit && onEdit ? onEdit(member) : alert('בקרוב')}
            className={`flex-1 text-white rounded-2xl py-2.5 font-extrabold text-sm transition-colors ${canEdit ? 'bg-amber-600 hover:bg-amber-700' : 'bg-amber-400 cursor-default'}`}
          >
            עריכה
          </button>
          <button
            onClick={onClose}
            className="flex-1 bg-amber-100 hover:bg-amber-200 text-amber-950 rounded-2xl py-2.5 font-extrabold text-sm transition-colors"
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
    <div className="bg-amber-50/50 rounded-2xl border border-amber-100 p-4">
      <h3 className="text-xs font-extrabold text-amber-700 uppercase tracking-widest mb-3 font-['Heebo']">{title}</h3>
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
        <p className="text-xs text-amber-600 mb-0.5 font-semibold">{label}</p>
        <div className="text-sm text-amber-950">{children}</div>
      </div>
    </div>
  );
}
