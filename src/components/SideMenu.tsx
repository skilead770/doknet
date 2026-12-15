import { Users, BookOpen, ShieldCheck, LogOut, X, Lightbulb } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { UserRole } from '../types';

type Tab = 'members' | 'weekly' | 'manage' | 'suggestions';

interface MenuItem {
  id: Tab;
  label: string;
  icon: React.ReactNode;
  managerOnly?: boolean;
}

const MENU_ITEMS: MenuItem[] = [
  { id: 'members',     label: 'חברי קהילה',       icon: <Users size={20} /> },
  { id: 'weekly',      label: 'דוח שבועי',         icon: <BookOpen size={20} />, managerOnly: true },
  { id: 'manage',      label: 'ניהול',              icon: <ShieldCheck size={20} />, managerOnly: true },
  { id: 'suggestions', label: 'הצעות לשיפור',      icon: <Lightbulb size={20} /> },
];

interface Props {
  open: boolean;
  onClose: () => void;
  activeTab: Tab;
  onSelectTab: (tab: Tab) => void;
  role: UserRole;
  currentUser: User;
  onSignOut: () => void;
}

export default function SideMenu({ open, onClose, activeTab, onSelectTab, role, currentUser, onSignOut }: Props) {
  function select(tab: Tab) {
    onSelectTab(tab);
    onClose();
  }

  return (
    <>
      {/* Backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
          onClick={onClose}
        />
      )}

      {/* Drawer — slides in from the right (RTL) */}
      <div
        dir="rtl"
        className={`fixed top-0 right-0 z-50 h-full w-72 bg-white shadow-2xl flex flex-col transition-transform duration-300 ease-out ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="bg-gradient-to-l from-amber-500 via-amber-600 to-yellow-500 px-5 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {currentUser.photoURL ? (
              <img src={currentUser.photoURL} alt="" className="w-10 h-10 rounded-full border-2 border-white/50 shrink-0" />
            ) : (
              <div className="w-10 h-10 rounded-full bg-white/25 border-2 border-white/50 flex items-center justify-center shrink-0">
                <span className="text-white font-black text-lg">
                  {(currentUser.displayName ?? currentUser.email ?? '?')[0]}
                </span>
              </div>
            )}
            <div>
              <p className="text-white font-extrabold text-sm leading-tight font-['Heebo'] truncate max-w-36">
                {currentUser.displayName ?? currentUser.email}
              </p>
              {role === 'manager' && (
                <span className="text-amber-100 text-xs font-bold">מנהל</span>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/20 transition-colors text-white"
          >
            <X size={18} />
          </button>
        </div>

        {/* App title */}
        <div className="px-5 py-4 border-b border-stone-100">
          <p className="text-2xl font-black text-stone-800 font-['Heebo']">דוקנט</p>
          <p className="text-xs text-stone-400 mt-0.5">ניהול חברי קהילה</p>
        </div>

        {/* Nav items */}
        <nav className="flex-1 px-3 py-4 flex flex-col gap-1">
          {MENU_ITEMS.filter(item => !item.managerOnly || role === 'manager').map(item => (
            <button
              key={item.id}
              onClick={() => select(item.id)}
              className={`flex items-center gap-3 w-full px-4 py-3 rounded-2xl text-sm font-extrabold transition-all font-['Heebo'] ${
                activeTab === item.id
                  ? 'bg-amber-600 text-white shadow-sm shadow-amber-200'
                  : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              <span className={activeTab === item.id ? 'text-white' : 'text-amber-500'}>
                {item.icon}
              </span>
              {item.label}
            </button>
          ))}
        </nav>

        {/* Sign out */}
        <div className="px-3 py-4 border-t border-stone-100">
          <button
            onClick={() => { onSignOut(); onClose(); }}
            className="flex items-center gap-3 w-full px-4 py-3 rounded-2xl text-sm font-extrabold text-stone-500 hover:bg-red-50 hover:text-red-600 transition-all"
          >
            <LogOut size={20} className="text-stone-400" />
            התנתק
          </button>
        </div>
      </div>
    </>
  );
}
