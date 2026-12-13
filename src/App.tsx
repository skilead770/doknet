import { useState } from 'react';
import { Search } from 'lucide-react';
import { SAMPLE_MEMBERS } from './data/sampleData';
import MemberCard from './components/MemberCard';

export default function App() {
  const [query, setQuery] = useState('');

  const filtered = SAMPLE_MEMBERS.filter(m => {
    if (!query) return true;
    const q = query.toLowerCase();
    return (
      m.name.firstName.includes(q) ||
      m.name.lastName.includes(q) ||
      m.name.fatherName.includes(q) ||
      m.phone.includes(q) ||
      m.wife?.firstName.includes(q) ||
      m.sons.some(s => s.firstName.includes(q))
    );
  });

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col" dir="rtl">
      {/* Navbar */}
      <header className="bg-blue-700 text-white px-4 py-4 shadow-md">
        <h1 className="text-2xl font-bold tracking-wide">דקנט</h1>
        <p className="text-blue-200 text-sm">ניהול חברי קהילה</p>
      </header>

      {/* Search */}
      <div className="px-4 pt-5 pb-2 max-w-2xl w-full mx-auto">
        <div className="relative">
          <Search size={16} className="absolute top-3 right-3 text-slate-400" />
          <input
            type="text"
            placeholder="חיפוש לפי שם, טלפון..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="w-full border border-slate-200 rounded-xl pr-9 pl-4 py-2.5 text-sm bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
        </div>
        <p className="text-xs text-slate-400 mt-2 px-1">
          {filtered.length} חברים
        </p>
      </div>

      {/* Member list */}
      <main className="px-4 pb-10 max-w-2xl w-full mx-auto flex flex-col gap-3">
        {filtered.map(member => (
          <MemberCard key={member.id} member={member} />
        ))}
        {filtered.length === 0 && (
          <p className="text-center text-slate-400 mt-10">לא נמצאו תוצאות</p>
        )}
      </main>
    </div>
  );
}
