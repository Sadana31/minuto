import { useEffect, useState } from 'react';
import { Check, ExternalLink, Palette, RotateCcw, Volume2 } from 'lucide-react';
import SpeakButton from '../components/Speak';
import { Loading, PageTitle } from '../components/Status';
import { useAuth } from '../context/Auth';
import { useSettings } from '../context/Settings';
import { useLoad } from '../hooks/useLoad';
import { api } from '../services/api';
import { THEMES } from '../services/settings';
import { speechSupported } from '../services/speech';

const Section = ({ title, icon: Icon, children }: { title: string; icon: typeof Palette; children: React.ReactNode }) => (
  <section className="card anim-up space-y-4"><h2 className="flex items-center gap-2 text-xl font-bold"><Icon size={20} className="text-brand" />{title}</h2>{children}</section>
);
const Toggle = ({ on, label, onChange }: { on: boolean; label: string; onChange: (v: boolean) => void }) => (
  <label className="flex cursor-pointer items-center justify-between gap-3 font-semibold">{label}
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className={`relative h-7 w-12 cursor-pointer rounded-full transition ${on ? 'bg-brand' : 'bg-ink/20'}`}><span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? 'left-[22px]' : 'left-0.5'}`} /></button>
  </label>
);
const Meter = ({ used, limit }: { used: number; limit: number }) => (
  <div className="h-3 overflow-hidden rounded-full bg-ink/10"><div className={`h-full rounded-full ${used >= limit ? 'bg-bad' : 'bg-brand'}`} style={{ width: `${Math.min(100, (100 * used) / Math.max(1, limit))}%` }} /></div>
);

export default function Settings() {
  const { settings: s, set, reset } = useSettings();
  const { name, signOut } = useAuth();
  const usage = useLoad(api.usage);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => {
    if (!speechSupported) return;
    const load = () => setVoices(speechSynthesis.getVoices());
    load(); speechSynthesis.addEventListener('voiceschanged', load);
    return () => speechSynthesis.removeEventListener('voiceschanged', load);
  }, []);

  return (
    <div className="space-y-6">
      <PageTitle title="Settings" sub="Make Minuto yours. Appearance and voice settings are saved on this device." />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <Section title="Theme" icon={Palette}>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {THEMES.map((t) => (
                <button key={t.id} onClick={() => set({ theme: t.id })} aria-pressed={s.theme === t.id}
                  className={`cursor-pointer rounded-2xl border-2 p-3 text-left transition hover:-translate-y-0.5 ${s.theme === t.id ? 'border-brand ring-4 ring-brand/20' : 'border-ink/10'}`}>
                  <div className="mb-2 flex overflow-hidden rounded-xl">{t.colors.map((c) => <span key={c} className="h-8 flex-1" style={{ background: c }} />)}</div>
                  <span className="flex items-center justify-between text-sm font-bold">{t.name}{s.theme === t.id && <Check size={16} className="text-brand" />}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-3 font-semibold">Accent colour
                <input type="color" aria-label="Accent colour" value={s.accent ?? THEMES.find((t) => t.id === s.theme)?.colors[0] ?? '#5b4be1'} onChange={(e) => set({ accent: e.target.value })} className="h-10 w-14 cursor-pointer rounded-lg border border-ink/15 bg-transparent" />
              </label>
              {s.accent && <button className="btn-soft !px-3 !py-1.5 text-sm" onClick={() => set({ accent: null })}>Use theme colour</button>}
            </div>
            <div>
              <p className="mb-2 font-semibold">Text size</p>
              <div className="flex gap-2">{([['sm', 'Small'], ['md', 'Medium'], ['lg', 'Large']] as const).map(([v, l]) => <button key={v} className={s.font === v ? 'btn' : 'btn-soft'} onClick={() => set({ font: v })}>{l}</button>)}</div>
            </div>
            <Toggle on={s.motion === 'reduced'} label="Reduce animations" onChange={(v) => set({ motion: v ? 'reduced' : 'full' })} />
            <Toggle on={s.sfx} label="Sound effects in quizzes and games" onChange={(v) => set({ sfx: v })} />
            <button className="btn-soft" onClick={reset}><RotateCcw size={16} />Reset appearance</button>
          </Section>

          <Section title="Read aloud" icon={Volume2}>
            {!speechSupported ? <p className="text-ink/60">Your browser does not support text to speech.</p> : <>
              <label className="block font-semibold">Voice
                <select className="field mt-1" value={s.voice} onChange={(e) => set({ voice: e.target.value })}>
                  <option value="">Browser default</option>
                  {voices.map((v) => <option key={v.name} value={v.name}>{v.name} ({v.lang})</option>)}
                </select>
              </label>
              <label className="block font-semibold">Speed: {s.rate.toFixed(1)}x
                <input type="range" min="0.6" max="1.6" step="0.1" value={s.rate} onChange={(e) => set({ rate: Number(e.target.value) })} className="mt-1 w-full accent-brand" />
              </label>
              <SpeakButton id="test-voice" text="Hi! This is how your lessons will sound." label="Test voice" />
            </>}
          </Section>
        </div>

        <div className="space-y-6">
          <Section title="Usage and limits" icon={Check}>
            {!usage.data ? <Loading error={usage.error} /> : <>
              <div><p className="mb-1 flex justify-between font-bold"><span>Syllabus uploads today</span><span>{usage.data.documents.left} left of {usage.data.documents.limit}</span></p><Meter used={usage.data.documents.used} limit={usage.data.documents.limit} /><p className="mt-1 text-xs text-ink/50">Resets at midnight UTC. Lessons are written once and reused, so studying costs nothing extra.</p></div>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-2xl bg-brand-soft p-3"><p className="text-2xl font-extrabold">{usage.data.ai.callsToday}</p><p className="text-xs text-ink/60">AI calls today</p></div>
                <div className="rounded-2xl bg-brand-soft p-3"><p className="text-2xl font-extrabold">{(usage.data.ai.inputTokensToday + usage.data.ai.outputTokensToday).toLocaleString()}</p><p className="text-xs text-ink/60">tokens today</p></div>
                <div className="rounded-2xl bg-brand-soft p-3"><p className="text-2xl font-extrabold">{usage.data.lessonsGenerated}/{usage.data.topics}</p><p className="text-xs text-ink/60">lessons written</p></div>
              </div>
            </>}
            <div className="rounded-2xl bg-ink/5 p-4 text-sm">
              <p className="mb-2 flex items-center gap-1 font-bold"><ExternalLink size={14} />Your AWS account limits (in the AWS console)</p>
              <ul className="list-disc space-y-1 pl-5 text-ink/75">
                <li><strong>Credits left:</strong> Billing and Cost Management, then Credits.</li>
                <li><strong>Bedrock model quota:</strong> Service Quotas, then Amazon Bedrock, then your model's requests and tokens per minute.</li>
                <li><strong>Bedrock use over time:</strong> CloudWatch, Metrics, Bedrock (InputTokenCount, OutputTokenCount).</li>
                <li><strong>Spend alert:</strong> Billing, Budgets.</li>
              </ul>
            </div>
          </Section>
          <Section title="Account" icon={Check}>
            <p>Signed in as <strong>{name || 'Learner'}</strong>.</p>
            <button className="btn-soft" onClick={signOut}>Sign out</button>
          </Section>
        </div>
      </div>
    </div>
  );
}
