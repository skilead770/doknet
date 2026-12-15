import { useState } from 'react';
import { ClipboardList, CheckCircle, AlertCircle, ArrowRight } from 'lucide-react';
import { db } from '../lib/firebaseClient';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import type { Tribe } from '../types';

interface Props {
  onBack: () => void;
}

export default function JoinQuestionnaire({ onBack }: Props) {
  const [firstName, setFirstName]     = useState('');
  const [lastName, setLastName]       = useState('');
  const [fatherName, setFatherName]   = useState('');
  const [tribe, setTribe]             = useState<Tribe | ''>('');
  const [phone, setPhone]             = useState('');
  const [email, setEmail]             = useState('');
  const [submitted, setSubmitted]     = useState(false);
  const [saving, setSaving]           = useState(false);
  const [error, setError]             = useState('');

  async function handleSubmit() {
    if (!firstName.trim() || !lastName.trim()) {
      setError('שם פרטי ושם משפחה הם שדות חובה');
      return;
    }
    setSaving(true); setError('');
    try {
      if (db) {
        await addDoc(collection(db, 'joinRequests'), {
          firstName:  firstName.trim(),
          lastName:   lastName.trim(),
          fatherName: fatherName.trim() || null,
          tribe:      tribe || null,
          phone:      phone.trim() || null,
          email:      email.trim().toLowerCase() || null,
          status:     'pending',
          createdAt:  serverTimestamp(),
        });
      }
      setSubmitted(true);
    } catch {
      setError('שגיאה בשמירה. נסה שוב.');
    } finally {
      setSaving(false);
    }
  }

  if (submitted) {
    return (
      <div className="bg-white rounded-3xl shadow-sm border border-stone-200 p-8 flex flex-col items-center gap-4 text-center">
        <div className="bg-green-100 rounded-2xl p-4">
          <CheckCircle size={32} className="text-green-600" />
        </div>
        <p className="font-extrabold text-stone-800 text-lg font-['Heebo']">תודה! הפרטים נשלחו.</p>
        <p className="text-stone-500 text-sm leading-relaxed">
          הבקשה הועברה למנהלים.<br />ניצור איתך קשר בקרוב.
        </p>
        <button onClick={onBack} className="text-xs text-amber-600 font-bold hover:underline mt-2">
          חזרה לדף הכניסה
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-stone-200 p-6 flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <button onClick={onBack} className="text-stone-400 hover:text-stone-600 p-1">
          <ArrowRight size={16} />
        </button>
        <div className="flex items-center gap-2">
          <ClipboardList size={16} className="text-amber-600" />
          <span className="font-extrabold text-stone-700 font-['Heebo']">שאלון הצטרפות</span>
        </div>
      </div>

      <p className="text-xs text-stone-400 -mt-2">ללא צורך בהרשמה — המנהלים יקבלו את הפרטים</p>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-stone-500">שם פרטי *</label>
          <input
            value={firstName}
            onChange={e => setFirstName(e.target.value)}
            placeholder="ישראל"
            className="border border-stone-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-stone-500">שם משפחה *</label>
          <input
            value={lastName}
            onChange={e => setLastName(e.target.value)}
            placeholder="ישראלי"
            className="border border-stone-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-xs font-bold text-stone-500">שם האב</label>
        <input
          value={fatherName}
          onChange={e => setFatherName(e.target.value)}
          placeholder="אברהם"
          className="border border-stone-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-xs font-bold text-stone-500">שבט</label>
        <select
          value={tribe}
          onChange={e => setTribe(e.target.value as Tribe | '')}
          className="border border-stone-200 rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-400"
        >
          <option value="">— לא צוין —</option>
          <option value="כהן">כהן</option>
          <option value="לוי">לוי</option>
          <option value="ישראל">ישראל</option>
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-xs font-bold text-stone-500">טלפון</label>
        <input
          value={phone}
          onChange={e => setPhone(e.target.value)}
          placeholder="050-0000000"
          type="tel"
          dir="ltr"
          className="border border-stone-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-xs font-bold text-stone-500">אימייל</label>
        <input
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="israel@gmail.com"
          type="email"
          dir="ltr"
          className="border border-stone-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
        />
      </div>

      {error && (
        <p className="flex items-center gap-1.5 text-red-600 text-xs font-bold">
          <AlertCircle size={13} /> {error}
        </p>
      )}

      <button
        onClick={handleSubmit}
        disabled={saving || !firstName.trim() || !lastName.trim()}
        className="flex items-center justify-center gap-2 w-full bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white font-extrabold py-3.5 rounded-2xl transition-all text-sm"
      >
        <ClipboardList size={15} />
        {saving ? 'שולח...' : 'שלח שאלון'}
      </button>
    </div>
  );
}
