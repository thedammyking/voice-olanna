export function CancellationCard({ cancellation }: { cancellation: { orderId?: string; success?: boolean; reason?: string; refundAmount?: number } }) {
  const ok = cancellation.success !== false;
  return (
    <div className={`self-start max-w-[94%] rounded-xl rounded-bl-[4px] overflow-hidden text-sm animate-[fadeUp_0.2s_ease] ${
      ok ? 'bg-[rgba(22,163,74,0.1)] border border-[rgba(34,197,94,0.25)]' : 'bg-[var(--red-bg)] border border-[rgba(239,68,68,0.2)]'
    }`}>
      <div className={`px-3.5 py-2.5 text-[0.68rem] font-bold uppercase tracking-widest ${
        ok ? 'bg-[rgba(22,163,74,0.15)] text-[var(--green-fg)]' : 'bg-[rgba(239,68,68,0.15)] text-[var(--red-fg)]'
      }`}>
        {ok ? '✓ Order Cancelled' : '✗ Cancellation Failed'}
      </div>
      <div className="px-3.5 py-2.5 flex flex-col gap-1 text-[var(--text-2)]">
        {cancellation.orderId && <div>Order <strong>#{cancellation.orderId}</strong></div>}
        {cancellation.reason && <div>{cancellation.reason}</div>}
        {cancellation.refundAmount != null && <div>Refund: <strong>${cancellation.refundAmount.toFixed(2)}</strong></div>}
      </div>
    </div>
  );
}
