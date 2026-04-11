'use client';

export function ChatHeader({ sessionId, onNewChat }: { sessionId: string | null; onNewChat: () => void }) {
  return (
    <div className="flex items-center justify-between px-0.5">
      <div className="text-[0.72rem] text-[var(--text-3)] font-medium">
        Session: {sessionId ? `${sessionId.slice(0, 12)}...` : '\u2014'}
      </div>
      <button
        onClick={onNewChat}
        className="px-3 py-1.5 border border-[var(--border2)] rounded-[var(--radius-sm)] bg-transparent text-[var(--text-3)] text-xs font-semibold font-sans cursor-pointer transition-all hover:border-[var(--accent)] hover:text-[var(--accent)]"
      >
        + New conversation
      </button>
    </div>
  );
}
