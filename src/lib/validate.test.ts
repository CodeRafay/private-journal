import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCategoryInput } from './validate.ts';

test('category: name is required and trimmed', () => {
  assert.equal(parseCategoryInput({}).error, 'Category name is required');
  assert.equal(parseCategoryInput({ name: '   ' }).error, 'Category name is required');
  assert.equal(parseCategoryInput(null).error, 'Invalid JSON payload');
  assert.deepEqual(parseCategoryInput({ name: '  Dreams ' }).data, { name: 'Dreams' });
});

test('category: optional settings are validated and only present keys returned', () => {
  const r = parseCategoryInput({ name: 'Log', icon: ' 📓 ', titleStyle: 'AUTO_NUMBER', allowEdit: false });
  assert.deepEqual(r.data, { name: 'Log', icon: '📓', titleStyle: 'AUTO_NUMBER', allowEdit: false });
  assert.deepEqual(parseCategoryInput({ name: 'x', icon: '' }).data, { name: 'x', icon: null });
  assert.deepEqual(parseCategoryInput({ name: 'x', icon: null }).data, { name: 'x', icon: null });
});

test('category: bad settings are rejected', () => {
  assert.equal(parseCategoryInput({ name: 'x', titleStyle: 'NOPE' }).error, 'Invalid title style');
  assert.equal(parseCategoryInput({ name: 'x', showDate: 'yes' }).error, 'showDate must be true or false');
  assert.equal(parseCategoryInput({ name: 'x', icon: 5 }).error, 'Invalid icon');
  assert.equal(parseCategoryInput({ name: 'x', icon: 'x'.repeat(17) }).error, 'Icon is too long');
});
