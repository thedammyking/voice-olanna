'use client';

import { VoiceState } from '@/lib/types';

interface AgentCardProps {
  state: VoiceState;
  onToggleCall: () => void;
}

const STATE_CONFIG: Record<
  VoiceState,
  { dotColor: string; animation: string; label: string }
> = {
  [VoiceState.IDLE]: {
    dotColor: 'bg-[var(--text-3)]',
    animation: '',
    label: 'Press Call to start',
  },
  [VoiceState.CONNECTING]: {
    dotColor: 'bg-[var(--yellow)]',
    animation: 'animate-[blink_0.7s_infinite]',
    label: 'Connecting\u2026',
  },
  [VoiceState.LISTENING]: {
    dotColor: 'bg-[var(--green)]',
    animation: '',
    label: 'Listening \u2014 speak now',
  },
  [VoiceState.CAPTURING]: {
    dotColor: 'bg-[var(--red)]',
    animation: 'animate-[blink_0.5s_infinite]',
    label: 'Recording\u2026',
  },
  [VoiceState.PROCESSING]: {
    dotColor: 'bg-[var(--yellow)]',
    animation: 'animate-[blink_0.4s_infinite]',
    label: 'Processing\u2026',
  },
  [VoiceState.SPEAKING]: {
    dotColor: 'bg-[var(--accent)]',
    animation: 'animate-[blink_0.9s_infinite]',
    label: 'Agent responding\u2026',
  },
};

export function AgentCard({ state, onToggleCall }: AgentCardProps) {
  const { dotColor, animation, label } = STATE_CONFIG[state];
  const isIdle = state === VoiceState.IDLE;
  const isSpeaking = state === VoiceState.SPEAKING;
  const isCapturing = state === VoiceState.CAPTURING;

  return (
    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius)] px-6 pt-8 pb-7 flex flex-col items-center gap-[18px] relative overflow-hidden">
      {/* Radial gradient pseudo-element */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 60% 40% at 50% 0%, rgba(99,102,241,0.08), transparent)',
        }}
      />

      {/* Avatar */}
      <div className="relative w-24 h-24 flex items-center justify-center">
        {/* Rings — visible only when SPEAKING */}
        {[0, 0.8, 1.6].map((delay, i) => (
          <div
            key={i}
            className="absolute w-[84px] h-[84px] rounded-full"
            style={{
              border: '1.5px solid rgba(99,102,241,0.3)',
              animation: isSpeaking
                ? `expandRing 2.4s ease-out ${delay}s infinite`
                : 'none',
              display: isSpeaking ? 'block' : 'none',
            }}
          />
        ))}
        {/* Avatar circle */}
        <div
          className="w-[76px] h-[76px] rounded-full flex items-center justify-content-center text-[2rem] z-[1] relative"
          style={{
            background: 'linear-gradient(135deg, #4f52c8, #7c3aed)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow:
              '0 0 0 1px rgba(255,255,255,0.1), 0 8px 32px rgba(99,102,241,0.4)',
          }}
        >
          <span role="img" aria-label="robot">
            🤖
          </span>
        </div>
      </div>

      {/* Agent info */}
      <div className="text-center z-[1]">
        <div className="text-[1.05rem] font-bold text-[var(--text)] tracking-tight">
          Order Management Agent
        </div>
        <div className="text-[0.78rem] text-[var(--text-3)] mt-[3px] font-medium">
          Powered by Olanna Agent Platform
        </div>
      </div>

      {/* State badge */}
      <div className="flex items-center gap-2 px-4 py-[7px] rounded-[20px] text-[0.8rem] font-medium bg-[var(--surface2)] border border-[var(--border)] text-[var(--text-2)] z-[1]">
        <div
          className={`w-[7px] h-[7px] rounded-full shrink-0 ${dotColor} ${animation}`}
        />
        <span>{label}</span>
      </div>

      {/* Mic level bars — visible only when CAPTURING */}
      <div
        className="flex items-end gap-[3px] h-[22px] z-[1]"
        style={{ visibility: isCapturing ? 'visible' : 'hidden' }}
      >
        {[0, 1, 2, 3, 4, 5, 6].map((i) => {
          // Parabolic scale centered at index 3
          const s = 1 - Math.abs(i - 3) / 4;
          return (
            <div
              key={i}
              className="w-[3px] rounded-sm bg-[var(--red)]"
              style={{
                height: isCapturing ? undefined : '4px',
                animation: isCapturing
                  ? `micPulse ${0.3 + i * 0.08}s ease-in-out infinite alternate`
                  : 'none',
                // Use CSS custom property for individual bar scaling
                ['--bar-scale' as string]: s,
              }}
            />
          );
        })}
      </div>

      {/* Inline style for mic pulse keyframes */}
      <style>{`
        @keyframes micPulse {
          0%   { height: 4px; }
          100% { height: calc(4px + var(--bar-scale, 0.5) * 18px); }
        }
      `}</style>

      {/* Call button */}
      <button
        onClick={onToggleCall}
        className="px-[52px] py-[13px] border-none rounded-[30px] text-[0.95rem] font-bold cursor-pointer transition-transform duration-[120ms] active:scale-95 z-[1] text-white"
        style={{
          background: isIdle
            ? 'linear-gradient(135deg, #22c55e, #16a34a)'
            : 'linear-gradient(135deg, #ef4444, #dc2626)',
          boxShadow: isIdle
            ? '0 4px 16px rgba(34,197,94,0.35)'
            : '0 4px 16px rgba(239,68,68,0.35)',
        }}
      >
        {isIdle ? '\uD83D\uDCDE Start Call' : '\uD83D\uDCF5 End Call'}
      </button>
    </div>
  );
}
