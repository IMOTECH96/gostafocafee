import { clamp } from './math';
import {
  BUNDLE_PRICE,
  BUNDLE_SAVINGS,
  FREE_SHIPPING_THRESHOLD,
  STANDARD_SHIPPING,
} from '../data/blends';

export interface PouchProfileShape {
  prof: 'bag';
  crTop: number;
  crBot: number;
  puff: number;
}

export const DEFAULT_POUCH_SHAPE: PouchProfileShape = {
  prof: 'bag',
  crTop: 0.07,
  crBot: 0,
  puff: 0.1,
};

/**
 * Computes front surface +z displacement for a stand-up doypack pouch
 * at normalized plane UV (u, v) in [0, 1].
 */
export function computePouchZ(
  u: number,
  v: number,
  shape: PouchProfileShape = DEFAULT_POUCH_SHAPE
): number {
  const top = 1 - v;
  const bottom = v;
  const ex = Math.abs(2 * u - 1);

  if (top < shape.crTop || bottom < shape.crBot) {
    return 0.006 + 0.006 * Math.abs(Math.sin(u * Math.PI * 34));
  }

  const ev = Math.min(top - shape.crTop, bottom - shape.crBot);
  const across = Math.pow(Math.max(0, 1 - Math.pow(ex, 2.6)), 0.62);
  const along = Math.pow(clamp(ev / 0.11, 0, 1), 0.7);
  return 0.012 + shape.puff * across * along + 0.004 * Math.sin(23 * u + 31 * v) * across;
}

export function computeTitleFontSize(
  baseSizePx: number,
  maxWidthPx: number,
  measuredWidthAt100Px: number
): number {
  if (measuredWidthAt100Px <= 0) return baseSizePx;
  return Math.min(baseSizePx, (maxWidthPx * 100) / measuredWidthAt100Px);
}

export interface CartItem {
  id: string;
  type: 'single' | 'bundle' | 'catalog';
  blendIndices: number[];
  title: string;
  subtitle?: string;
  imageUrl?: string;
  unitPrice: number;
  qty: number;
}

export interface CartSummary {
  totalCount: number;
  subtotal: number;
  bundleSavings: number;
  shipping: number;
  freeShippingRemaining: number;
  total: number;
}

export function computeCartSummary(items: CartItem[]): CartSummary {
  let totalCount = 0;
  let subtotal = 0;
  let bundleSavings = 0;
  for (const item of items) {
    totalCount += item.qty;
    subtotal += item.unitPrice * item.qty;
    if (item.type === 'bundle') {
      bundleSavings += BUNDLE_SAVINGS * item.qty;
    }
  }
  const cleanSubtotal = Number(subtotal.toFixed(2));
  const qualifiesFree = cleanSubtotal === 0 || cleanSubtotal >= FREE_SHIPPING_THRESHOLD;
  const shipping = qualifiesFree ? 0 : STANDARD_SHIPPING;
  const freeShippingRemaining =
    cleanSubtotal === 0 || cleanSubtotal >= FREE_SHIPPING_THRESHOLD
      ? 0
      : Number((FREE_SHIPPING_THRESHOLD - cleanSubtotal).toFixed(2));
  const total = Number((cleanSubtotal + shipping).toFixed(2));

  return {
    totalCount,
    subtotal: cleanSubtotal,
    bundleSavings: Number(bundleSavings.toFixed(2)),
    shipping,
    freeShippingRemaining,
    total,
  };
}

export function createBundleCartItem(blendIndices: number[], names: string[]): CartItem {
  const sortedKey = [...blendIndices].sort((a, b) => a - b).join('-');
  return {
    id: `bundle-${sortedKey}`,
    type: 'bundle',
    blendIndices: [...blendIndices],
    title: `3er-Probierpaket (${names.join(' · ')})`,
    subtitle: '3 × 1000 g Ganze Bohne',
    unitPrice: BUNDLE_PRICE,
    qty: 1,
  };
}

export function createCatalogCartItem(product: {
  id: string;
  title: string;
  category: string;
  brand: string;
  price: number;
  imageUrl: string;
}): CartItem {
  return {
    id: `catalog-${product.id}`,
    type: 'catalog',
    blendIndices: [],
    title: product.title,
    subtitle: `${product.brand} · ${product.category}`,
    imageUrl: product.imageUrl,
    unitPrice: product.price,
    qty: 1,
  };
}
