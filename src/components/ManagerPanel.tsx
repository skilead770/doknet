import { useState, useEffect, useMemo } from 'react';
import { collection, getDocs, query, where, deleteDoc, doc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebaseClient';
import { approveRegistration, rejectRegistration, addManager, linkRegistration } from '../lib/authService';
import { findBestMatches, scoreLabel } from '../lib/fuzzyMatch';
import type { PendingRegistration, CommunityMember, Manager } from '../types';
import { CheckCircle, XCircle, Clock, Users, ChevronDown, ShieldPlus, UserCheck, Mail, Trash2, Shield, Lightbulb, Trash, ClipboardList, AlertTriangle, Link2 } from 'lucide-react';
import type { Timestamp } from 'firebase/firestore';

interface Suggestion {
  id: string;
  text: string;
  displayName: string;
  uid: string;
  createdAt?: Timestamp;
}

interface JoinRequest {
  id: string;
  firstName: string;
  lastName: string;
  fatherName?: string | null;
  tribe?: string | null;
  phone?: string | null;
  email?: string | null;
  createdAt?: Timestamp;
}

interface Props {
  members: CommunityMember[];
}

export default function ManagerPanel({ members }: Props) {
  const [pending, setPending] = useState<PendingRegistration[]>([]);
  const [unlinked, setUnlinked] = useState<PendingRegistration[]>([]);
  const [managers, setManagers] = useState<Array<Manager & { docId: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMemberId, setSelectedMemberId] = useState<Record<string, string>>({});
  const [selectedUnlinkedId, setSelectedUnlinkedId] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [linkBusy, setLinkBusy] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [joinRequests, setJoinRequests] = useState<JoinRequest[]>([]);

  // Add manager form
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName]   = useState('');
  const [addBusy, setAddBusy]   = useState(false);
  const [addMsg, setAddMsg]     = useState('');

  useEffect(() => {
    if (!db) { setLoading(false); return; }
    Promise.all([
      getDocs(query(collection(db, 'pendingRegistrations'), where('status', '==', 'pending'))),
      getDocs(collection(db, 'managers')),
      getDocs(collection(db, 'suggestions')),
      getDocs(query(collection(db, 'joinRequests'), where('status', '==', 'pending'))),
      getDocs(query(collection(db, 'pendingRegistrations'), where('status', '==', 'approved'))),
    ]).then(([pendingSnap, managersSnap, suggestionsSnap, joinSnap, approvedSnap]) => {
      const regs = pendingSnap.docs.map(d => d.data() as PendingRegistration);
      setPending(regs);
      const unlinkedRegs = approvedSnap.docs
        .map(d => d.data() as PendingRegistration)
        .filter(r => !r.memberId);
      setUnlinked(unlinkedRegs);
      const managersData = managersSnap.docs.map(d => ({ ...(d.data() as Manager), docId: d.id }));
      setManagers(managersData);
      // Migrate old sanitized-email doc IDs to raw email doc IDs
      managersData.forEach(m => {
        if (m.docId !== m.email && db) {
          setDoc(doc(db, 'managers', m.email), { email: m.email, name: m.name, addedAt: m.addedAt }, { merge: true })
            .then(() => deleteDoc(doc(db!, 'managers', m.docId)))
            .catch(() => {});
        }
      });
      setSuggestions(suggestionsSnap.docs.map(d => ({ id: d.id, ...(d.data() as Omit<Suggestion, 'id'>) })));
      setJoinRequests(joinSnap.docs.map(d => ({ id: d.id, ...(d.data() as Omit<JoinRequest, 'id'>) })));
      // Pre-select best fuzzy match for each registration
      const preSelected: Record<string, string> = {};
      regs.forEach(reg => {
        const matches = findBestMatches(reg.fullName, members, 1);
        if (matches.length > 0 && matches[0].score >= 0.6) {
          preSelected[reg.id] = matches[0].member.id;
        }
      });
      setSelectedMemberId(preSelected);
    }).finally(() => setLoading(false));
  }, [members]);

  // Top-3 fuzzy matches per registration (memoized)
  const fuzzyMatches = useMemo(() =>
    Object.fromEntries(pending.map(reg => [reg.id, findBestMatches(reg.fullName, members, 3)])),
    [pending, members]
  );

  async function handleApprove(reg: PendingRegistration) {
    setBusy(reg.id);
    try {
      await approveRegistration(reg, selectedMemberId[reg.id] || undefined);
      setPending(prev => prev.filter(r => r.id !== reg.id));
    } finally {
      setBusy(null);
    }
  }

  async function handleReject(reg: PendingRegistration) {
    setBusy(reg.id);
    try {
      await rejectRegistration(reg.id);
      setPending(prev => prev.filter(r => r.id !== reg.id));
    } finally {
      setBusy(null);
    }
  }

  async function handleLink(reg: PendingRegistration) {
    const memberId = selectedUnlinkedId[reg.id];
    if (!memberId) return;
    setLinkBusy(reg.id);
    try {
      await linkRegistration(reg, memberId);
      setUnlinked(prev => prev.filter(r => r.id !== reg.id));
    } finally {
      setLinkBusy(null);
    }
  }

  async function handleAddManager() {
    if (!newEmail.trim() || !newName.trim()) { setAddMsg('נא למלא שם ומייל'); return; }
    setAddBusy(true); setAddMsg('');
    try {
      await addManager(newEmail.trim(), newName.trim());
      const id = newEmail.trim().toLowerCase();
      setManagers(prev => [...prev, { docId: id, email: id, name: newName.trim(), addedAt: new Date().toISOString() }]);
      setAddMsg(`✓ ${newName} נוסף כמנהל`);
      setNewEmail(''); setNewName('');
    } catch {
      setAddMsg('שגיאה בהוספת המנהל');
    } finally {
      setAddBusy(false);
    }
  }

  async function handleDismissJoinRequest(id: string) {
    if (!db) return;
    await deleteDoc(doc(db, 'joinRequests', id));
    setJoinRequests(prev => prev.filter(r => r.id !== id));
  }

  async function handleDeleteSuggestion(id: string) {
    if (!db) return;
    await deleteDoc(doc(db, 'suggestions', id));
    setSuggestions(prev => prev.filter(s => s.id !== id));
  }

  async function handleRemoveManager(docId: string) {
    if (!db) return;
    await deleteDoc(doc(db, 'managers', docId));
    setManagers(prev => prev.filter(m => m.docId !== docId));
  }

  if (loading) return <div className="text-center py-16 text-stone-400 font-bold">טוען...</div>;

  return (
    <div className="flex flex-col gap-6">

      {/* ── Add Manager ── */}
      <section className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <ShieldPlus size={16} className="text-stone-700" />
          <span className="font-extrabold text-stone-700 font-['Heebo']">הוספת מנהל</span>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold text-stone-500">שם מלא</label>
            <input
              value={newName}
              onChange={e => setNewName(e.target.value)}
              placeholder="ישראל ישראלי"
              className="border border-stone-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold text-stone-500 flex items-center gap-1"><Mail size={11} /> כתובת Gmail</label>
            <input
              value={newEmail}
              onChange={e => setNewEmail(e.target.value)}
              placeholder="manager@gmail.com"
              type="email"
              dir="ltr"
              className="border border-stone-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>
        </div>

        {addMsg && (
          <p className={`text-xs font-bold ${addMsg.startsWith('✓') ? 'text-green-700' : 'text-red-600'}`}>
            {addMsg}
          </p>
        )}

        <button
          onClick={handleAddManager}
          disabled={addBusy || !newEmail.trim() || !newName.trim()}
          className="flex items-center justify-center gap-2 bg-stone-800 hover:bg-stone-900 disabled:opacity-50 text-white font-extrabold py-2.5 rounded-xl text-sm transition-all"
        >
          <ShieldPlus size={14} />
          {addBusy ? 'שומר...' : 'הוסף מנהל'}
        </button>
      </section>

      {/* ── Managers List ── */}
      {managers.length > 0 && (
        <section className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Shield size={16} className="text-stone-700" />
            <span className="font-extrabold text-stone-700 font-['Heebo']">מנהלים ({managers.length})</span>
          </div>
          {managers.map(m => (
            <div key={m.docId} className="flex items-center justify-between gap-2 border border-stone-100 rounded-xl px-3 py-2.5">
              <div>
                <p className="font-bold text-stone-800 text-sm">{m.name}</p>
                <p className="text-xs text-stone-400 dir-ltr">{m.email}</p>
              </div>
              <button
                onClick={() => handleRemoveManager(m.docId)}
                className="text-red-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50 transition-colors"
                title="הסר מנהל"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </section>
      )}

      {/* ── Join Requests (questionnaire) ── */}
      {joinRequests.length > 0 && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <ClipboardList size={16} className="text-blue-500" />
            <span className="font-extrabold text-stone-700 font-['Heebo']">
              שאלוני הצטרפות ({joinRequests.length})
            </span>
          </div>
          {joinRequests
            .slice()
            .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0))
            .map(req => (
              <div key={req.id} className="bg-white rounded-2xl border border-blue-100 p-4 flex flex-col gap-2 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-extrabold text-stone-800">
                      {req.lastName} {req.firstName}
                      {req.fatherName && <span className="text-stone-500 font-normal text-sm"> בן {req.fatherName}</span>}
                    </p>
                    {req.tribe && (
                      <span className="text-xs font-bold text-amber-600">{req.tribe}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-xs bg-blue-50 text-blue-600 border border-blue-200 rounded-lg px-2 py-0.5 font-bold">שאלון</span>
                    <button
                      onClick={() => handleDismissJoinRequest(req.id)}
                      className="text-stone-300 hover:text-red-500 p-1 rounded-lg hover:bg-red-50 transition-colors"
                      title="סגור"
                    >
                      <Trash size={13} />
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3 text-xs text-stone-500">
                  {req.phone && <span dir="ltr">📞 {req.phone}</span>}
                  {req.email && <span dir="ltr">✉️ {req.email}</span>}
                  {req.createdAt && (
                    <span>
                      {req.createdAt.toDate().toLocaleDateString('he-IL', { day: 'numeric', month: 'short' })}
                    </span>
                  )}
                </div>
              </div>
            ))}
        </section>
      )}

      {/* ── Approved but Unlinked ── */}
      {unlinked.length > 0 && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Link2 size={16} className="text-orange-500" />
            <span className="font-extrabold text-stone-700 font-['Heebo']">
              אושרו ללא קישור ({unlinked.length})
            </span>
          </div>
          <p className="text-xs text-stone-400 font-semibold -mt-1">משתמשים שאושרו אך לא קושרו לכרטיס — ניתן לקשר עכשיו</p>

          {unlinked.map(reg => (
            <div key={reg.id} className="bg-white rounded-2xl border border-orange-100 p-4 flex flex-col gap-3 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-extrabold text-stone-800">{reg.fullName}</p>
                  <p className="text-xs text-stone-500" dir="ltr">{reg.email}</p>
                </div>
                <span className="text-xs text-orange-600 bg-orange-50 border border-orange-200 rounded-lg px-2 py-0.5 font-bold shrink-0">ללא קישור</span>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-stone-500 flex items-center gap-1">
                  <Users size={11} /> קשר לחבר קיים
                </label>
                <div className="relative">
                  <select
                    value={selectedUnlinkedId[reg.id] ?? ''}
                    onChange={e => setSelectedUnlinkedId(prev => ({ ...prev, [reg.id]: e.target.value }))}
                    className="w-full border border-stone-200 rounded-xl px-3 py-2 text-sm appearance-none bg-white focus:outline-none focus:ring-2 focus:ring-orange-400"
                  >
                    <option value="">— בחר חבר —</option>
                    {members
                      .sort((a, b) => a.name.lastName.localeCompare(b.name.lastName, 'he'))
                      .map(m => (
                        <option key={m.id} value={m.id}>
                          {m.name.lastName} {m.name.firstName}
                        </option>
                      ))}
                  </select>
                  <ChevronDown size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" />
                </div>
              </div>

              <button
                onClick={() => handleLink(reg)}
                disabled={!selectedUnlinkedId[reg.id] || linkBusy === reg.id}
                className="flex items-center justify-center gap-1.5 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-extrabold py-2.5 rounded-xl text-sm transition-all"
              >
                <Link2 size={14} />
                {linkBusy === reg.id ? '...' : 'קשר עכשיו'}
              </button>
            </div>
          ))}
        </section>
      )}

      {/* ── Pending Registrations ── */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Clock size={16} className="text-amber-600" />
          <span className="font-extrabold text-stone-700 font-['Heebo']">
            בקשות הרשמה ממתינות ({pending.length})
          </span>
        </div>

        {pending.length === 0 ? (
          <div className="bg-white rounded-3xl border border-stone-200 p-10 flex flex-col items-center text-stone-400 gap-2">
            <CheckCircle size={36} className="opacity-30" />
            <p className="font-bold">אין בקשות ממתינות</p>
          </div>
        ) : (
          pending.map(reg => {
            const matches = fuzzyMatches[reg.id] ?? [];
            const topMatch = matches[0];
            const badge = topMatch ? scoreLabel(topMatch.score) : null;

            return (
              <div key={reg.id} className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-col gap-3 shadow-sm">
                {/* Registration info */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-extrabold text-stone-800">{reg.fullName}</p>
                    <p className="text-xs text-stone-500 dir-ltr">{reg.email}</p>
                    <p className="text-xs text-stone-400 mt-0.5">Google: {reg.googleDisplayName}</p>
                  </div>
                  <span className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-2 py-0.5 font-bold shrink-0">ממתין</span>
                </div>

                {/* Fuzzy match suggestion */}
                {badge && topMatch.score >= 0.6 && (
                  <div className={`flex items-center gap-2 text-xs font-bold border rounded-xl px-3 py-2 ${badge.color}`}>
                    <UserCheck size={13} />
                    <span>התאמה אוטומטית: {topMatch.member.name.lastName} {topMatch.member.name.firstName}</span>
                    <span className="mr-auto opacity-75">{badge.label}</span>
                  </div>
                )}

                {/* Member link dropdown */}
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-stone-500 flex items-center gap-1">
                    <Users size={11} /> קישור לחבר קיים
                  </label>
                  <div className="relative">
                    <select
                      value={selectedMemberId[reg.id] ?? ''}
                      onChange={e => setSelectedMemberId(prev => ({ ...prev, [reg.id]: e.target.value }))}
                      className="w-full border border-stone-200 rounded-xl px-3 py-2 text-sm appearance-none bg-white focus:outline-none focus:ring-2 focus:ring-amber-400"
                    >
                      <option value="">— ללא קישור —</option>
                      {/* Show top fuzzy matches first */}
                      {matches.length > 0 && (
                        <optgroup label="התאמות מוצעות">
                          {matches.map(({ member, score }) => (
                            <option key={member.id} value={member.id}>
                              {member.name.lastName} {member.name.firstName} ({Math.round(score * 100)}%)
                            </option>
                          ))}
                        </optgroup>
                      )}
                      <optgroup label="כל החברים">
                        {members
                          .sort((a, b) => a.name.lastName.localeCompare(b.name.lastName, 'he'))
                          .map(m => (
                            <option key={m.id} value={m.id}>
                              {m.name.lastName} {m.name.firstName}
                            </option>
                          ))}
                      </optgroup>
                    </select>
                    <ChevronDown size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" />
                  </div>
                </div>

                {/* Warning when approving without a link */}
                {!selectedMemberId[reg.id] && (
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                    <AlertTriangle size={12} className="shrink-0" />
                    אישור ללא קישור — המשתמש יצטרך לזהות עצמו בכניסה הבאה
                  </div>
                )}

                {/* Approve / Reject */}
                <div className="flex gap-2">
                  <button
                    onClick={() => handleApprove(reg)}
                    disabled={busy === reg.id}
                    className={`flex-1 flex items-center justify-center gap-1.5 disabled:opacity-60 text-white font-extrabold py-2.5 rounded-xl text-sm transition-all ${selectedMemberId[reg.id] ? 'bg-green-600 hover:bg-green-700' : 'bg-amber-500 hover:bg-amber-600'}`}
                  >
                    <CheckCircle size={14} />
                    {busy === reg.id ? '...' : selectedMemberId[reg.id] ? 'אשר וקשר' : 'אשר ללא קישור'}
                  </button>
                  <button
                    onClick={() => handleReject(reg)}
                    disabled={busy === reg.id}
                    className="flex-1 flex items-center justify-center gap-1.5 bg-red-100 hover:bg-red-200 disabled:opacity-60 text-red-700 font-extrabold py-2.5 rounded-xl text-sm transition-all"
                  >
                    <XCircle size={14} />
                    דחה
                  </button>
                </div>
              </div>
            );
          })
        )}
      </section>

      {/* ── Suggestions ── */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Lightbulb size={16} className="text-amber-500" />
          <span className="font-extrabold text-stone-700 font-['Heebo']">
            הצעות לשיפור ({suggestions.length})
          </span>
        </div>

        {suggestions.length === 0 ? (
          <div className="bg-white rounded-3xl border border-stone-200 p-10 flex flex-col items-center text-stone-400 gap-2">
            <Lightbulb size={36} className="opacity-30" />
            <p className="font-bold">אין הצעות עדיין</p>
          </div>
        ) : (
          suggestions
            .slice()
            .sort((a, b) => {
              const ta = a.createdAt?.toMillis() ?? 0;
              const tb = b.createdAt?.toMillis() ?? 0;
              return tb - ta;
            })
            .map(s => (
              <div key={s.id} className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-col gap-2 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-col gap-0.5">
                    <p className="text-xs font-bold text-amber-600">{s.displayName}</p>
                    {s.createdAt && (
                      <p className="text-[10px] text-stone-400">
                        {s.createdAt.toDate().toLocaleDateString('he-IL', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => handleDeleteSuggestion(s.id)}
                    className="text-stone-300 hover:text-red-500 p-1 rounded-lg hover:bg-red-50 transition-colors shrink-0"
                    title="מחק"
                  >
                    <Trash size={13} />
                  </button>
                </div>
                <p className="text-sm text-stone-700 leading-relaxed whitespace-pre-wrap">{s.text}</p>
              </div>
            ))
        )}
      </section>
    </div>
  );
}
