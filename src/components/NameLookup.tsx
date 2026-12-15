import { useState } from 'react';
import { Search, CheckCircle, XCircle, ArrowRight } from 'lucide-react';
import { MEMBERS_DATA } from '../data/membersData';

interface Props {
  onBack: () => void;
}

export default function NameLookup({ onBack }: Props) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName]   = useState('');
  const [searched, setSearched]   = useState(false);

  const matches = searched
    ? MEMBERS_DATA.filter(m => {
        const fn = m.name.firstName.trim();
        const ln = m.name.lastName.trim();
        const qFirst = firstName.trim();
        const qLast  = lastName.trim();
        if (!qFirst && !qLast) return false;
        const firstOk = !qFirst || fn.includes(qFirst) || qFirst.includes(fn);
        const lastOk  = !qLast  || ln.includes(qLast)  || qLast.includes(ln);
        return firstOk && lastOk;
      })
    : [];

  function handleSearch() {
    if (!firstName.trim() && !lastName.trim()) return;
    setSearched(true);
  }

  function handleChange() {
    setSearched(false);
  }

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-stone-200 p-6 flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <button onClick={onBack} className="text-stone-400 hover:text-stone-600 p-1">
          <ArrowRight size={16} />
        </button>
        <div className="flex items-center gap-2">
          <Search size={16} className="text-amber-600" />
          <span className="font-extrabold text-stone-700 font-['Heebo']">בדיקת שם ברשימה</span>
        </div>
      </div>

      <p className="text-xs text-stone-400 -mt-2">הזן שם פרטי ו/או שם משפחה לבדיקה</p>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-stone-500">שם פרטי</label>
          <input
            value={firstName}
            onChange={e => { setFirstName(e.target.value); handleChange(); }}
            onKeyDown={e => e.key === 'Enter' && handleSearch()}
            placeholder="ישראל"
            className="border border-stone-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-stone-500">שם משפחה</label>
          <input
            value={lastName}
            onChange={e => { setLastName(e.target.value); handleChange(); }}
            onKeyDown={e => e.key === 'Enter' && handleSearch()}
            placeholder="ישראלי"
            className="border border-stone-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
        </div>
      </div>

      <button
        onClick={handleSearch}
        disabled={!firstName.trim() && !lastName.trim()}
        className="flex items-center justify-center gap-2 w-full bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-extrabold py-3 rounded-2xl transition-all text-sm"
      >
        <Search size={15} />
        חפש
      </button>

      {searched && (
        <div className="flex flex-col gap-2">
          {matches.length > 0 ? (
            <>
              <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-2xl px-4 py-3">
                <CheckCircle size={18} className="text-green-600 shrink-0" />
                <p className="text-sm font-extrabold text-green-800 font-['Heebo']">
                  נמצאו {matches.length} תוצאות
                </p>
              </div>
              <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto">
                {matches.map(m => (
                  <div key={m.id} className="flex items-center gap-3 border border-stone-100 rounded-xl px-3 py-2.5">
                    <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
                      <span className="text-amber-700 font-black text-sm">{m.name.firstName[0]}</span>
                    </div>
                    <div>
                      <p className="font-bold text-stone-800 text-sm">{m.name.lastName} {m.name.firstName}</p>
                      {m.name.fatherName && (
                        <p className="text-xs text-stone-400">{m.name.firstName} בן {m.name.fatherName}</p>
                      )}
                    </div>
                    {m.tribe && (
                      <span className="mr-auto text-xs font-bold text-amber-600">{m.tribe}</span>
                    )}
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-2xl px-4 py-3">
              <XCircle size={18} className="text-red-500 shrink-0" />
              <p className="text-sm font-extrabold text-red-700 font-['Heebo']">
                השם לא נמצא ברשימה
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
