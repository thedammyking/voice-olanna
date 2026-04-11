import type { Order } from '@/lib/types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function OrderListCard({ orders }: { orders: Order[] }) {
  return (
    <div className="self-start w-full max-w-[94%] bg-[var(--surface2)] border border-[var(--border)] rounded-xl rounded-bl-[4px] overflow-hidden text-sm animate-[fadeUp_0.2s_ease]">
      <div className="px-3.5 py-2.5 bg-[var(--accent-dim)] border-b border-[var(--border)] flex items-center justify-between text-[0.68rem] font-semibold uppercase tracking-widest text-[var(--accent)]">
        <span>Order History</span>
        <span>{orders.length} orders</span>
      </div>
      <div className="px-3.5 py-3 flex flex-col gap-0">
        {orders.map((o) => (
          <div key={o.orderId} className="flex items-center gap-2.5 py-2 border-b border-[var(--border)] last:border-b-0 text-[0.82rem]">
            <span className="text-[var(--accent)] font-bold min-w-[46px]">#{o.orderId}</span>
            <span className="flex-1 text-[var(--text)]">{o.productName}{o.quantity && o.quantity > 1 ? ` ×${o.quantity}` : ''}</span>
            <span className="text-[var(--text-3)] text-[0.74rem]">{o.orderDate || ''}</span>
            <span className="text-[var(--text-2)] text-sm min-w-[60px] text-right tabular-nums">
              {o.totalAmount != null ? `$${o.totalAmount.toFixed(2)}` : ''}
            </span>
            {o.status && <StatusBadge status={o.status} />}
          </div>
        ))}
      </div>
    </div>
  );
}
