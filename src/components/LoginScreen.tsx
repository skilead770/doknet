import { useState } from 'react';
import { Users, LogIn, UserPlus, Clock, AlertCircle, ShieldCheck, ClipboardList, Search } from 'lucide-react';
import type { User } from 'firebase/auth';
import { signInWithGoogle, submitRegistration } from '../lib/authService';
import JoinQuestionnaire from './JoinQuestionnaire';
import NameLookup from './NameLookup';

type Mode = 'home' | 'registering' | 'pending' | 'questionnaire' | 'lookup';

interface Props {
  onSignedIn: (user: User) => void;
}

export default function LoginScreen({ onSignedIn }: Props) {
  const [mode, setMode] = useState<Mode>('home');
  const [user, setUser] = useState<User | null>(null);
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleGoogleSignIn() {
    setError('');
    setLoading(true);
    try {
      const u = await signInWithGoogle();
      // Hand off to App — it will resolve the role
      onSignedIn(u);
    } catch (e: any) {
      setError('כניסה עם Google נכשלה. נסה שוב.');
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister() {
    if (!fullName.trim()) { setError('נא להזין שם מלא'); return; }
    if (!user) return;
    setError('');
    setLoading(true);
    try {
      await submitRegistration(user, fullName.trim());
      setMode('pending');
    } catch {
      setError('שגיאה בשמירת הבקשה. נסה שוב.');
    } finally {
      setLoading(false);
    }
  }

  async function handleRegisterFlow() {
    setError('');
    setLoading(true);
    try {
      const u = await signInWithGoogle();
      setUser(u);
      setMode('registering');
    } catch {
      setError('כניסה עם Google נכשלה. נסה שוב.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col items-center justify-center px-4" dir="rtl">
      <div className="w-full max-w-sm">

        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="bg-amber-500 rounded-2xl p-4 shadow-lg shadow-amber-200 mb-4">
            <Users size={36} className="text-white" />
          </div>
          <h1 className="text-3xl font-black text-stone-800 font-['Heebo']">דוקנט</h1>
          <p className="text-stone-500 text-sm mt-1">ניהול חברי קהילה</p>
        </div>

        {mode === 'home' && (
          <div className="bg-white rounded-3xl shadow-sm border border-stone-200 p-6 flex flex-col gap-3">

            {/* Member login */}
            <button
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="flex items-center justify-center gap-2 w-full bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white font-extrabold py-3.5 rounded-2xl transition-all active:scale-95 text-sm"
            >
              <LogIn size={16} />
              {loading ? 'מתחבר...' : 'כניסה לחבר קהילה'}
            </button>

            {/* Manager login */}
            <button
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="flex items-center justify-center gap-2 w-full bg-stone-800 hover:bg-stone-900 disabled:opacity-60 text-white font-extrabold py-3.5 rounded-2xl transition-all active:scale-95 text-sm"
            >
              <ShieldCheck size={16} />
              {loading ? 'מתחבר...' : 'כניסה למנהלים'}
            </button>

            <div className="flex items-center gap-2 text-stone-300 text-xs">
              <div className="flex-1 h-px bg-stone-200" />
              חדש?
              <div className="flex-1 h-px bg-stone-200" />
            </div>

            {/* New registration */}
            <button
              onClick={handleRegisterFlow}
              disabled={loading}
              className="flex items-center justify-center gap-2 w-full border border-amber-300 hover:bg-amber-50 disabled:opacity-60 text-amber-700 font-extrabold py-3.5 rounded-2xl transition-all text-sm"
            >
              <UserPlus size={16} />
              הרשמה למערכת
            </button>

            <div className="flex items-center gap-2 text-stone-300 text-xs">
              <div className="flex-1 h-px bg-stone-200" />
              או
              <div className="flex-1 h-px bg-stone-200" />
            </div>

            {/* Questionnaire — no auth */}
            <button
              onClick={() => setMode('questionnaire')}
              className="flex items-center justify-center gap-2 w-full border border-stone-200 hover:bg-stone-50 text-stone-600 font-extrabold py-3.5 rounded-2xl transition-all text-sm"
            >
              <ClipboardList size={16} />
              מלא שאלון הצטרפות ללא הרשמה
            </button>

            {/* Name lookup — no auth */}
            <button
              onClick={() => setMode('lookup')}
              className="flex items-center justify-center gap-2 w-full border border-stone-200 hover:bg-stone-50 text-stone-500 font-bold py-3 rounded-2xl transition-all text-sm"
            >
              <Search size={15} />
              בדוק אם שמי קיים ברשימה
            </button>

            {error && (
              <p className="flex items-center gap-1.5 text-red-600 text-xs font-bold">
                <AlertCircle size={13} /> {error}
              </p>
            )}
          </div>
        )}

        {mode === 'registering' && (
          <div className="bg-white rounded-3xl shadow-sm border border-stone-200 p-6 flex flex-col gap-4">
            <div className="text-center">
              <p className="text-stone-500 text-xs mb-1">מחובר כ: {user?.email}</p>
              <p className="font-extrabold text-stone-700 font-['Heebo']">הרשמה לקהילה</p>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-stone-600">שם מלא (עברית)</label>
              <input
                type="text"
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                placeholder="לדוגמה: ישראל ישראלי"
                className="border border-stone-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            {error && (
              <p className="flex items-center gap-1.5 text-red-600 text-xs font-bold">
                <AlertCircle size={13} /> {error}
              </p>
            )}

            <button
              onClick={handleRegister}
              disabled={loading || !fullName.trim()}
              className="flex items-center justify-center gap-2 w-full bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white font-extrabold py-3.5 rounded-2xl transition-all text-sm"
            >
              {loading ? 'שומר...' : 'שלח בקשת הרשמה'}
            </button>

            <button onClick={() => setMode('home')} className="text-xs text-stone-400 hover:text-stone-600 text-center">
              חזרה
            </button>
          </div>
        )}

        {mode === 'questionnaire' && (
          <JoinQuestionnaire onBack={() => setMode('home')} />
        )}

        {mode === 'lookup' && (
          <NameLookup onBack={() => setMode('home')} />
        )}

        {mode === 'pending' && (
          <div className="bg-white rounded-3xl shadow-sm border border-stone-200 p-8 flex flex-col items-center gap-4 text-center">
            <div className="bg-amber-100 rounded-2xl p-4">
              <Clock size={32} className="text-amber-600" />
            </div>
            <p className="font-extrabold text-stone-800 text-lg font-['Heebo']">הבקשה נשלחה!</p>
            <p className="text-stone-500 text-sm leading-relaxed">
              בקשת ההרשמה שלך ממתינה לאישור המנהל.<br />תקבל גישה לאחר האישור.
            </p>
            <button
              onClick={handleGoogleSignIn}
              className="text-xs text-amber-600 font-bold hover:underline"
            >
              כבר אושרת? כנס שוב
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
