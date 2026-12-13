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
    <div className="min-h-screen bg-amber-50/40 flex flex-col" dir="rtl">
      {/* Header */}
      <header className="bg-gradient-to-r from-amber-500 via-amber-600 to-yellow-500 text-white px-5 py-5 shadow-lg">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <div className="bg-white/10 rounded-xl p-2.5">
            <Users size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-wide leading-none font-['Heebo']">דוקנט</h1>
            <p className="text-amber-100 text-sm mt-0.5">ניהול חברי קהילה</p>
          </div>
        </div>
      </header>

      <div className="px-4 pt-5 pb-3 max-w-2xl w-full mx-auto flex flex-col gap-3">
        {/* Search */}
        <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-4">
          <div className="relative">
            <Search size={15} className="absolute top-1/2 -translate-y-1/2 right-3.5 text-amber-400 pointer-events-none" />
            <input
              type="text"
              placeholder="חיפוש לפי שם, טלפון..."
              value={query}
              onChange={e => setQuery(e.target.value)}
              className="w-full border border-amber-300 rounded-xl pr-10 pl-4 py-2.5 text-sm bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500 placeholder:text-amber-400"
            />
          </div>
        </div>

        {/* Member list container */}
        <div className="bg-white rounded-3xl border border-amber-200/80 shadow-sm p-5 sm:p-6">
          {/* Section header */}
          <div className="flex items-center justify-between border-b border-amber-100 pb-4 mb-3">
            <h3 className="text-xl font-extrabold text-amber-950 font-['Heebo'] flex items-center gap-2">
              <Users className="w-5 h-5 text-amber-600" />
              חברי הקהילה
            </h3>
            <span className="text-xs font-semibold text-amber-800">
              {filtered.length} {filtered.length === 1 ? 'חבר' : 'חברים'}
            </span>
          </div>

          {/* Rows */}
          <div className="flex flex-col gap-2">
            {filtered.map(member => (
              <MemberCard
                key={member.id}
                member={member}
                onClick={() => setSelectedMember(member)}
              />
            ))}

            {filtered.length === 0 && (
              <div className="flex flex-col items-center justify-center py-12 text-amber-400">
                <Users size={40} className="mb-3 opacity-30" />
                <p className="text-base font-extrabold text-amber-950 font-['Heebo']">לא נמצאו חברים</p>
                <p className="text-sm mt-1 text-amber-700">נסו לשנות את מונחי החיפוש</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* FAB */}
      <button
        onClick={() => setShowForm(true)}
        className="fixed bottom-6 left-5 flex items-center gap-2 bg-amber-600 hover:bg-amber-700 text-white px-5 py-3.5 rounded-full shadow-lg shadow-amber-200 font-extrabold text-sm transition-all active:scale-95"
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
