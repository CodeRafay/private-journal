import { test } from 'node:test';
import assert from 'node:assert/strict';
import { displayTitle, type EntryCategory } from './entry-display.ts';

const cat = (titleStyle: EntryCategory['titleStyle']): EntryCategory => ({
  id: 'c',
  name: 'C',
  titleStyle,
  showDate: true,
  allowEdit: true,
  allowDelete: true,
  shared: false,
});

test('displayTitle follows the category title style', () => {
  assert.equal(displayTitle({ title: 'Hello', number: null, category: null }), 'Hello');
  assert.equal(displayTitle({ title: 'Hello', number: 3, category: cat('CUSTOM_TITLE') }), 'Hello');
  assert.equal(displayTitle({ title: '', number: 3, category: cat('AUTO_NUMBER') }), 'Entry #3');
  assert.equal(displayTitle({ title: 'ignored', number: 3, category: cat('AUTO_NUMBER') }), 'Entry #3');
  assert.equal(displayTitle({ title: 'Hello', number: 3, category: cat('CUSTOM_AND_AUTO') }), '#3 · Hello');
});

test('displayTitle falls back sensibly', () => {
  // numbered category but entry predates numbering
  assert.equal(displayTitle({ title: 'Old', number: null, category: cat('AUTO_NUMBER') }), 'Old');
  // category switched back to custom titles after untitled numbered entries
  assert.equal(displayTitle({ title: '', number: 2, category: cat('CUSTOM_TITLE') }), 'Untitled');
  assert.equal(displayTitle({ title: '', number: 2, category: cat('CUSTOM_AND_AUTO') }), 'Entry #2');
});
