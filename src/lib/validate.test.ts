import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCategoryInput, parseEntryInput } from './validate.ts';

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

test('entry: create requires content; title is trimmed; empty categoryId -> null', () => {
  assert.equal(parseEntryInput({ title: 'a' }, { partial: false }).error, 'Content is required');
  assert.equal(parseEntryInput({ content: '   ' }, { partial: false }).error, 'Content is required');
  assert.deepEqual(parseEntryInput({ title: ' a ', content: 'c', categoryId: '' }, { partial: false }).data, {
    title: 'a',
    content: 'c',
    categoryId: null,
  });
});

test('entry: partial update returns only present keys', () => {
  assert.deepEqual(parseEntryInput({ completed: true }, { partial: true }).data, { completed: true });
  assert.deepEqual(parseEntryInput({ visibility: 'SHARED' }, { partial: true }).data, { visibility: 'SHARED' });
  assert.deepEqual(parseEntryInput({}, { partial: true }).data, {});
});

test('entry: bad fields are rejected', () => {
  const p = { partial: true };
  assert.equal(parseEntryInput({ visibility: 'PUBLIC' }, p).error, 'Invalid visibility value');
  assert.equal(parseEntryInput({ completed: 'yes' }, p).error, 'completed must be true or false');
  assert.equal(parseEntryInput({ categoryId: 3 }, p).error, 'Invalid category');
  assert.equal(parseEntryInput({ title: 3 }, p).error, 'Invalid title');
  assert.equal(parseEntryInput({ content: '' }, p).error, 'Content is required');
  assert.equal(parseEntryInput('x', p).error, 'Invalid JSON payload');
});
