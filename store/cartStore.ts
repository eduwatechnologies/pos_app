import { create } from 'zustand';

import { clamp, makeId } from '@/lib/utils';

export type CartItem = {
  id: string;
  name: string;
  priceCents: number;
  quantity: number;
  barcode?: string;
};

export type Discount =
  | { type: 'none' }
  | { type: 'percent'; value: number }
  | { type: 'amount'; valueCents: number };

export type PaymentMethod = 'cash' | 'card' | 'transfer';

export type Payment = {
  method: PaymentMethod;
  amountPaidCents: number;
  changeCents: number;
};

export type Invoice = {
  id: string;
  createdAt: number;
  employeeName: string | null;
  items: CartItem[];
  subtotalCents: number;
  discountCents: number;
  totalCents: number;
  payment: Payment;
};

function calcSubtotalCents(items: CartItem[]) {
  return items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);
}

function calcDiscountCents(subtotalCents: number, discount: Discount) {
  if (discount.type === 'none') return 0;
  if (discount.type === 'amount') return clamp(discount.valueCents, 0, subtotalCents);
  const percent = clamp(discount.value, 0, 100);
  return Math.round((subtotalCents * percent) / 100);
}

type CartState = {
  items: CartItem[];
  discount: Discount;
  lastInvoice: Invoice | null;
  addItem: (item: Omit<CartItem, 'id'> & { id?: string }) => void;
  removeItem: (id: string) => void;
  setQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  setDiscountPercent: (value: number) => void;
  setDiscountAmountCents: (valueCents: number) => void;
  clearDiscount: () => void;
  checkout: (employeeName: string | null, payment: Payment) => Invoice;
};

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  discount: { type: 'none' },
  lastInvoice: null,
  addItem: (incoming) =>
    set((state) => {
      const id = incoming.id ?? makeId('item');
      const nextItem: CartItem = {
        ...incoming,
        id,
        quantity: clamp(incoming.quantity ?? 1, 1, 999),
      };

      const matchIndex = state.items.findIndex((x) => {
        if (nextItem.barcode && x.barcode) return x.barcode === nextItem.barcode;
        return x.name.trim().toLowerCase() === nextItem.name.trim().toLowerCase() && x.priceCents === nextItem.priceCents;
      });

      if (matchIndex === -1) return { items: [nextItem, ...state.items] };

      const nextItems = [...state.items];
      const match = nextItems[matchIndex];
      nextItems[matchIndex] = { ...match, quantity: clamp(match.quantity + nextItem.quantity, 1, 999) };
      return { items: nextItems };
    }),
  removeItem: (id) => set((state) => ({ items: state.items.filter((x) => x.id !== id) })),
  setQuantity: (id, quantity) =>
    set((state) => ({
      items: state.items.map((x) => (x.id === id ? { ...x, quantity: clamp(quantity, 1, 999) } : x)),
    })),
  clearCart: () => set({ items: [] }),
  setDiscountPercent: (value) => set({ discount: { type: 'percent', value: clamp(value, 0, 100) } }),
  setDiscountAmountCents: (valueCents) => set({ discount: { type: 'amount', valueCents: Math.max(0, valueCents) } }),
  clearDiscount: () => set({ discount: { type: 'none' } }),
  checkout: (employeeName, payment) => {
    const { items, discount } = get();
    const subtotalCents = calcSubtotalCents(items);
    const discountCents = calcDiscountCents(subtotalCents, discount);
    const totalCents = subtotalCents - discountCents;

    const invoice: Invoice = {
      id: makeId('inv'),
      createdAt: Date.now(),
      employeeName,
      items,
      subtotalCents,
      discountCents,
      totalCents,
      payment,
    };

    set({ lastInvoice: invoice, items: [], discount: { type: 'none' } });
    return invoice;
  },
}));
