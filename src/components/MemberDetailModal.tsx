import { X, Phone, Calendar, BookOpen, Heart, Users, Flame, Mail, Star, Printer } from 'lucide-react';
import type { CommunityMember } from '../types';
import { formatHebrewName } from '../types';
import { formatHebrewDate, formatYahrzeit } from '../lib/hebrewDate';

interface Props {
  member: CommunityMember;
  onClose: () => void;
  canEdit?: boolean;
  onEdit?: (member: CommunityMember) => void;
}

export default function MemberDetailModal({ member, onClose, canEdit = false, onEdit }: Props) {

  function printMember() {
    const tribeName = member.tribe ?? '';
    const tribeColor = member.tribe === 'כהן' ? '#2563eb' : member.tribe === 'לוי' ? '#7c3aed' : '#d97706';
    const fatherLine = member.name.fatherName ? `בן ${member.name.fatherName}` : '';
    const parshaLine = member.barMitzvahParsha ? `פרשת ${member.barMitzvahParsha}` : '';
    const phoneLine = member.phone || '';
    const wifeLine = member.wife ? `אשה: ${member.wife.firstName} בת ${member.wife.fatherName}` : '';
    const yahrzeitLines = (member.yahrzeits ?? []).map(y => `${y.name}: ${formatYahrzeit(y.day, y.month)}`).join('<br>');

    const html = `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8">
  <style>
    body { margin: 0; font-family: 'Arial Hebrew', Arial, sans-serif; background: #f5f0e8; display: flex; justify-content: center; align-items: center; min-height: 100vh; }
    .card { width: 320px; border-radius: 20px; overflow: hidden; box-shadow: 0 8px 32px rgba(0,0,0,0.18); background: white; }
    .header { background: linear-gradient(135deg, ${tribeColor}, ${tribeColor}cc); padding: 28px 20px 48px; text-align: center; position: relative; }
    .tribe-badge { position: absolute; top: 12px; right: 12px; background: rgba(255,255,255,0.3); color: white; font-size: 11px; font-weight: 900; padding: 2px 10px; border-radius: 999px; border: 1px solid rgba(255,255,255,0.4); }
    .avatar { width: 68px; height: 68px; border-radius: 50%; background: rgba(255,255,255,0.25); border: 2px solid rgba(255,255,255,0.5); display: flex; align-items: center; justify-content: center; margin: 0 auto; font-size: 30px; font-weight: 900; color: white; }
    .name-pill { margin: -22px 16px 0; background: white; border-radius: 14px; padding: 10px 14px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); border: 1px solid rgba(0,0,0,0.06); position: relative; }
    .name-pill .first { font-size: 17px; font-weight: 900; color: #1c1917; text-align: center; }
    .name-pill .last { font-size: 13px; color: #78350f; text-align: center; }
    .name-pill .father { font-size: 11px; color: #d97706; text-align: center; }
    .body { padding: 12px 16px 20px; display: flex; flex-direction: column; gap: 8px; }
    .row { display: flex; align-items: center; gap: 8px; font-size: 13px; color: #451a03; }
    .label { font-weight: 700; color: #92400e; min-width: 80px; }
    .divider { border: none; border-top: 1px solid #fde68a; margin: 4px 0; }
    .footer { background: #fffbeb; border-top: 1px solid #fde68a; padding: 8px 16px; text-align: center; font-size: 10px; color: #a16207; }
    @media print { body { background: white; } .card { box-shadow: none; } }
  </style></head><body>
  <div class="card">
    <div class="header">
      ${tribeName ? `<div class="tribe-badge">${tribeName}</div>` : ''}
      <div class="avatar">${member.name.firstName[0]}</div>
    </div>
    <div class="name-pill">
      <div class="first">${member.name.firstName}</div>
      <div class="last">${member.name.lastName}</div>
      ${fatherLine ? `<div class="father">${fatherLine}</div>` : ''}
    </div>
    <div class="body">
      ${parshaLine ? `<div class="row"><span class="label">📖 פרשה</span><span>${parshaLine}</span></div>` : ''}
      ${phoneLine ? `<div class="row" dir="ltr"><span class="label" dir="rtl">📞 טלפון</span><span>${phoneLine}</span></div>` : ''}
      ${wifeLine ? `<div class="row"><span class="label">❤️ אשה</span><span>${wifeLine}</span></div>` : ''}
      ${yahrzeitLines ? `<hr class="divider"><div class="row" style="flex-direction:column;align-items:flex-start;gap:4px"><span class="label">🕯️ יארצייטים</span><span style="font-size:12px">${yahrzeitLines}</span></div>` : ''}
    </div>
    <div class="footer">דוקנט · ניהול חברי קהילה</div>
  </div>
  <script>window.onload = () => { window.print(); }<\/script>
  </body></html>`;

    const win = window.open('', '_blank', 'width=420,height=640');
    if (win) { win.document.write(html); win.document.close(); }
  }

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
            {member.dateOfBirth && (
              <DetailRow icon={<Calendar size={15} className="text-amber-500" />} label="תאריך לידה">
                <span className="font-semibold text-amber-950">{formatHebrewDate(member.dateOfBirth)}</span>
              </DetailRow>
            )}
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
                        {son.firstName} בן {member.name.firstName}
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
        <div className="border-t border-amber-100 px-6 py-4 flex gap-2">
          <button
            onClick={printMember}
            className="bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl py-2.5 px-3 font-extrabold text-sm transition-colors flex items-center gap-1.5 shrink-0"
            title="הדפסת כרטיסייה"
          >
            <Printer size={15} />
          </button>
          {canEdit && (
            <button
              onClick={() => onEdit?.(member)}
              className="flex-1 bg-amber-600 hover:bg-amber-700 text-white rounded-2xl py-2.5 font-extrabold text-sm transition-colors"
            >
              עריכה
            </button>
          )}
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
        {label && <p className="text-xs text-amber-600 mb-0.5 font-semibold">{label}</p>}
        <div className="text-sm text-amber-950">{children}</div>
      </div>
    </div>
  );
}
