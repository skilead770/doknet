import { useState, useEffect } from 'react';
import { Search, Plus, Users, BookOpen, LayoutGrid, List, Layers, ShieldCheck, Pencil, ChevronDown, ChevronUp, Menu, Lightbulb } from 'lucide-react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { collection, getDocs, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './lib/firebaseClient';
import { signOut, resolveUserRole, claimMemberRecord } from './lib/authService';
import { MEMBERS_DATA } from './data/membersData';
import type { CommunityMember, UserRole, Manager } from './types';
import FlipCard from './components/FlipCard';
import DrawerView from './components/DrawerView';
import MemberDetailModal from './components/MemberDetailModal';
import MemberFormModal from './components/MemberFormModal';
import ManagerDashboard from './components/ManagerDashboard';
import SwipeCardsView from './components/SwipeCardsView';
import LoginScreen from './components/LoginScreen';
import ManagerPanel from './components/ManagerPanel';
import ClaimMemberScreen from './components/ClaimMemberScreen';
import SideMenu from './components/SideMenu';
import SuggestionsView from './components/SuggestionsView';

type MemberDraft = Omit<CommunityMember, 'status' | 'createdAt' | 'updatedAt'>;

const HEB_ALPHA_ORDER = 'אבגדהוזחטיכלמנסעפצקרשת'.split('');

