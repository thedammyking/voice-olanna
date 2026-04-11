import type { StructuredResponse, Order, Product } from './types';

export type ParsedItem =
  | { kind: 'text'; text: string }
  | { kind: 'order-detail'; order: Order }
  | { kind: 'order-list'; orders: Order[] }
  | { kind: 'product-grid'; products: Product[] }
  | { kind: 'placement'; placement: NonNullable<StructuredResponse['placement']> }
  | { kind: 'cancellation'; cancellation: NonNullable<StructuredResponse['cancellation']> };

export function parseStructuredResponse(resp: StructuredResponse): ParsedItem[] {
  const items: ParsedItem[] = [];

  if (resp.message) {
    items.push({ kind: 'text', text: resp.message });
  }

  const type = (resp.actionType ?? '').toUpperCase();

  if (resp.order && (type === 'ORDER_STATUS' || type === 'ORDER_TRACKING')) {
    items.push({ kind: 'order-detail', order: resp.order });
  }

  if (resp.orders && resp.orders.length > 0 && type === 'ORDER_HISTORY') {
    items.push({ kind: 'order-list', orders: resp.orders });
  }

  if (resp.products && resp.products.length > 0 && (type === 'PRODUCT_LIST' || type === 'PRODUCT_DETAIL')) {
    items.push({ kind: 'product-grid', products: resp.products });
  }

  if (resp.placement && type === 'ORDER_PLACED') {
    items.push({ kind: 'placement', placement: resp.placement });
  }

  if (resp.cancellation && type === 'ORDER_CANCELLED') {
    items.push({ kind: 'cancellation', cancellation: resp.cancellation });
  }

  return items;
}
