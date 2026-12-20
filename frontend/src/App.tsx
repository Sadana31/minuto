import { useEffect, useState } from 'react';
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { BookOpen, Brain, Flame, Gamepad2, Home, LogOut, Menu, Settings as Cog, Trophy, X } from 'lucide-react';
import { Tick } from './components/Mascot';
import { useAuth } from './context/Auth';
import { useLoad } from './hooks/useLoad';
import { api } from './services/api';
import { levelInfo } from './services/level';
import { stop } from './services/speech';
import Login from './pages/Login';
import Today from './pages/Today';
import Subjects from './pages/Subjects';
import Subject from './pages/Subject';
import Session from './pages/Session';
import Recall from './pages/Recall';
import Arcade from './pages/Arcade';
import Rewards from './pages/Rewards';
import Settings from './pages/Settings';

const tabs = [
  { to: '/', label: 'Today', icon: Home }, { to: '/subjects', label: 'Subjects', icon: BookOpen },
  { to: '/recall', label: 'Recall', icon: Brain }, { to: '/arcade', label: 'Arcade', icon: Gamepad2 },
  { to: '/rewards', label: 'Rewards', icon: Trophy }, { to: '/settings', label: 'Settings', icon: Cog },
];

function Sidebar({ onNavigate }: { onNavigate: () => void }) {
  const { name, signOut } = useAuth();
  const { pathname } = useLocation();
  const { data } = useLoad(api.rewards, [pathname]); // refreshed on every page change so XP stays current
  const lv = levelInfo(data?.xp ?? 0);
  return (
    <div className="flex h-full flex-col gap-5 p-4">
      <div className="flex items-center gap-2 px-2 pt-1"><Tick mood="idle" size={40} /><span className="font-display text-2xl font-bold text-brand">Minuto</span></div>
      <div className="rounded-3xl bg-brand-soft p-4">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-full bg-brand font-display text-lg font-bold text-white">{(name || '?')[0].toUpperCase()}</div>
          <div className="min-w-0"><p className="truncate font-bold">{name || 'Learner'}</p><p className="text-xs font-bold text-brand">Lv {lv.level} · {lv.title}</p></div>
        </div>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-surface/80"><div className="h-full rounded-full bg-brand transition-all duration-700" style={{ width: `${Math.round(lv.progress * 100)}%` }} /></div>
        <div className="mt-2 flex justify-between text-xs font-bold text-ink/60">
          <span>{data?.xp ?? 0} XP</span><span className="flex items-center gap-1"><Flame size={14} className="anim-flame text-sun" />{data?.currentStreak ?? 0} day streak</span>
        </div>
      </div>
      <nav className="flex flex-1 flex-col gap-1" aria-label="Main">
        {tabs.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} onClick={onNavigate}
            className={({ isActive }) => `flex items-center gap-3 rounded-2xl px-4 py-3 font-bold transition ${isActive ? 'bg-brand text-white shadow-md' : 'text-ink/70 hover:bg-brand-soft hover:text-brand'}`}>
            <Icon size={20} />{label}
          </NavLink>
        ))}
      </nav>
      <button onClick={signOut} className="flex cursor-pointer items-center gap-3 rounded-2xl px-4 py-3 font-bold text-ink/50 transition hover:bg-bad/10 hover:text-bad"><LogOut size={20} />Sign out</button>
    </div>
  );
}

export default function App() {
  const { signedIn } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); stop(); window.scrollTo({ top: 0 }); }, [pathname]); // stop reading aloud when the page changes
  if (!signedIn) return <Login />;
  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-ink/10 bg-surface/80 backdrop-blur lg:block"><Sidebar onNavigate={() => {}} /></aside>
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-ink/10 bg-surface/90 px-4 py-3 backdrop-blur lg:hidden">
        <span className="flex items-center gap-2 font-display text-xl font-bold text-brand"><Tick mood="idle" size={32} />Minuto</span>
        <button aria-label="Open menu" className="btn-soft !p-2" onClick={() => setOpen(true)}><Menu size={22} /></button>
      </header>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} />
          <aside className="drawer absolute inset-y-0 left-0 w-72 max-w-[85%] bg-surface shadow-2xl">
            <button aria-label="Close menu" className="absolute right-3 top-3 cursor-pointer rounded-full p-2 text-ink/50 hover:bg-ink/10" onClick={() => setOpen(false)}><X size={20} /></button>
            <Sidebar onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}
      <main className="lg:pl-72">
        <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
          <Routes>
            <Route path="/" element={<Today />} />
            <Route path="/subjects" element={<Subjects />} />
            <Route path="/subjects/:id" element={<Subject />} />
            <Route path="/session/:subjectId/:topicId" element={<Session />} />
            <Route path="/recall" element={<Recall />} />
            <Route path="/arcade" element={<Arcade />} />
            <Route path="/rewards" element={<Rewards />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}
