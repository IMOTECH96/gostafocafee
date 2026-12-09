import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computePouchZ,
  computeTitleFontSize,
  computeCartSummary,
  createBundleCartItem,
  createCatalogCartItem,
} from './packGeometry';
import {
  BUNDLE_PRICE,
  BUNDLE_SAVINGS,
  FREE_SHIPPING_THRESHOLD,
  STANDARD_SHIPPING,
} from '../data/blends';

test('computePouchZ produces flat crimped top seal and puffed center pillow', () => {
  const sealPeak = computePouchZ(0.5 / 34, 0.96); // inside top seal band (v > 0.93)
  const sealTrough = computePouchZ(0, 0.96);
  assert.ok(sealPeak >= sealTrough);
  assert.ok(sealPeak <= 0.013);

  const centerPuff = computePouchZ(0.5, 0.5);
  const sideEdge = computePouchZ(0, 0.5);
  assert.ok(centerPuff > 0.1);
  assert.ok(sideEdge < 0.02);
});

test('computeTitleFontSize caps long names within max width', () => {
  assert.equal(computeTitleFontSize(96, 760, 500), 96);
  const shrunk = computeTitleFontSize(96, 760, 1000);
  assert.equal(shrunk, 76);
});

test('cart summary applies standard €6.90 shipping under €100 and free shipping at/above €100', () => {
  const empty = computeCartSummary([]);
  assert.equal(empty.subtotal, 0);
  assert.equal(empty.shipping, 0);
  assert.equal(empty.total, 0);

  const bundle = createBundleCartItem([0, 1, 2], ['BORBONE ROSSA', 'BORBONE BLU', 'BORBONE ORO']);
  const under100 = computeCartSummary([
    {
      id: 'single-1',
      type: 'single',
      blendIndices: [1],
      title: 'BORBONE BLU',
      unitPrice: 18.9,
      qty: 1,
    },
    bundle,
  ]);
  assert.equal(under100.totalCount, 2);
  assert.equal(under100.subtotal, Number((18.9 + BUNDLE_PRICE).toFixed(2)));
  assert.equal(under100.bundleSavings, BUNDLE_SAVINGS);
  assert.equal(under100.shipping, STANDARD_SHIPPING);
  assert.equal(
    under100.freeShippingRemaining,
    Number((FREE_SHIPPING_THRESHOLD - under100.subtotal).toFixed(2))
  );
  assert.equal(under100.total, Number((under100.subtotal + STANDARD_SHIPPING).toFixed(2)));

  const machine = createCatalogCartItem({
    id: 'didiesse-frog',
    title: 'Didiesse Kaffeepad Maschine Frog',
    category: 'Kaffeemaschinen',
    brand: 'Didiesse',
    price: 139,
    imageUrl: 'https://example.com/frog.png',
  });
  const over100 = computeCartSummary([machine]);
  assert.equal(over100.shipping, 0);
  assert.equal(over100.freeShippingRemaining, 0);
  assert.equal(over100.total, 139);
});
