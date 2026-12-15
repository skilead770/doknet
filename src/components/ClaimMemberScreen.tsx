import { useState } from 'react';
import type { User } from 'firebase/auth';
import { Search, UserCheck, UserPlus, ArrowLeft } from 'lucide-react';
import type { CommunityMember } from '../types';
import { claimMemberRecord } from '../lib/authService';
import { findBestMatches } from '../lib/fuzzyMatch';

interface Props {
  user: User;
  fullName: string;
  members: CommunityMember[];
  onClaimed: (member: CommunityMember) => void;
  onCreateNew: () => void;
  onSignOut: () => void;
}

export default function ClaimMemberScreen({ user, fullName, members, onClaimed, onCreateNew, onSignOut }: Props) {
  const [mode, setMode] = useState<'choose' | 'search'>('choose');
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Pre-compute suggestions from full name
  const suggestions = findBestMatches(fullName, members, 5).filter(r => r.score >= 0.5);

  const searchResults = query.trim().length >= 2
    ? members.filter(m =>
        `${m.name.firstName} ${m.name.lastName}`.includes(query) ||
        `${m.name.lastName} ${m.name.firstName}`.includes(query)
      ).slice(0, 10)
    : suggestions.map(s => s.member);

  async function handleClaim(member: CommunityMember) {
    setBusy(true); setError('');
    try {
      await claimMemberRecord(user.uid, user.email ?? '', member.id);
      onClaimed(member);
    } catch {
      setError('שגיאה בקישור הכרטיס. נסה שוב.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col items-center justify-center px-4 py-8" dir="rtl">
      <div className="w-full max-w-sm flex flex-col gap-4">

        <div className="text-center">
          <p className="text-stone-500 text-xs">{user.email}</p>
          <h2 className="text-xl font-extrabold text-stone-800 font-['Heebo'] mt-1">ברוך הבא, {fullName}!</h2>
          <p className="text-stone-500 text-sm mt-1">נא לקשר את החשבון שלך לכרטיס בקהילה</p>
        </div>

        {mode === 'choose' && (
          <div className="bg-white rounded-3xl border border-stone-200 p-5 flex flex-col gap-3 shadow-sm">
            <button
              onClick={() => setMode('search')}
              className="flex items-center justify-between gap-3 w-full border border-amber-200 hover:bg-amber-50 rounded-2xl px-4 py-3.5 transition-all text-right"
            >
              <div>
                <p className="font-extrabold text-stone-800 text-sm">מצא את הכרטיס שלי</p>
                <p className="text-xs text-stone-500 mt-0.5">הנתונים שלי כבר קיימים ברשימה</p>
              </div>
              <UserCheck size={22} className="text-amber-600 shrink-0" />
            </button>

            <button
              onClick={onCreateNew}
              className="flex items-center justify-between gap-3 w-full border border-stone-200 hover:bg-stone-50 rounded-2xl px-4 py-3.5 transition-all text-right"
            >
              <div>
                <p className="font-extrabold text-stone-800 text-sm">הוסף פרטים חדשים</p>
                <p className="text-xs text-stone-500 mt-0.5">אני חדש ברשימה, אמלא את הפרטים</p>
              </div>
              <UserPlus size={22} className="text-stone-500 shrink-0" />
            </button>
          </div>
        )}

        {mode === 'search' && (
          <div className="bg-white rounded-3xl border border-stone-200 p-5 flex flex-col gap-3 shadow-sm">
            <button onClick={() => setMode('choose')} className="flex items-center gap-1 text-xs text-stone-400 hover:text-stone-600">
              <ArrowLeft size={12} /> חזרה
            </button>

            <div className="relative">
              <Search size={14} className="absolute top-1/2 -translate-y-1/2 right-3 text-stone-400 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="חפש לפי שם..."
                autoFocus
                className="w-full border border-stone-200 rounded-xl pr-9 pl-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>

            {!query && suggestions.length > 0 && (
              <p className="text-xs text-amber-600 font-bold">הצעות על פי השם שהזנת:</p>
            )}

            <div className="flex flex-col gap-1.5 max-h-64 overflow-y-auto">
              {searchResults.length === 0 && (
                <p className="text-xs text-stone-400 text-center py-4">לא נמצאו תוצאות</p>
              )}
              {searchResults.map(member => (
                <button
                  key={member.id}
                  onClick={() => handleClaim(member)}
                  disabled={busy}
                  className="flex items-center justify-between gap-2 border border-stone-100 hover:border-amber-300 hover:bg-amber-50 rounded-xl px-3 py-2.5 text-right transition-all disabled:opacity-60"
                >
                  <div>
                    <p className="font-bold text-stone-800 text-sm">{member.name.lastName} {member.name.firstName}</p>
                    {member.tribe && <p className="text-xs text-stone-400">{member.tribe}</p>}
                  </div>
                  <UserCheck size={15} className="text-amber-500 shrink-0" />
                </button>
              ))}
            </div>

            {error && <p className="text-xs text-red-600 font-bold">{error}</p>}
          </div>
        )}

        <button onClick={onSignOut} className="text-xs text-stone-400 hover:text-stone-600 font-bold text-center">
          התנתק
        </button>
      </div>
    </div>
  );
}
