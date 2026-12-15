import { useState } from 'react';
import { Lightbulb, Send, CheckCircle } from 'lucide-react';
import type { User } from 'firebase/auth';
import { db } from '../lib/firebaseClient';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

interface Props {
  currentUser: User;
}

export default function SuggestionsView({ currentUser }: Props) {
  const [text, setText] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleSubmit() {
    const trimmed = text.trim();
    if (!trimmed) return;
    setSaving(true);
    try {
      if (db) {
        await addDoc(collection(db, 'suggestions'), {
          text: trimmed,
          uid: currentUser.uid,
          displayName: currentUser.displayName ?? currentUser.email ?? '',
          createdAt: serverTimestamp(),
        });
      }
      setSubmitted(true);
      setText('');
    } catch (e) {
      console.error('[Suggestions] save failed:', e);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <div className="bg-amber-100 rounded-2xl p-3">
          <Lightbulb size={22} className="text-amber-600" />
        </div>
        <div>
          <h2 className="font-extrabold text-stone-800 text-lg font-['Heebo']">הצעות לשיפור</h2>
          <p className="text-stone-400 text-xs">כל הצעה מועברת למנהלים</p>
        </div>
      </div>

      {submitted ? (
        <div className="bg-white rounded-3xl border border-stone-200 shadow-sm p-8 flex flex-col items-center gap-4 text-center">
          <CheckCircle size={40} className="text-green-500" />
          <p className="font-extrabold text-stone-800 font-['Heebo']">תודה! ההצעה נשלחה.</p>
          <button
            onClick={() => setSubmitted(false)}
            className="text-sm text-amber-600 font-bold hover:underline"
          >
            שלח הצעה נוספת
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-stone-200 shadow-sm p-5 flex flex-col gap-4">
          <textarea
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder="כתוב את ההצעה שלך כאן..."
            rows={6}
            className="w-full border border-stone-200 rounded-2xl px-4 py-3 text-sm bg-stone-50 focus:outline-none focus:ring-2 focus:ring-amber-500 placeholder:text-stone-400 resize-none font-['Heebo'] leading-relaxed"
          />
          <button
            onClick={handleSubmit}
            disabled={!text.trim() || saving}
            className="flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-700 disabled:bg-amber-300 text-white font-extrabold text-sm rounded-2xl py-3 transition-all"
          >
            <Send size={15} />
            {saving ? 'שולח...' : 'שלח הצעה'}
          </button>
        </div>
      )}
    </div>
  );
}
