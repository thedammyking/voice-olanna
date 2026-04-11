'use client';

import { useState } from 'react';
import type { HistoryMessage } from '@/lib/types';

interface HistoryPanelProps {
  sessionId: string | null;
  messages: HistoryMessage[];
}

export function HistoryPanel({ sessionId, messages }: HistoryPanelProps) {
  const [open, setOpen] = useState(false);

  if (!sessionId) return null;

  return (
    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius)] overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 cursor-pointer select-none border-b border-transparent transition-colors hover:border-[var(--border)]"
      >
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[var(--text-2)]">Session History</span>
          <span className="text-[0.7rem] text-[var(--text-3)] font-mono">
            {sessionId.slice(0, 12)}…
          </span>
        </div>
        <span className={`text-[var(--text-3)] text-xs transition-transform ${open ? 'rotate-180' : ''}`}>
          ▾
        </span>
      </button>

      {open && (
        <div className="flex flex-col gap-0.5 px-3 py-2 max-h-[280px] overflow-y-auto">
          {messages.length === 0 ? (
            <div className="text-xs text-[var(--text-3)] py-2 text-center">
              No stored messages for this session.
            </div>
          ) : (
            messages.map((m, i) => {
              const time = m.timestamp
                ? new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                : '';
              return (
                <div key={i} className="flex gap-2.5 px-2 py-1.5 rounded-[var(--radius-sm)] text-sm leading-relaxed transition-colors hover:bg-[var(--surface2)]">
                  <span className={`text-[0.68rem] font-bold tracking-wide whitespace-nowrap pt-px min-w-[40px] ${
                    m.speaker === 'user' ? 'text-[#818cf8]' : 'text-[#34d399]'
                  }`}>
                    {m.speaker === 'user' ? 'YOU' : 'AGENT'}
                  </span>
                  <span className="flex-1 text-[var(--text-2)]">{m.message}</span>
                  <span className="text-[0.68rem] text-[var(--text-3)] whitespace-nowrap pt-px">{time}</span>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
