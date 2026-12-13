import { useState, useEffect } from 'react';
import { Search, Plus, Users, LogIn, LogOut, BookOpen } from 'lucide-react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from './lib/firebaseClient';
import { signInWithGoogle, signOut } from './lib/authService';
import { SAMPLE_MEMBERS } from './data/sampleData';
import type { CommunityMember } from './types';
import MemberCard from './components/MemberCard';
import MemberDetailModal from './components/MemberDetailModal';
import MemberFormModal from './components/MemberFormModal';
import WeeklyReport from './components/WeeklyReport';

type MemberDraft = Omit<CommunityMember, 'status' | 'createdAt' | 'updatedAt'>;

export default function App() {
  const [members, setMembers] = useState<CommunityMember[]>(SAMPLE_MEMBERS);
  const [query, setQuery] = useState('');
  const [selectedMember, setSelectedMember] = useState<CommunityMember | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingMember, setEditingMember] = useState<CommunityMember | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<'members' | 'weekly'>('members');

  useEffect(() => {
    if (!auth) return;
    const unsubscribe = onAuthStateChanged(auth, setCurrentUser);
    return unsubscribe;
  }, []);

  const loggedInMember = currentUser?.email
    ? members.find(m => m.email?.toLowerCase() === currentUser.email!.toLowerCase()) ?? null
    : null;

  const filtered = members.filter(m => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      m.name.firstName.includes(q) ||
      m.name.lastName.includes(q) ||
      m.name.fatherName.includes(q) ||
      m.phone.includes(q) ||
      (m.email ?? '').toLowerCase().includes(q) ||
      m.wife?.firstName.includes(q) ||
      m.sons.some(s => s.firstName.includes(q))
    );
  });

  function handleSave(draft: MemberDraft) {
    setMembers(prev => {
      const exists = prev.find(m => m.id === draft.id);
      if (exists) {
        return prev.map(m => m.id === draft.id ? { ...m, ...draft } : m);
      }
      return [{ ...draft, status: 'approved' as const }, ...prev];
    });
    setShowForm(false);
    setEditingMember(null);
  }

  function handleEdit(member: CommunityMember) {
    setSelectedMember(null);
    setEditingMember(member);
  }

  async function handleSignIn() {
    try { await signInWithGoogle(); } catch (e) { console.error(e); }
  }

  async function handleSignOut() {
    try { await signOut(); } catch (e) { console.error(e); }
  }

  return (
    <div className="min-h-screen bg-amber-50/40 flex flex-col" dir="rtl">
      {/* Header */}
      <header className="bg-gradient-to-r from-amber-500 via-amber-600 to-yellow-500 text-white px-5 py-5 shadow-lg">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="bg-white/10 rounded-xl p-2.5">
              <Users size={22} />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-wide leading-none font-['Heebo']">דוקנט</h1>
              <p className="text-amber-100 text-sm mt-0.5">ניהול חברי קהילה</p>
            </div>
          </div>

          {/* Auth area */}
          {currentUser ? (
            <div className="flex items-center gap-2 shrink-0">
              {currentUser.photoURL && (
                <img src={currentUser.photoURL} alt="" className="w-8 h-8 rounded-full border-2 border-white/40" />
              )}
              <span className="text-xs font-semibold text-amber-100 hidden sm:block max-w-24 truncate">
                {currentUser.displayName}
              </span>
              <button
                onClick={handleSignOut}
                className="flex items-center gap-1 bg-white/20 hover:bg-white/30 text-white rounded-xl px-3 py-1.5 text-xs font-bold transition-colors"
              >
                <LogOut size={13} />
                התנתק
              </button>
            </div>
          ) : (
            <button
              onClick={handleSignIn}
              className="flex items-center gap-1.5 bg-white/20 hover:bg-white/30 text-white rounded-xl px-3 py-1.5 text-xs font-bold transition-colors shrink-0"
            >
              <LogIn size={13} />
              התחבר
            </button>
          )}
        </div>
      </header>

      {/* Tab bar */}
      <div className="bg-white border-b border-amber-200/80 px-4 shadow-xs">
        <div className="max-w-2xl mx-auto flex gap-1 py-2">
          <TabBtn active={activeTab === 'members'} onClick={() => setActiveTab('members')}>
            <Users size={15} /> חברים
          </TabBtn>
          <TabBtn active={activeTab === 'weekly'} onClick={() => setActiveTab('weekly')}>
            <BookOpen size={15} /> דוח שבועי
          </TabBtn>
        </div>
      </div>

      {activeTab === 'weekly' ? (
        <div className="px-4 pt-4 pb-28 max-w-2xl w-full mx-auto">
          <WeeklyReport members={members} />
        </div>
      ) : (
      <div className="px-4 pt-5 pb-3 max-w-2xl w-full mx-auto flex flex-col gap-3">
        {/* Search */}
        <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-4">
          <div className="relative">
            <Search size={15} className="absolute top-1/2 -translate-y-1/2 right-3.5 text-amber-400 pointer-events-none" />
            <input
              type="text"
              placeholder="חיפוש לפי שם, טלפון, מייל..."
              value={query}
              onChange={e => setQuery(e.target.value)}
              className="w-full border border-amber-300 rounded-xl pr-10 pl-4 py-2.5 text-sm bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500 placeholder:text-amber-400"
            />
          </div>
        </div>

        {/* Member list container */}
        <div className="bg-white rounded-3xl border border-amber-200/80 shadow-sm p-5 sm:p-6">
          <div className="flex items-center justify-between border-b border-amber-100 pb-4 mb-3">
            <h3 className="text-xl font-extrabold text-amber-950 font-['Heebo'] flex items-center gap-2">
              <Users className="w-5 h-5 text-amber-600" />
              חברי הקהילה
            </h3>
            <span className="text-xs font-semibold text-amber-800">
              {filtered.length} {filtered.length === 1 ? 'חבר' : 'חברים'}
            </span>
          </div>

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
      )}

      {/* FAB — members tab only */}
      {activeTab === 'members' && (
        <button
          onClick={() => setShowForm(true)}
          className="fixed bottom-6 left-5 flex items-center gap-2 bg-amber-600 hover:bg-amber-700 text-white px-5 py-3.5 rounded-full shadow-lg shadow-amber-200 font-extrabold text-sm transition-all active:scale-95"
        >
          <Plus size={18} />
          הוסף חבר
        </button>
      )}

      {/* Modals */}
      {selectedMember && (
        <MemberDetailModal
          member={selectedMember}
          onClose={() => setSelectedMember(null)}
          loggedInMember={loggedInMember}
          onEdit={handleEdit}
        />
      )}
      {(showForm || editingMember) && (
        <MemberFormModal
          onSave={handleSave}
          onClose={() => { setShowForm(false); setEditingMember(null); }}
          initialData={editingMember ?? undefined}
        />
      )}
    </div>
  );
}

function TabBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 px-4 py-2 rounded-xl font-extrabold text-sm transition-all ${
        active ? 'bg-amber-600 text-white shadow-sm' : 'text-amber-800 hover:bg-amber-50'
      }`}
    >
      {children}
    </button>
  );
}
