import test from 'node:test';
import assert from 'node:assert';
import { normalize, cartTotal } from '../js/model.js';

test('normalize rejects bad products and fills defaults', () => {
  assert.equal(normalize({ title: '', price: 1 }), null);
  assert.equal(normalize({ title: 'A', price: -1 }), null);
  assert.equal(normalize({ id: 1, title: 'A', price: 2 }).stock, 10);
});
test('cartTotal sums quantities', () => {
  assert.equal(cartTotal({ a: 2 }, [{ id: 'a', price: 3 }]), 6);
});
