import { useState } from 'react';
import { Search, Plus, Users } from 'lucide-react';
import { SAMPLE_MEMBERS } from './data/sampleData';
import type { CommunityMember } from './types';
import MemberCard from './components/MemberCard';
import MemberDetailModal from './components/MemberDetailModal';
import MemberFormModal from './components/MemberFormModal';

export default function App() {
  const [members, setMembers] = useState<CommunityMember[]>(SAMPLE_MEMBERS);
  const [query, setQuery] = useState('');
  const [selectedMember, setSelectedMember] = useState<CommunityMember | null>(null);
  const [showForm, setShowForm] = useState(false);

  const filtered = members.filter(m => {
    if (!query.trim()) return true;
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

  function handleSave(draft: Omit<CommunityMember, 'id' | 'status' | 'createdAt' | 'updatedAt'>) {
    const newMember: CommunityMember = {
      ...draft,
      id: 'member_' + Date.now(),
      status: 'approved',
    };
    setMembers(prev => [newMember, ...prev]);
    setShowForm(false);
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col" dir="rtl">
      {/* Header */}
      <header className="bg-indigo-700 text-white px-5 py-5 shadow-lg">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <div className="bg-white/10 rounded-xl p-2.5">
            <Users size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-wide leading-none">דקנט</h1>
            <p className="text-indigo-200 text-sm mt-0.5">ניהול חברי קהילה</p>
          </div>
        </div>
      </header>

      {/* Search + count */}
      <div className="px-4 pt-5 pb-3 max-w-2xl w-full mx-auto">
        <div className="relative">
          <Search size={15} className="absolute top-1/2 -translate-y-1/2 right-3.5 text-slate-400 pointer-events-none" />
          <input
            type="text"
            placeholder="חיפוש לפי שם, טלפון..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="w-full border border-slate-200 rounded-2xl pr-10 pl-4 py-3 text-sm bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 placeholder:text-slate-400"
          />
        </div>
        <p className="text-xs text-slate-400 mt-2 px-1">
          {filtered.length} {filtered.length === 1 ? 'חבר' : 'חברים'}
        </p>
      </div>

      {/* Member list */}
      <main className="px-4 pb-28 max-w-2xl w-full mx-auto flex flex-col gap-3 flex-1">
        {filtered.map(member => (
          <MemberCard
            key={member.id}
            member={member}
            onClick={() => setSelectedMember(member)}
          />
        ))}

        {filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center mt-20 text-slate-400">
            <Users size={40} className="mb-3 opacity-30" />
            <p className="text-base font-medium">לא נמצאו חברים</p>
            <p className="text-sm mt-1">נסו לשנות את מונחי החיפוש</p>
          </div>
        )}
      </main>

      {/* FAB */}
      <button
        onClick={() => setShowForm(true)}
        className="fixed bottom-6 left-5 flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3.5 rounded-full shadow-lg shadow-indigo-200 font-semibold text-sm transition-all active:scale-95"
      >
        <Plus size={18} />
        הוסף חבר
      </button>

      {/* Modals */}
      {selectedMember && (
        <MemberDetailModal member={selectedMember} onClose={() => setSelectedMember(null)} />
      )}
      {showForm && (
        <MemberFormModal onSave={handleSave} onClose={() => setShowForm(false)} />
      )}
    </div>
  );
}