export default function App() {
  const [members, setMembers] = useState<CommunityMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [authLoading, setAuthLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole>('unauthorized');
  const [managerData, setManagerData] = useState<Manager | undefined>();
  const [query, setQuery] = useState('');
  const [activeLetter, setActiveLetter] = useState<string | null>(null);
  const [selectedMember, setSelectedMember] = useState<CommunityMember | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingMember, setEditingMember] = useState<CommunityMember | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [myMember, setMyMember] = useState<CommunityMember | null>(null);
  const [showAllMembers, setShowAllMembers] = useState(false);
  const [registeredFullName, setRegisteredFullName] = useState('');
  const [activeTab, setActiveTab] = useState<'members' | 'weekly' | 'manage' | 'suggestions'>('members');
  const [viewMode, setViewMode] = useState<'drawer' | 'cards' | 'swipe'>('drawer');
  const [linkAfterCreate, setLinkAfterCreate] = useState(false);

  // Resolve role whenever auth user changes
  useEffect(() => {
    if (!auth) { setAuthLoading(false); return; }
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      try {
        if (user) {
          const session = await resolveUserRole(user);
          setRole(session.role);
          setManagerData(session.managerData);
          if (session.memberData) setMyMember(session.memberData);
          if (session.role === 'manager') setActiveTab('weekly');
          if (session.role === 'approved_unlinked' && db) {
            const { getDocs: gd, collection: col, query: q, where: w } = await import('firebase/firestore');
            const snap = await gd(q(col(db, 'pendingRegistrations'), w('uid', '==', user.uid)));
            if (!snap.empty) setRegisteredFullName((snap.docs[0].data() as any).fullName ?? '');
          }
        } else {
          setRole('unauthorized');
          setManagerData(undefined);
          setMyMember(null);
        }
      } catch (e) {
        console.error('[Auth] resolveUserRole failed:', e);
        setRole('unauthorized');
      } finally {
        setAuthLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (db) {
      getDocs(collection(db, 'members'))
        .then(snap => {
          const data = snap.docs.map(d => d.data() as CommunityMember);
          setMembers(data.length > 0 ? data : MEMBERS_DATA);
        })
        .catch(() => setMembers(MEMBERS_DATA))
        .finally(() => setLoading(false));
    } else {
      setMembers(MEMBERS_DATA);
      setLoading(false);
    }
  }, []);

  async function handleSignedIn(user: User) {
    setCurrentUser(user);
    setAuthLoading(true);
    try {
      const session = await resolveUserRole(user);
      setRole(session.role);
      setManagerData(session.managerData);
      if (session.memberData) setMyMember(session.memberData);
      if (session.role === 'manager') setActiveTab('weekly');
    } catch (e) {
      console.error('[Auth] resolveUserRole failed:', e);
      setRole('unauthorized');
    } finally {
      setAuthLoading(false);
    }
  }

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

  const lettersWithMembers = HEB_ALPHA_ORDER.filter(letter =>
    filtered.some(m => m.name.lastName[0] === letter)
  );

  const displayedMembers = activeLetter
    ? filtered.filter(m => m.name.lastName[0] === activeLetter)
    : filtered;

  const grouped = HEB_ALPHA_ORDER
    .map(letter => ({
      letter,
      members: displayedMembers.filter(m => m.name.lastName[0] === letter),
    }))
    .filter(g => g.members.length > 0);

  async function handleSave(draft: MemberDraft) {
    const exists = members.find(m => m.id === draft.id);
    const record: CommunityMember = exists
      ? { ...exists, ...draft }
      : { ...draft, status: 'approved' as const };

    try {
      if (db) {
        await setDoc(doc(db, 'members', record.id), { ...record, updatedAt: serverTimestamp() }, { merge: true });
      }

      // If creating a new member from the approved_unlinked flow, link userId to the new record
      if (!exists && linkAfterCreate && currentUser) {
        await claimMemberRecord(currentUser.uid, currentUser.email ?? '', record.id);
        setMyMember({ ...record, userId: currentUser.uid, email: currentUser.email ?? record.email ?? '' });
        setLinkAfterCreate(false);
      }

      setMembers(prev => exists
        ? prev.map(m => m.id === record.id ? record : m)
        : [record, ...prev]
      );
      setShowForm(false);
      setEditingMember(null);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      console.error('[handleSave] Firestore write failed:', msg);
      alert(`שגיאה בשמירה: ${msg}`);
    }
  }

  function handleEdit(member: CommunityMember) {
    setSelectedMember(null);
    setEditingMember(member);
  }

  async function handleSignOut() {
    try {
      await signOut();
      setRole('unauthorized');
      setManagerData(undefined);
      setCurrentUser(null);
      setMyMember(null);
    } catch (e) { console.error(e); }
  }

  function handleClaimed(member: CommunityMember) {
    setMyMember(member);
    setRole('member');
    setMembers(prev => prev.map(m => m.id === member.id ? { ...m, userId: currentUser?.uid, email: currentUser?.email ?? m.email } : m));
  }

  if (loading || authLoading) return (
    <div className="min-h-screen bg-stone-100 flex items-center justify-center" dir="rtl">
      <div className="text-amber-600 font-extrabold text-lg font-['Heebo']">טוען נתונים...</div>
    </div>
  );

  if (!currentUser || role === 'unauthorized') {
    return <LoginScreen onSignedIn={handleSignedIn} />;
  }

  if (role === 'approved_unlinked') {
    return (
      <ClaimMemberScreen
        user={currentUser}
        fullName={registeredFullName}
        members={members}
        onClaimed={handleClaimed}
        onCreateNew={() => { setRole('member'); setLinkAfterCreate(true); setShowForm(true); }}
        onSignOut={handleSignOut}
      />
    );
  }

  if (role === 'pending') {
    return (
      <div className="min-h-screen bg-stone-100 flex flex-col items-center justify-center px-4" dir="rtl">
        <div className="bg-white rounded-3xl shadow-sm border border-stone-200 p-10 max-w-sm w-full text-center flex flex-col items-center gap-4">
          <div className="bg-amber-100 rounded-2xl p-4">
            <ShieldCheck size={36} className="text-amber-600" />
          </div>
          <p className="font-extrabold text-stone-800 text-lg font-['Heebo']">ממתין לאישור</p>
          <p className="text-stone-500 text-sm leading-relaxed">
            בקשת ההרשמה שלך קיימת במערכת.<br />המנהל יאשר אותה בקרוב.
          </p>
          <button onClick={handleSignOut} className="text-xs text-stone-400 hover:text-stone-600 font-bold">
            התנתק
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col" dir="rtl">
      {/* Header */}
      <header className="no-print bg-gradient-to-r from-amber-500 via-amber-600 to-yellow-500 text-white px-5 py-5 shadow-lg">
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

          {/* Hamburger */}
          <button
            onClick={() => setMenuOpen(true)}
            className="flex items-center justify-center bg-white/20 hover:bg-white/30 text-white rounded-xl p-2.5 transition-colors shrink-0"
          >
            <Menu size={22} />
          </button>
        </div>
      </header>

      {/* Side menu */}
      <SideMenu
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        activeTab={activeTab}
        onSelectTab={tab => setActiveTab(tab as 'members' | 'weekly' | 'manage' | 'suggestions')}
        role={role}
        currentUser={currentUser}
        onSignOut={handleSignOut}
      />

      {/* Tab bar / active tab strip */}
      <div className="no-print bg-white border-b border-stone-200 px-4 py-2 shadow-xs">
        <div className="max-w-2xl mx-auto">
          {role === 'manager' ? (
            <div className="flex gap-1" dir="rtl">
              {([
                { id: 'members',     label: 'חברים',  icon: <Users size={14} /> },
                { id: 'weekly',      label: 'שבועי',  icon: <BookOpen size={14} /> },
                { id: 'manage',      label: 'ניהול',  icon: <ShieldCheck size={14} /> },
                { id: 'suggestions', label: 'הצעות',  icon: <Lightbulb size={14} /> },
              ] as const).map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all font-['Heebo'] ${
                    activeTab === tab.id
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'text-stone-500 hover:bg-stone-100'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm font-extrabold text-stone-700 font-['Heebo']">
              {activeTab === 'members'     && <><Users size={15} className="text-amber-600" /> חברי קהילה</>}
              {activeTab === 'suggestions' && <><Lightbulb size={15} className="text-amber-600" /> הצעות לשיפור</>}
            </div>
          )}
        </div>
      </div>

      {activeTab === 'manage' && role === 'manager' ? (
        <div className="px-4 pt-4 pb-28 max-w-2xl w-full mx-auto">
          <ManagerPanel members={members} />
        </div>
      ) : activeTab === 'weekly' && role === 'manager' ? (
        <div className="px-4 pt-4 pb-28 max-w-2xl w-full mx-auto">
          <ManagerDashboard members={members} managerName={myMember?.name.firstName ?? managerData?.name ?? currentUser.displayName ?? undefined} onSelectMember={setSelectedMember} />
        </div>
      ) : activeTab === 'suggestions' ? (
        <div className="px-4 pt-5 pb-28 max-w-2xl w-full mx-auto">
          <SuggestionsView currentUser={currentUser} />
        </div>
      ) : (
      <div className="px-4 pt-5 pb-28 max-w-2xl w-full mx-auto flex flex-col gap-4">

        {/* My Card — member role only */}
        {role === 'member' && myMember && (
          <div className="bg-white rounded-2xl border border-amber-200 shadow-sm p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-amber-500 flex items-center justify-center shrink-0">
                <span className="text-white font-black text-lg">{myMember.name.firstName[0]}</span>
              </div>
              <div>
                <p className="font-extrabold text-stone-800 font-['Heebo']">{myMember.name.lastName} {myMember.name.firstName}</p>
                {myMember.tribe && <p className="text-xs text-amber-600 font-bold">{myMember.tribe}</p>}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSelectedMember(myMember)}
                className="text-xs text-stone-500 hover:text-stone-700 font-bold border border-stone-200 rounded-xl px-3 py-1.5"
              >
                הצג
              </button>
              <button
                onClick={() => handleEdit(myMember)}
                className="flex items-center gap-1 text-xs text-white bg-amber-600 hover:bg-amber-700 font-bold rounded-xl px-3 py-1.5 transition-all"
              >
                <Pencil size={12} /> עדכן
              </button>
            </div>
          </div>
        )}

        {/* Show all members toggle — member role */}
        {role === 'member' && (
          <button
            onClick={() => setShowAllMembers(v => !v)}
            className="flex items-center justify-between w-full bg-white border border-stone-200 rounded-2xl px-4 py-3 text-sm font-extrabold text-stone-700 hover:bg-stone-50 transition-all shadow-sm"
          >
            <span>הצג את כל חברי הקהילה</span>
            {showAllMembers ? <ChevronUp size={16} className="text-stone-400" /> : <ChevronDown size={16} className="text-stone-400" />}
          </button>
        )}

        {/* Full list — managers always see it, members see it when toggled */}
        {(role === 'manager' || showAllMembers) && <>

        {/* Search */}
        <div className="relative">
          <Search size={15} className="absolute top-1/2 -translate-y-1/2 right-3.5 text-stone-400 pointer-events-none" />
          <input
            type="text"
            placeholder="חיפוש לפי שם, טלפון, מייל..."
            value={query}
            onChange={e => { setQuery(e.target.value); setActiveLetter(null); }}
            className="w-full border border-stone-200 rounded-2xl pr-10 pl-4 py-3 text-sm bg-white shadow-sm focus:outline-hidden focus:ring-2 focus:ring-amber-500 placeholder:text-stone-400"
          />
        </div>

        {/* View mode toggle + count */}
        <div className="flex items-center justify-between">
          <span className="text-sm font-extrabold text-stone-600 font-['Heebo']">
            {displayedMembers.length} {displayedMembers.length === 1 ? 'חבר' : 'חברים'}
            {activeLetter && (
              <button onClick={() => setActiveLetter(null)} className="mr-2 text-xs text-amber-600 font-bold hover:underline">
                הצג הכל
              </button>
            )}
          </span>
          <div className="flex bg-white border border-stone-200 rounded-xl p-0.5 gap-0.5 shadow-sm">
            <button
              onClick={() => setViewMode('drawer')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === 'drawer'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-stone-500 hover:text-stone-700'
              }`}
            >
              <List size={13} /> מגירה
            </button>
            <button
              onClick={() => setViewMode('swipe')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === 'swipe'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-stone-500 hover:text-stone-700'
              }`}
            >
              <Layers size={13} /> גלריה
            </button>
            <button
              onClick={() => setViewMode('cards')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === 'cards'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-stone-500 hover:text-stone-700'
              }`}
            >
              <LayoutGrid size={13} /> כרטיסיות
            </button>
          </div>
        </div>

        {/* Hebrew alphabet tabs — card mode only */}
        {viewMode === 'cards' && !query && lettersWithMembers.length > 1 && (
          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setActiveLetter(null)}
              className={`px-2.5 py-1.5 rounded-xl text-sm font-black transition-all ${
                activeLetter === null
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'bg-white text-amber-800 border border-stone-200 hover:bg-amber-50'
              }`}
            >
              הכל
            </button>
            {lettersWithMembers.map(letter => (
              <button
                key={letter}
                onClick={() => setActiveLetter(letter === activeLetter ? null : letter)}
                className={`w-8 h-8 rounded-xl text-sm font-black transition-all ${
                  activeLetter === letter
                    ? 'bg-amber-600 text-white shadow-sm'
                    : 'bg-white text-amber-800 border border-stone-200 hover:bg-amber-50'
                }`}
              >
                {letter}
              </button>
            ))}
          </div>
        )}

        {/* Views */}
        {viewMode === 'cards' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {displayedMembers.map(member => (
              <FlipCard
                key={member.id}
                member={member}
                onViewDetails={() => setSelectedMember(member)}
              />
            ))}
            {displayedMembers.length === 0 && (
              <div className="col-span-full bg-white rounded-3xl border border-stone-200 p-10 flex flex-col items-center text-stone-400">
                <Users size={40} className="mb-3 opacity-30" />
                <p className="text-base font-extrabold text-stone-700 font-['Heebo']">לא נמצאו חברים</p>
              </div>
            )}
          </div>
        ) : viewMode === 'swipe' ? (
          <SwipeCardsView members={filtered} onSelectMember={setSelectedMember} />
        ) : (
          /* Drawer View — 3D cabinet */
          <DrawerView
            members={filtered}
            onSelectMember={setSelectedMember}
          />
        )}

        </> /* end full list */}

      </div>
      )}

      {/* FAB — managers on members tab only */}
      {activeTab === 'members' && role === 'manager' && (
        <button
          onClick={() => setShowForm(true)}
          className="no-print fixed bottom-6 left-5 flex items-center gap-2 bg-amber-600 hover:bg-amber-700 text-white px-5 py-3.5 rounded-full shadow-lg shadow-amber-200 font-extrabold text-sm transition-all active:scale-95"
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
          canEdit={role === 'manager' || myMember?.id === selectedMember.id}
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

