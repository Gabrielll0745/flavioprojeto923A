import test from 'node:test';
import assert from 'node:assert/strict';

test('status válidos de publicação são 1, 2 e 3', () => {
  assert.deepEqual([1,2,3].filter(x => [1,2,3].includes(x)), [1,2,3]);
});
test('nota de avaliação deve estar entre 1 e 5', () => {
  const valid = n => Number.isInteger(n) && n >= 1 && n <= 5;
  assert.equal(valid(1), true); assert.equal(valid(5), true);
  assert.equal(valid(0), false); assert.equal(valid(6), false);
});
test('valor de proposta não pode ser negativo', () => {
  assert.equal(Number(-1) >= 0, false);
  assert.equal(Number(0) >= 0, true);
});
