'use client';

import { useRef, useState } from 'react';

export function ChatInput({ onSend, disabled }: { onSend: (text: string) => void; disabled: boolean }) {
  const [value, setValue] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSend = () => {
    const text = value.trim();
    if (!text || disabled) return;
    onSend(text);
    setValue('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInput = () => {
    const el = textareaRef.current;
    if (el) {
      el.style.height = 'auto';
      el.style.height = Math.min(el.scrollHeight, 120) + 'px';
    }
  };

  return (
    <div className="flex gap-2 items-end">
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => { setValue(e.target.value); handleInput(); }}
        onKeyDown={handleKeyDown}
        rows={1}
        placeholder="Ask about orders, products, or place a new order..."
        className="flex-1 bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-sm)] px-3.5 py-3 text-[var(--text)] text-sm font-sans outline-none resize-none leading-relaxed max-h-[120px] transition-colors focus:border-[var(--accent)] placeholder:text-[var(--text-3)]"
      />
      <button
        onClick={handleSend}
        disabled={disabled || !value.trim()}
        className="px-5 py-3 border-none rounded-[var(--radius-sm)] bg-[var(--accent)] text-white text-sm font-bold font-sans cursor-pointer transition-opacity whitespace-nowrap shrink-0 disabled:opacity-35 disabled:cursor-not-allowed hover:not-disabled:opacity-90 active:not-disabled:scale-95"
      >
        Send ↑
      </button>
    </div>
  );
}
