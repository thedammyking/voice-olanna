import type { Product } from '@/lib/types';

export function ProductGridCard({ products }: { products: Product[] }) {
  return (
    <div className="self-start w-full max-w-[94%] bg-[var(--surface2)] border border-[var(--border)] rounded-xl rounded-bl-[4px] overflow-hidden text-sm animate-[fadeUp_0.2s_ease]">
      <div className="px-3.5 py-2.5 bg-[var(--accent-dim)] border-b border-[var(--border)] flex items-center justify-between text-[0.68rem] font-semibold uppercase tracking-widest text-[var(--accent)]">
        <span>Products</span>
        <span>{products.length} found</span>
      </div>
      <div className="px-3.5 py-3">
        <div className="grid grid-cols-2 gap-2 max-[420px]:grid-cols-1">
          {products.map((p, i) => {
            const stockCls = p.inStock === false
              ? 'bg-[var(--red-bg)] text-[var(--red-fg)]'
              : (p.stockLevel != null && p.stockLevel < 5)
                ? 'bg-[var(--yellow-bg)] text-[var(--yellow-fg)]'
                : 'bg-[var(--green-bg)] text-[var(--green-fg)]';
            const stockTxt = p.inStock === false
              ? 'Out of stock'
              : p.stockLevel != null
                ? `${p.stockLevel} in stock`
                : 'In stock';
            return (
              <div key={p.productId || i} className="bg-[var(--surface3)] border border-[var(--border)] rounded-[var(--radius-sm)] px-3.5 py-3 flex flex-col gap-1">
                {p.productId && <span className="text-[0.67rem] text-[var(--accent)] font-semibold">{p.productId}</span>}
                <span className="text-[0.84rem] font-semibold text-[var(--text)] leading-snug">{p.name || p.productName || '—'}</span>
                {p.category && <span className="text-[0.7rem] text-[var(--text-3)]">{p.category}</span>}
                {p.price != null && <span className="text-[0.9rem] font-bold text-[var(--text)] mt-0.5">${p.price.toFixed(2)}</span>}
                <span className={`text-[0.7rem] px-2 py-0.5 rounded-full font-bold w-fit ${stockCls}`}>{stockTxt}</span>
                {p.description && <span className="text-[0.72rem] text-[var(--text-3)] leading-relaxed mt-0.5">{p.description}</span>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
