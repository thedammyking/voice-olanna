const SUGGESTIONS = [
  '\u201CWhat\u2019s the status of order 1001?\u201D',
  '\u201CShow me all orders for Alice Johnson.\u201D',
  '\u201CI\u2019d like to cancel order 1002.\u201D',
  '\u201CWhat products do you have available?\u201D',
  '\u201CTrack my order 1009.\u201D',
  '\u201CTell me about the Smart Watch.\u201D',
] as const;

export function VoiceSuggestions() {
  return (
    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius)] px-[18px] py-4">
      <h4 className="text-[0.68rem] font-semibold text-[var(--text-3)] uppercase tracking-[1.2px] mb-2.5">
        Try saying&hellip;
      </h4>
      <ul className="flex flex-col gap-1.5 list-none p-0">
        {SUGGESTIONS.map((s, i) => (
          <li
            key={i}
            className="text-[0.82rem] text-[var(--text-2)] py-[7px] px-3 bg-[var(--surface2)] border border-[var(--border)] rounded-[var(--radius-sm)] cursor-pointer transition-colors hover:border-[var(--accent)] hover:text-[var(--text)]"
          >
            <span className="mr-1">{'\uD83D\uDCAC'}</span>
            {s}
          </li>
        ))}
      </ul>
    </div>
  );
}
