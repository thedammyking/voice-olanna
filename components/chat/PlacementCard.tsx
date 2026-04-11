export function PlacementCard({ placement }: { placement: { orderId?: string; productName?: string; quantity?: number; totalAmount?: number; estimatedDelivery?: string } }) {
  return (
    <div className="self-start max-w-[94%] rounded-xl rounded-bl-[4px] overflow-hidden text-sm animate-[fadeUp_0.2s_ease] bg-[rgba(22,163,74,0.1)] border border-[rgba(34,197,94,0.25)]">
      <div className="px-3.5 py-2.5 bg-[rgba(22,163,74,0.15)] text-[var(--green-fg)] text-[0.68rem] font-bold uppercase tracking-widest">
        ✓ Order Placed
      </div>
      <div className="px-3.5 py-2.5 flex flex-col gap-1 text-[var(--text-2)]">
        {placement.orderId && <div><strong>#{placement.orderId}</strong></div>}
        {placement.productName && <div>{placement.productName}{placement.quantity && placement.quantity > 1 ? ` ×${placement.quantity}` : ''}</div>}
        {placement.totalAmount != null && <div>Total: <strong>${placement.totalAmount.toFixed(2)}</strong></div>}
        {placement.estimatedDelivery && <div>Estimated delivery: {placement.estimatedDelivery}</div>}
      </div>
    </div>
  );
}
