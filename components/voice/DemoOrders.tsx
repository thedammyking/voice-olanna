import { StatusBadge } from '@/components/shared/StatusBadge';

const DEMO_ORDERS = [
  { id: '#1001', product: 'Wireless Headphones Pro', customer: 'Alice Johnson', status: 'SHIPPED' },
  { id: '#1002', product: 'Smart Coffee Maker', customer: 'Bob Smith', status: 'PROCESSING' },
  { id: '#1003', product: 'Running Shoes Ultra \u00d72', customer: 'Carol White', status: 'DELIVERED' },
  { id: '#1004', product: 'Ergonomic Office Chair', customer: 'David Lee', status: 'PENDING' },
  { id: '#1006', product: 'Smart Watch Series X', customer: 'Eva Martinez', status: 'SHIPPED' },
  { id: '#1007', product: 'Bluetooth Speaker \u00d72', customer: 'Bob Smith', status: 'CANCELLED' },
  { id: '#1009', product: 'Yoga Mat Premium', customer: 'Carol White', status: 'SHIPPED' },
  { id: '#1011', product: 'Wireless Charging Pad \u00d72', customer: 'Grace Kim', status: 'SHIPPED' },
] as const;

export function DemoOrders() {
  return (
    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius)] p-[18px] overflow-hidden">
      <div className="text-[0.68rem] font-semibold text-[var(--accent)] uppercase tracking-[1.2px] mb-3.5">
        Demo Orders
      </div>
      {DEMO_ORDERS.map((order) => (
        <div
          key={order.id}
          className="flex gap-2 items-center py-2 border-b border-[var(--border)] last:border-b-0 text-[0.8rem]"
        >
          <span className="text-[var(--accent)] font-bold min-w-[48px] text-[0.75rem] tabular-nums">
            {order.id}
          </span>
          <span className="flex-1 text-[var(--text-2)]">{order.product}</span>
          <span className="text-[var(--text-3)] text-[0.72rem] min-w-[90px]">
            {order.customer}
          </span>
          <StatusBadge status={order.status} />
        </div>
      ))}
    </div>
  );
}
