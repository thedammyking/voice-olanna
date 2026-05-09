'use client';

interface WsUrlInputProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export function WsUrlInput({ value, onChange, disabled }: WsUrlInputProps) {
  return (
    <div className="flex gap-2">
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        placeholder="wss://apis.olanna.ai/ws/agent-demo-voice"
        spellCheck={false}
        autoComplete="off"
        className="flex-1 bg-[var(--surface2)] border border-[var(--border)] rounded-[var(--radius-sm)] px-3 py-2 text-[var(--text-2)] text-[0.78rem] font-mono outline-none transition-colors focus:border-[var(--accent)] focus:text-[var(--text)] disabled:opacity-60 disabled:cursor-not-allowed"
      />
    </div>
  );
}
