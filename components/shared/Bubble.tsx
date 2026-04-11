import type { BubbleType } from '@/lib/types';

const variantClasses: Record<BubbleType, string> = {
  user: 'self-end bg-gradient-to-br from-[#3730a3] to-[#4f46e5] text-[#e0e7ff] rounded-br-[4px]',
  agent: 'self-start bg-[var(--surface2)] text-[var(--text)] border border-[var(--border)] rounded-bl-[4px]',
  system: 'self-center bg-transparent text-[var(--text-3)] text-xs font-medium py-1 px-2.5',
  error: 'self-center bg-[var(--red-bg)] text-[var(--red-fg)] text-sm border border-[rgba(239,68,68,0.2)] rounded-[var(--radius-sm)] max-w-full',
  transcription: 'self-end bg-[var(--surface3)] text-[var(--text-2)] border border-[var(--border)] rounded-br-[4px] italic text-[0.82rem]',
};

export function Bubble({ type, text }: { type: BubbleType; text: string }) {
  return (
    <div
      className={`max-w-[80%] px-3.5 py-2.5 rounded-xl text-sm leading-relaxed break-words animate-[fadeUp_0.2s_ease] ${variantClasses[type]}`}
    >
      {type === 'transcription' && <span className="not-italic">🎤 </span>}
      {text}
    </div>
  );
}
