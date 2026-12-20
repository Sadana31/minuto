import { Square, Volume2 } from 'lucide-react';
import { speechSupported, toggleSpeak, useSpeaking } from '../services/speech';

/** Reads the text aloud with the browser's voice. Press again to stop. */
export default function SpeakButton({ text, id, label, compact }: { text: string; id: string; label?: string; compact?: boolean }) {
  const active = useSpeaking() === id;
  if (!speechSupported) return null;
  return (
    <button type="button" onClick={() => toggleSpeak(text, id)} aria-pressed={active} aria-label={active ? 'Stop reading' : (label ?? 'Read aloud')}
      className={`${active ? 'btn' : 'btn-soft'} ${compact ? '!rounded-full !p-2' : '!px-3 !py-1.5 text-sm'}`}>
      {active ? <Square size={compact ? 14 : 15} /> : <Volume2 size={compact ? 15 : 16} />}{!compact && (active ? 'Stop' : (label ?? 'Listen'))}
    </button>
  );
}
