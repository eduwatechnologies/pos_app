export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function formatMoney(cents: number) {
  const dollars = cents / 100;
  return dollars.toLocaleString(undefined, { style: 'currency', currency: 'USD' });
}

export function parseMoneyToCents(input: string) {
  const normalized = input.replace(/[^0-9.]/g, '');
  if (!normalized) return 0;
  const value = Number(normalized);
  if (Number.isNaN(value) || !Number.isFinite(value)) return 0;
  return Math.round(value * 100);
}

export function parsePercent(input: string) {
  const normalized = input.replace(/[^0-9.]/g, '');
  if (!normalized) return 0;
  const value = Number(normalized);
  if (Number.isNaN(value) || !Number.isFinite(value)) return 0;
  return value;
}

export function makeId(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export type ProductLookupResult = {
  name: string;
  priceCents: number;
  barcode: string;
} | null;

const BARCODE_CATALOG: Record<string, { name: string; priceCents: number }> = {
  '5060148951232': { name: 'Bottled Water 500ml', priceCents: 150 },
  '76976780396': { name: 'Chocolate Bar', priceCents: 199 },
  '57594773347': { name: 'Rice 1kg', priceCents: 899 },
};

export function lookupProductByBarcode(barcode: string): ProductLookupResult {
  const hit = BARCODE_CATALOG[barcode];
  if (!hit) return null;
  return { ...hit, barcode };
}
