import { useState, type FormEvent } from 'react';
import { ArrowLeft, Brain, Gamepad2, Headphones, Layers, Sparkles } from 'lucide-react';
import { Tick } from '../components/Mascot';
import { ErrorNote } from '../components/Status';
import { useAuth } from '../context/Auth';
import { confirm, DEMO, DEMO_CODE, forgotPassword, resendCode, resetPassword, signIn, signUp } from '../services/auth';

type Mode = 'in' | 'up' | 'confirm' | 'forgot' | 'reset';
const titles: Record<Mode, string> = { in: 'Welcome back', up: 'Create your account', confirm: 'Check your email', forgot: 'Forgot your password?', reset: 'Choose a new password' };
const features = [
  { icon: Brain, text: 'Smart recall that remembers when you forget' }, { icon: Layers, text: 'Flashcards and quizzes for every lesson' },
  { icon: Headphones, text: 'Listen to lessons with text to speech' }, { icon: Gamepad2, text: 'Games, streaks, levels and daily spins' },
];

export default function Login() {
  const { refresh } = useAuth();
  const [mode, setMode] = useState<Mode>('in');
  const [f, setF] = useState({ name: '', email: '', password: '', code: '' });
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);
  const go = (m: Mode) => { setMode(m); setError(''); setInfo(''); };
  const field = (k: keyof typeof f, label: string, type = 'text', auto?: string) => (
    <input className="field" required type={type} placeholder={label} aria-label={label} autoComplete={auto} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
  );

  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError(''); setInfo('');
    try {
      if (mode === 'up') { await signUp(f.email, f.password, f.name); go('confirm'); setInfo(`We sent a code to ${f.email}.`); }
      else if (mode === 'forgot') { await forgotPassword(f.email); go('reset'); setInfo(`If ${f.email} has an account, a code is on its way.`); }
      else if (mode === 'reset') { await resetPassword(f.email, f.code, f.password); setF({ ...f, code: '', password: '' }); go('in'); setInfo('Password changed. Sign in with the new one.'); }
      else {
        if (mode === 'confirm') await confirm(f.email, f.code);
        await signIn(f.email, f.password); refresh();
      }
    } catch (err: any) { setError(err.message); }
    setBusy(false);
  }
  const resend = async () => { try { await resendCode(f.email); setInfo('A new code is on its way.'); } catch (e: any) { setError(e.message); } };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-gradient-to-br from-brand to-accent p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="anim-drift absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/15" /><div className="anim-drift absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-sun/25" style={{ animationDelay: '-4s' }} />
        <span className="relative font-display text-3xl font-bold">Minuto</span>
        <div className="relative space-y-6">
          <div className="anim-float w-fit rounded-[2rem] bg-white/20 p-4 backdrop-blur"><Tick mood="happy" size={120} /></div>
          <h1 className="anim-up text-5xl font-bold leading-tight">Learn a little.<br />Remember a lot.</h1>
          <p className="anim-up max-w-md text-lg text-white/85" style={{ animationDelay: '.1s' }}>Upload a syllabus. Minuto finds the topics that matter, teaches them in short lessons, and brings them back right before you forget.</p>
          <ul className="space-y-3">
            {features.map(({ icon: Icon, text }, i) => (
              <li key={text} className="anim-up flex items-center gap-3 font-semibold" style={{ animationDelay: `${0.2 + i * 0.1}s` }}><span className="grid h-9 w-9 place-items-center rounded-xl bg-white/20"><Icon size={18} /></span>{text}</li>
            ))}
          </ul>
        </div>
        <p className="relative flex items-center gap-2 text-sm text-white/80"><Sparkles size={16} />Free to try. Takes a minute.</p>
      </section>

      <section className="grid place-items-center p-6">
        <form onSubmit={submit} className="anim-up w-full max-w-sm space-y-4">
          <div className="flex items-center gap-2 lg:hidden"><Tick mood="happy" size={48} /><span className="font-display text-3xl font-bold text-brand">Minuto</span></div>
          <div><h2 className="text-3xl font-bold">{titles[mode]}</h2>
            <p className="text-ink/60">{mode === 'in' ? 'Two minutes a day. That\'s the deal.' : mode === 'forgot' ? 'Enter your email and we will send you a code.' : mode === 'reset' ? 'Enter the code from your email and a new password.' : mode === 'confirm' ? 'Enter the 6-digit code we emailed you.' : 'It takes less than a minute.'}</p></div>
          {DEMO && <p className="rounded-2xl bg-sun/20 p-3 text-sm font-semibold">Demo mode: any email and password works. Codes are <code>{DEMO_CODE}</code>.</p>}
          {info && <p role="status" className="rounded-2xl bg-ok/10 p-3 text-sm font-semibold text-ok">{info}</p>}
          {mode === 'up' && field('name', 'Your name', 'text', 'name')}
          {mode !== 'confirm' && mode !== 'reset' && field('email', 'Email', 'email', 'email')}
          {(mode === 'in' || mode === 'up') && field('password', 'Password (8+ chars, with a number)', 'password', mode === 'in' ? 'current-password' : 'new-password')}
          {mode === 'confirm' && <>{field('email', 'Email', 'email', 'email')}{field('code', 'Code from your email', 'text', 'one-time-code')}</>}
          {mode === 'reset' && <>{field('email', 'Email', 'email', 'email')}{field('code', 'Code from your email', 'text', 'one-time-code')}{field('password', 'New password (8+ chars, with a number)', 'password', 'new-password')}</>}
          <ErrorNote text={error} />
          <button className="btn w-full !py-3 text-lg" disabled={busy}>{busy ? 'One moment…' : { in: 'Sign in', up: 'Create account', confirm: 'Confirm and sign in', forgot: 'Send me a code', reset: 'Change password' }[mode]}</button>
          {mode === 'in' && <button type="button" className="w-full cursor-pointer text-sm font-bold text-brand hover:underline" onClick={() => go('forgot')}>Forgot your password?</button>}
          {mode === 'confirm' && <button type="button" className="w-full cursor-pointer text-sm font-bold text-brand hover:underline" onClick={resend}>Send the code again</button>}
          {mode === 'in'
            ? <button type="button" className="w-full cursor-pointer text-sm font-bold text-ink/70 hover:text-brand" onClick={() => go('up')}>New here? Create an account</button>
            : <button type="button" className="flex w-full cursor-pointer items-center justify-center gap-1 text-sm font-bold text-ink/70 hover:text-brand" onClick={() => go('in')}><ArrowLeft size={14} />Back to sign in</button>}
        </form>
      </section>
    </div>
  );
}
