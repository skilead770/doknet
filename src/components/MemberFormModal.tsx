import { useState, useEffect } from 'react';
import { X, Plus, Trash2, Flame } from 'lucide-react';
import type { CommunityMember, Yahrzeit, Tribe, SonInLaw } from '../types';
import { getBarMitzvahParsha, HEB_NUMS, MONTH_NAMES, PARSHIOT } from '../lib/hebrewDate';

type MemberDraft = Omit<CommunityMember, 'status' | 'createdAt' | 'updatedAt'>;

interface Props {
  onSave: (member: MemberDraft) => Promise<void> | void;
  onClose: () => void;
  initialData?: CommunityMember;
}

const MONTHS = Object.entries(MONTH_NAMES).map(([v, label]) => ({ value: Number(v), label }));

const HEB_DAYS = Array.from({ length: 30 }, (_, i) => ({
  value: i + 1,
  label: HEB_NUMS[i + 1],
}));

const DEFAULT_DOB = { year: 5750, month: 7, day: 1 };
const DEFAULT_YZ = { name: '', day: 1, month: 7 };

export default function MemberFormModal({ onSave, onClose, initialData }: Props) {
  const isEdit = !!initialData;

  const [firstName, setFirstName] = useState(initialData?.name.firstName ?? '');
  const [lastName, setLastName] = useState(initialData?.name.lastName ?? '');
  const [fatherName, setFatherName] = useState(initialData?.name.fatherName ?? '');
  const [phone, setPhone] = useState(initialData?.phone ?? '');
  const [email, setEmail] = useState(initialData?.email ?? '');
  const [dob, setDob] = useState<{ year?: number; month: number; day: number }>(initialData?.dateOfBirth ?? DEFAULT_DOB);
  const [parsha, setParsha] = useState(initialData?.barMitzvahParsha ?? getBarMitzvahParsha(DEFAULT_DOB));
  const [hasWife, setHasWife] = useState(!!initialData?.wife);
  const [wifeFirstName, setWifeFirstName] = useState(initialData?.wife?.firstName ?? '');
  const [wifeFatherName, setWifeFatherName] = useState(initialData?.wife?.fatherName ?? '');
  const [sons, setSons] = useState<string[]>(initialData?.sons.map(s => s.firstName) ?? []);
  const [sonsInLaw, setSonsInLaw] = useState<SonInLaw[]>(initialData?.sonsInLaw ?? []);
  const [anniversary, setAnniversary] = useState<{ day: number; month: number } | null>(
    initialData?.weddingAnniversary ?? null
  );
  const [yahrzeits, setYahrzeits] = useState<Yahrzeit[]>(initialData?.yahrzeits ?? []);
  const [tribe, setTribe] = useState<Tribe | ''>(initialData?.tribe ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  // Suggest parsha when date changes (only if user hasn't manually picked one)
  useEffect(() => {
    const suggested = getBarMitzvahParsha(dob);
    if (suggested !== 'לא ידוע') setParsha(suggested);
  }, [dob.day, dob.month]);

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (!firstName.trim()) e.firstName = 'שדה חובה';
    if (!lastName.trim()) e.lastName = 'שדה חובה';
    if (hasWife && !wifeFirstName.trim()) e.wifeFirstName = 'שדה חובה';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit() {
    if (!validate()) return;
    setSaving(true);
    const draft: MemberDraft = {
      id: initialData?.id ?? crypto.randomUUID(),
      name: { firstName: firstName.trim(), lastName: lastName.trim(), fatherName: fatherName.trim(), gender: 'male' },
      phone: phone.trim(),
      ...(email.trim() ? { email: email.trim() } : {}),
      dateOfBirth: dob,
      ...(parsha ? { barMitzvahParsha: parsha } : {}),
      ...(hasWife ? { wife: { firstName: wifeFirstName.trim(), lastName: lastName.trim(), fatherName: wifeFatherName.trim(), gender: 'female' } } : {}),
      sons: sons.filter(Boolean).map(s => ({ firstName: s.trim() })),
      sonsInLaw: sonsInLaw.filter(s => s.firstName.trim()),
      ...(anniversary ? { weddingAnniversary: anniversary } : {}),
      yahrzeits: yahrzeits.filter(y => y.name.trim()),
      ...(tribe ? { tribe } : {}),
    };
    try {
      await onSave(draft);
    } finally {
      setSaving(false);
    }
  }

  function updateYahrzeit(index: number, partial: Partial<Yahrzeit>) {
    setYahrzeits(prev => prev.map((y, i) => i === index ? { ...y, ...partial } : y));
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-white w-full sm:max-w-lg sm:rounded-3xl rounded-t-3xl shadow-2xl border border-amber-200 flex flex-col max-h-[92dvh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-amber-100">
          <h2 className="text-lg font-extrabold text-amber-950 font-['Heebo']">
            {isEdit ? 'עריכת פרופיל' : 'הוספת חבר קהילה'}
          </h2>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-amber-100 transition-colors">
            <X size={18} className="text-amber-600" />
          </button>
        </div>

        {/* Form */}
        <div className="overflow-y-auto flex-1 px-6 py-5 flex flex-col gap-5">

          {/* פרטים אישיים */}
          <FormSection title="פרטים אישיים">
            <Field label="שם פרטי" error={errors.firstName}>
              <input className={input(errors.firstName)} value={firstName} onChange={e => setFirstName(e.target.value)} placeholder="ישראל" />
            </Field>
            <Field label="שם משפחה" error={errors.lastName}>
              <input className={input(errors.lastName)} value={lastName} onChange={e => setLastName(e.target.value)} placeholder="ישראלי" />
            </Field>
            <Field label="שם האב (אופציונלי)">
              <input className={input()} value={fatherName} onChange={e => setFatherName(e.target.value)} placeholder="אברהם" />
            </Field>
            <div>
              <label className="text-sm font-semibold text-amber-900 block mb-2">כהן / לוי / ישראל</label>
              <div className="flex gap-2">
                {(['כהן', 'לוי', 'ישראל'] as Tribe[]).map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTribe(tribe === t ? '' : t)}
                    className={`flex-1 py-2 rounded-xl font-extrabold text-sm border transition-all ${
                      tribe === t
                        ? t === 'כהן' ? 'bg-blue-600 text-white border-blue-600'
                          : t === 'לוי' ? 'bg-purple-600 text-white border-purple-600'
                          : 'bg-amber-700 text-white border-amber-700'
                        : 'bg-white border-amber-300 text-amber-800 hover:bg-amber-50'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <Field label="טלפון (אופציונלי)">
              <input className={input()} dir="ltr" value={phone} onChange={e => setPhone(e.target.value)} placeholder="050-0000000" type="tel" />
            </Field>
            <Field label="כתובת Gmail" error={errors.email}>
              <input className={input(errors.email)} dir="ltr" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="user@gmail.com" />
            </Field>
          </FormSection>

          {/* תאריך לידה */}
          <FormSection title="תאריך לידה עברי">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-amber-700 font-semibold block mb-1">יום</label>
                <select className={select()} value={dob.day} onChange={e => setDob(d => ({ ...d, day: Number(e.target.value) }))}>
                  {HEB_DAYS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-amber-700 font-semibold block mb-1">חודש</label>
                <select className={select()} value={dob.month} onChange={e => setDob(d => ({ ...d, month: Number(e.target.value) }))}>
                  {MONTHS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select>
              </div>
            </div>
            <Field label="פרשת בר מצווה">
              <select className={select()} value={parsha} onChange={e => setParsha(e.target.value)}>
                <option value="">-- בחר פרשה --</option>
                {PARSHIOT.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </Field>
          </FormSection>

          {/* משפחה */}
          <FormSection title="משפחה">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={hasWife} onChange={e => setHasWife(e.target.checked)} className="w-4 h-4 accent-amber-600" />
              <span className="text-sm text-amber-900 font-semibold">יש אשה</span>
            </label>

            {hasWife && (
              <div className="flex flex-col gap-3 mt-2 border-r-2 border-amber-200 pr-4">
                <Field label="שם פרטי של האשה" error={errors.wifeFirstName}>
                  <input className={input(errors.wifeFirstName)} value={wifeFirstName} onChange={e => setWifeFirstName(e.target.value)} placeholder="שרה" />
                </Field>
                <Field label="שם אביה" error={errors.wifeFatherName}>
                  <input className={input(errors.wifeFatherName)} value={wifeFatherName} onChange={e => setWifeFatherName(e.target.value)} placeholder="משה" />
                </Field>
              </div>
            )}

            <div className="mt-1">
              <p className="text-sm font-extrabold text-amber-950 font-['Heebo'] mb-2">בנים</p>
              <div className="flex flex-col gap-2">
                {sons.map((son, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      className={input()}
                      value={son}
                      onChange={e => setSons(prev => prev.map((s, j) => j === i ? e.target.value : s))}
                      placeholder={`שם הבן ה-${i + 1}`}
                    />
                    <button type="button" onClick={() => setSons(prev => prev.filter((_, j) => j !== i))} className="p-1.5 text-amber-400 hover:text-rose-500 transition-colors shrink-0">
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
              <button type="button" onClick={() => setSons(prev => [...prev, ''])} className="mt-2 flex items-center gap-1 text-sm text-amber-600 hover:text-amber-800 font-extrabold transition-colors">
                <Plus size={15} /> הוסף בן
              </button>
            </div>

            {/* חתנים */}
            <div className="mt-1 border-t border-amber-100 pt-3">
              <p className="text-sm font-extrabold text-amber-950 font-['Heebo'] mb-2">חתנים</p>
              <div className="flex flex-col gap-2">
                {sonsInLaw.map((sil, i) => (
                  <div key={i} className="bg-amber-50 rounded-xl border border-amber-200 p-3 flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-amber-600 shrink-0">חתן {i + 1}</span>
                      <button type="button" onClick={() => setSonsInLaw(prev => prev.filter((_, j) => j !== i))} className="mr-auto p-1 text-amber-400 hover:text-rose-500 transition-colors">
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-xs text-amber-700 font-semibold block mb-1">שם פרטי</label>
                        <input className={input()} value={sil.firstName}
                          onChange={e => setSonsInLaw(prev => prev.map((s, j) => j === i ? { ...s, firstName: e.target.value } : s))}
                          placeholder="שמואל" />
                      </div>
                      <div>
                        <label className="text-xs text-amber-700 font-semibold block mb-1">שם אביו</label>
                        <input className={input()} value={sil.fatherName}
                          onChange={e => setSonsInLaw(prev => prev.map((s, j) => j === i ? { ...s, fatherName: e.target.value } : s))}
                          placeholder="דוד" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <button type="button"
                onClick={() => setSonsInLaw(prev => [...prev, { firstName: '', fatherName: '', lastName: '' }])}
                className="mt-2 flex items-center gap-1 text-sm text-amber-600 hover:text-amber-800 font-extrabold transition-colors">
                <Plus size={15} /> הוסף חתן
              </button>
            </div>
          </FormSection>

          {/* תאריך נישואין */}
          <FormSection title="תאריך נישואין">
            {anniversary ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-amber-700 font-semibold block mb-1">יום</label>
                    <select className={select()} value={anniversary.day} onChange={e => setAnniversary(a => a ? { ...a, day: Number(e.target.value) } : a)}>
                      {HEB_DAYS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-amber-700 font-semibold block mb-1">חודש</label>
                    <select className={select()} value={anniversary.month} onChange={e => setAnniversary(a => a ? { ...a, month: Number(e.target.value) } : a)}>
                      {MONTHS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                    </select>
                  </div>
                </div>
                <button type="button" onClick={() => setAnniversary(null)} className="text-xs text-rose-400 hover:text-rose-600 font-semibold mt-1">
                  הסר תאריך נישואין
                </button>
              </>
            ) : (
              <button type="button"
                onClick={() => setAnniversary({ day: 1, month: 7 })}
                className="flex items-center gap-1 text-sm text-amber-600 hover:text-amber-800 font-extrabold transition-colors">
                <Plus size={15} /> הוסף תאריך נישואין
              </button>
            )}
          </FormSection>

          {/* יארצייטים */}
          <FormSection title="יארצייטים">
            <div className="flex flex-col gap-3">
              {yahrzeits.map((yz, i) => (
                <div key={i} className="bg-amber-50 rounded-xl border border-amber-200 p-3 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <Flame size={13} className="text-amber-500 shrink-0" />
                    <input
                      className={`${input()} flex-1`}
                      value={yz.name}
                      onChange={e => updateYahrzeit(i, { name: e.target.value })}
                      placeholder='שם הנפטר ז״ל'
                    />
                    <button type="button" onClick={() => setYahrzeits(prev => prev.filter((_, j) => j !== i))} className="p-1 text-amber-400 hover:text-rose-500 transition-colors shrink-0">
                      <Trash2 size={15} />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs text-amber-700 font-semibold block mb-1">יום</label>
                      <select className={select()} value={yz.day} onChange={e => updateYahrzeit(i, { day: Number(e.target.value) })}>
                        {HEB_DAYS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-amber-700 font-semibold block mb-1">חודש</label>
                      <select className={select()} value={yz.month} onChange={e => updateYahrzeit(i, { month: Number(e.target.value) })}>
                        {MONTHS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setYahrzeits(prev => [...prev, { ...DEFAULT_YZ }])}
              className="mt-1 flex items-center gap-1 text-sm text-amber-600 hover:text-amber-800 font-extrabold transition-colors"
            >
              <Plus size={15} /> הוסף יארצייט
            </button>
          </FormSection>

        </div>

        {/* Footer */}
        <div className="border-t border-amber-100 px-6 py-4 flex gap-3">
          <button onClick={handleSubmit} disabled={saving} className="flex-1 bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white rounded-2xl py-2.5 font-extrabold text-sm transition-colors">
            {saving ? 'שומר...' : isEdit ? 'שמור שינויים' : 'שמירה'}
          </button>
          <button onClick={onClose} className="flex-1 bg-amber-100 hover:bg-amber-200 text-amber-950 rounded-2xl py-2.5 font-extrabold text-sm transition-colors">
            ביטול
          </button>
        </div>
      </div>
    </div>
  );
}

function input(error?: string) {
  return `w-full border ${error ? 'border-rose-400' : 'border-amber-300'} rounded-xl px-3 py-2 text-sm bg-amber-50/40 focus:outline-hidden focus:ring-2 focus:ring-amber-500`;
}

function select() {
  return 'w-full border border-amber-300 rounded-xl px-2 py-2 text-sm bg-amber-50/40 focus:outline-hidden focus:ring-2 focus:ring-amber-500';
}

function FormSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-amber-50/50 rounded-2xl border border-amber-100 p-4">
      <h3 className="text-xs font-extrabold text-amber-700 uppercase tracking-widest mb-3 font-['Heebo']">{title}</h3>
      <div className="flex flex-col gap-3">{children}</div>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-sm font-semibold text-amber-900 block mb-1">{label}</label>
      {children}
      {error && <p className="text-xs text-rose-500 mt-1">{error}</p>}
    </div>
  );
}
