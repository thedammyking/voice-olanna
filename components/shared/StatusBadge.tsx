const badgeClasses: Record<string, string> = {
  SHIPPED: 'bg-[var(--blue-bg)] text-[var(--blue-fg)]',
  PROCESSING: 'bg-[var(--yellow-bg)] text-[var(--yellow-fg)]',
  DELIVERED: 'bg-[var(--green-bg)] text-[var(--green-fg)]',
  CANCELLED: 'bg-[var(--red-bg)] text-[var(--red-fg)]',
  PENDING: 'bg-[var(--orange-bg)] text-[var(--orange-fg)]',
};

export function StatusBadge({ status }: { status: string }) {
  const cls = badgeClasses[status] ?? 'bg-[var(--surface3)] text-[var(--text-3)]';
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-[0.68rem] font-bold whitespace-nowrap tracking-wide ${cls}`}>
      {status}
    </span>
  );
}
