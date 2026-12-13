import { useState } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';
import type { CommunityMember, HebrewDate } from '../types';
import { getBarMitzvahParsha } from '../lib/hebrewDate';

type MemberDraft = Omit<CommunityMember, 'id' | 'status' | 'createdAt' | 'updatedAt'>;

interface Props {
  onSave: (member: MemberDraft) => void;
  onClose: () => void;
}

const MONTHS = [
  { value: 1, label: 'ניסן' }, { value: 2, label: 'אייר' }, { value: 3, label: 'סיוון' },
  { value: 4, label: 'תמוז' }, { value: 5, label: 'אב' }, { value: 6, label: 'אלול' },
  { value: 7, label: 'תשרי' }, { value: 8, label: 'חשוון' }, { value: 9, label: 'כסלו' },
  { value: 10, label: 'טבת' }, { value: 11, label: 'שבט' }, { value: 12, label: 'אדר' },
  { value: 13, label: 'אדר ב׳' },
];

const DAYS = Array.from({ length: 30 }, (_, i) => i + 1);
const YEARS = Array.from({ length: 101 }, (_, i) => 5700 + i);

function emptyDate(): HebrewDate { return { year: 5750, month: 7, day: 1 }; }

export default function MemberFormModal({ onSave, onClose }: Props) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState<HebrewDate>(emptyDate());
  const [hasWife, setHasWife] = useState(false);
  const [wifeFirstName, setWifeFirstName] = useState('');
  const [wifeFatherName, setWifeFatherName] = useState('');
  const [sons, setSons] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const parsha = getBarMitzvahParsha(dob);

  function updateDob(partial: Partial<HebrewDate>) {
    setDob(prev => ({ ...prev, ...partial }));
  }

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (!firstName.trim()) e.firstName = 'שדה חובה';
    if (!lastName.trim()) e.lastName = 'שדה חובה';
    if (!fatherName.trim()) e.fatherName = 'שדה חובה';
    if (!phone.trim()) e.phone = 'שדה חובה';
    if (hasWife && !wifeFirstName.trim()) e.wifeFirstName = 'שדה חובה';
    if (hasWife && !wifeFatherName.trim()) e.wifeFatherName = 'שדה חובה';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function handleSubmit() {
    if (!validate()) return;
    const draft: MemberDraft = {
      name: { firstName: firstName.trim(), lastName: lastName.trim(), fatherName: fatherName.trim(), gender: 'male' },
      phone: phone.trim(),
      dateOfBirth: dob,
      barMitzvahParsha: parsha !== 'לא ידוע' ? parsha : undefined,
      wife: hasWife
        ? { firstName: wifeFirstName.trim(), lastName: lastName.trim(), fatherName: wifeFatherName.trim(), gender: 'female' }
        : undefined,
      sons: sons.filter(Boolean).map(s => ({ firstName: s.trim() })),
    };
    onSave(draft);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-white w-full sm:max-w-lg sm:rounded-2xl rounded-t-2xl shadow-2xl flex flex-col max-h-[92dvh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h2 className="text-lg font-bold text-slate-800">הוספת חבר קהילה</h2>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-slate-100 transition-colors">
            <X size={18} className="text-slate-500" />
          </button>
        </div>

        {/* Form */}
        <div className="overflow-y-auto flex-1 px-6 py-5 flex flex-col gap-5">
          <FormSection title="פרטים אישיים">
            <Field label="שם פרטי" error={errors.firstName}>
              <input className={input(errors.firstName)} value={firstName} onChange={e => setFirstName(e.target.value)} placeholder="ישראל" />
            </Field>
            <Field label="שם משפחה" error={errors.lastName}>
              <input className={input(errors.lastName)} value={lastName} onChange={e => setLastName(e.target.value)} placeholder="ישראלי" />
            </Field>
            <Field label="שם האב" error={errors.fatherName}>
              <input className={input(errors.fatherName)} value={fatherName} onChange={e => setFatherName(e.target.value)} placeholder="אברהם" />
            </Field>
            <Field label="טלפון" error={errors.phone}>
              <input className={input(errors.phone)} dir="ltr" value={phone} onChange={e => setPhone(e.target.value)} placeholder="050-0000000" type="tel" />
            </Field>
          </FormSection>

          <FormSection title="תאריך לידה עברי">
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-xs text-slate-500 block mb-1">יום</label>
                <select className={select()} value={dob.day} onChange={e => updateDob({ day: Number(e.target.value) })}>
                  {DAYS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-500 block mb-1">חודש</label>
                <select className={select()} value={dob.month} onChange={e => updateDob({ month: Number(e.target.value) })}>
                  {MONTHS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-500 block mb-1">שנה</label>
                <select className={select()} value={dob.year} onChange={e => updateDob({ year: Number(e.target.value) })}>
                  {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
            </div>
            <div className="mt-2 bg-indigo-50 rounded-xl px-4 py-2.5 flex items-center gap-2">
              <span className="text-xs text-indigo-500">פרשת בר מצווה:</span>
              <span className="text-sm font-semibold text-indigo-700">{parsha}</span>
            </div>
          </FormSection>

          <FormSection title="משפחה">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={hasWife}
                onChange={e => setHasWife(e.target.checked)}
                className="w-4 h-4 accent-indigo-600"
              />
              <span className="text-sm text-slate-700">יש אשה</span>
            </label>

            {hasWife && (
              <div className="flex flex-col gap-3 mt-2 pl-6 border-r-2 border-indigo-100 pr-4">
                <Field label="שם פרטי של האשה" error={errors.wifeFirstName}>
                  <input className={input(errors.wifeFirstName)} value={wifeFirstName} onChange={e => setWifeFirstName(e.target.value)} placeholder="שרה" />
                </Field>
                <Field label="שם אביה" error={errors.wifeFatherName}>
                  <input className={input(errors.wifeFatherName)} value={wifeFatherName} onChange={e => setWifeFatherName(e.target.value)} placeholder="משה" />
                </Field>
              </div>
            )}

            <div className="mt-1">
              <p className="text-sm font-semibold text-slate-600 mb-2">בנים</p>
              <div className="flex flex-col gap-2">
                {sons.map((son, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      className={input()}
                      value={son}
                      onChange={e => setSons(prev => prev.map((s, j) => j === i ? e.target.value : s))}
                      placeholder={`שם הבן ה-${i + 1}`}
                    />
                    <button
                      type="button"
                      onClick={() => setSons(prev => prev.filter((_, j) => j !== i))}
                      className="p-1.5 text-slate-400 hover:text-rose-500 transition-colors shrink-0"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setSons(prev => [...prev, ''])}
                className="mt-2 flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-800 font-medium transition-colors"
              >
                <Plus size={15} /> הוסף בן
              </button>
            </div>
          </FormSection>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-100 px-6 py-4 flex gap-3">
          <button
            onClick={handleSubmit}
            className="flex-1 bg-indigo-600 text-white rounded-xl py-2.5 font-semibold text-sm hover:bg-indigo-700 transition-colors"
          >
            שמירה
          </button>
          <button
            onClick={onClose}
            className="flex-1 bg-slate-100 text-slate-700 rounded-xl py-2.5 font-semibold text-sm hover:bg-slate-200 transition-colors"
          >
            ביטול
          </button>
        </div>
      </div>
    </div>
  );
}

function input(error?: string) {
  return `w-full border ${error ? 'border-rose-400' : 'border-slate-200'} rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400`;
}

function select() {
  return 'w-full border border-slate-200 rounded-xl px-2 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400';
}

function FormSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">{title}</h3>
      <div className="flex flex-col gap-3">{children}</div>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-sm font-medium text-slate-700 block mb-1">{label}</label>
      {children}
      {error && <p className="text-xs text-rose-500 mt-1">{error}</p>}
    </div>
  );
}
