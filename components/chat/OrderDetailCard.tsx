import type { Order } from '@/lib/types';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function OrderDetailCard({ order }: { order: Order }) {
  return (
    <div className="self-start w-full max-w-[94%] bg-[var(--surface2)] border border-[var(--border)] rounded-xl rounded-bl-[4px] overflow-hidden text-sm animate-[fadeUp_0.2s_ease]">
      <div className="px-3.5 py-2.5 bg-[var(--accent-dim)] border-b border-[var(--border)] flex items-center justify-between text-[0.68rem] font-semibold uppercase tracking-widest text-[var(--accent)]">
        <span>Order Details</span>
        {order.orderId && <span>#{order.orderId}</span>}
      </div>
      <div className="px-3.5 py-3 flex flex-col gap-1.5">
        <div className="flex items-center gap-2.5 mb-0.5">
          {order.orderId && <span className="text-base font-bold text-[var(--accent)]">#{order.orderId}</span>}
          <span className="flex-1 font-semibold text-[var(--text)]">{order.productName || '—'}</span>
          {order.status && <StatusBadge status={order.status} />}
        </div>
        {order.quantity && order.quantity > 1 && <DetailRow label="Quantity" value={`${order.quantity} units`} />}
        {order.customerName && <DetailRow label="Customer" value={order.customerName} />}
        {order.orderDate && <DetailRow label="Order date" value={order.orderDate} />}
        {order.estimatedDelivery && <DetailRow label="Est. delivery" value={order.estimatedDelivery} />}
        {order.trackingNumber && <DetailRow label="Tracking" value={order.trackingNumber} />}
        {order.shippingAddress && <DetailRow label="Ship to" value={order.shippingAddress} />}
        {order.totalAmount != null && (
          <div className="flex gap-1.5 items-center text-sm text-[var(--text-2)]">
            <span className="text-[var(--text-3)] min-w-24 font-medium">Total</span>
            <strong>${order.totalAmount.toFixed(2)}</strong>
          </div>
        )}
      </div>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-1.5 items-center text-sm text-[var(--text-2)]">
      <span className="text-[var(--text-3)] min-w-24 font-medium">{label}</span>
      {value}
    </div>
  );
}
