export function TypingIndicator() {
  return (
    <div className="self-start flex gap-1.5 items-center px-4 py-3 bg-[var(--surface2)] border border-[var(--border)] rounded-xl rounded-bl-[4px]">
      <span className="w-1.5 h-1.5 rounded-full bg-[var(--text-3)] animate-[typingDot_1.3s_infinite]" />
      <span className="w-1.5 h-1.5 rounded-full bg-[var(--text-3)] animate-[typingDot_1.3s_infinite_0.18s]" />
      <span className="w-1.5 h-1.5 rounded-full bg-[var(--text-3)] animate-[typingDot_1.3s_infinite_0.36s]" />
    </div>
  );
}
