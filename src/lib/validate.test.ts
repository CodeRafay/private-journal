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
  const r = parseCategoryInput({ name: 'Log', icon: ' 📓 ', titleStyle: 'AUTO_NUMBER', allowEdit: false, shared: true });
  assert.deepEqual(r.data, { name: 'Log', icon: '📓', titleStyle: 'AUTO_NUMBER', allowEdit: false, shared: true });
  assert.deepEqual(parseCategoryInput({ name: 'x', icon: '' }).data, { name: 'x', icon: null });
  assert.deepEqual(parseCategoryInput({ name: 'x', icon: null }).data, { name: 'x', icon: null });
  assert.deepEqual(parseCategoryInput({ name: 'x', description: '  Dreams I remember ' }).data, { name: 'x', description: 'Dreams I remember' });
  assert.deepEqual(parseCategoryInput({ name: 'x', description: ' ' }).data, { name: 'x', description: null });
  assert.deepEqual(parseCategoryInput({ name: 'x', description: null }).data, { name: 'x', description: null });
});

test('category: bad settings are rejected', () => {
  assert.equal(parseCategoryInput({ name: 'x', titleStyle: 'NOPE' }).error, 'Invalid title style');
  assert.equal(parseCategoryInput({ name: 'x', showDate: 'yes' }).error, 'showDate must be true or false');
  assert.equal(parseCategoryInput({ name: 'x', shared: 1 }).error, 'shared must be true or false');
  assert.equal(parseCategoryInput({ name: 'x', icon: 5 }).error, 'Invalid icon');
  assert.equal(parseCategoryInput({ name: 'x', icon: 'x'.repeat(17) }).error, 'Icon is too long');
  assert.equal(parseCategoryInput({ name: 'x', description: 5 }).error, 'Invalid description');
  assert.equal(parseCategoryInput({ name: 'x', description: 'x'.repeat(281) }).error, 'Description is too long');
  assert.equal(parseCategoryInput({ name: 'x', description: 'x'.repeat(280) }).data?.description?.length, 280);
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

test('entry: createdAt must be a real, non-future date', () => {
  const p = { partial: true };
  const past = '2024-03-01T10:30:00.000Z';
  assert.equal(parseEntryInput({ createdAt: past }, p).data?.createdAt?.toISOString(), past);
  assert.equal(parseEntryInput({ createdAt: 'not a date' }, p).error, 'Invalid date');
  assert.equal(parseEntryInput({ createdAt: 12345 }, p).error, 'Invalid date');
  const future = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
  assert.equal(parseEntryInput({ createdAt: future }, p).error, 'Date cannot be in the future');
  // a client clock a minute ahead is tolerated
  assert.ok(parseEntryInput({ createdAt: new Date(Date.now() + 60 * 1000).toISOString() }, p).data);
});
