'use client';

import { useEffect, useRef } from 'react';
import { Bubble } from '@/components/shared/Bubble';
import type { BubbleMessage } from '@/lib/types';

export function VoiceLog({ bubbles }: { bubbles: BubbleMessage[] }) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [bubbles.length]);

  return (
    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius)] p-4 min-h-[200px] max-h-[320px] overflow-y-auto flex flex-col gap-2 scroll-smooth">
      {bubbles.length === 0 && (
        <div className="text-center text-[var(--text-3)] text-xs font-medium py-1">
          Press Start Call to begin your voice conversation.
        </div>
      )}
      {bubbles.map((b) => (
        <Bubble key={b.id} type={b.type} text={b.text} />
      ))}
      <div ref={endRef} />
    </div>
  );
}
