'use client';

const SUGGESTIONS = [
  'Order status #1001',
  'Track order #1009',
  'All orders for Alice Johnson',
  'Cancel order #1002',
  'Show available products',
  'Details on product P012',
  'Order 1 Yoga Mat for John Doe, 10 Main St NY',
  'All orders for Carol White',
];

export function SuggestionChips({ onSelect }: { onSelect: (text: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {SUGGESTIONS.map((s) => (
        <button
          key={s}
          onClick={() => onSelect(s)}
          className="px-3.5 py-1.5 border border-[var(--border)] rounded-full bg-[var(--surface)] text-[var(--text-2)] text-xs font-medium cursor-pointer font-sans transition-all whitespace-nowrap hover:border-[var(--accent)] hover:text-[var(--text)] hover:bg-[var(--accent-dim)]"
        >
          {s}
        </button>
      ))}
    </div>
  );
}
