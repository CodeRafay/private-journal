import { test } from 'node:test';
import assert from 'node:assert/strict';
import { entriesToMarkdown } from './export.ts';

const diary = { id: 'd', name: 'Diary', icon: '📓', titleStyle: 'AUTO_NUMBER' as const, showDate: true, allowEdit: false, allowDelete: false, shared: false };
const base = { visibility: 'PRIVATE' as const, completed: false, number: null };

test('entriesToMarkdown groups by category, Uncategorized last, entries oldest first', () => {
  const md = entriesToMarkdown(
    [
      { ...base, id: '1', title: 'Loose', content: 'no category', createdAt: '2025-01-02T10:00:00Z', category: null },
      { ...base, id: '2', title: '', number: 2, content: 'second', createdAt: '2025-01-03T08:00:00Z', category: diary },
      { ...base, id: '3', title: '', number: 1, content: 'first\n', createdAt: '2025-01-01T08:00:00Z', category: diary, visibility: 'SHARED', completed: true },
    ],
    new Date('2025-02-01T12:00:00Z'),
  );

  assert.ok(md.startsWith('# Raazdaan — journal export\n\nExported 2025-02-01 12:00 UTC · 3 entries\n'));
  const diaryAt = md.indexOf('## 📓 Diary');
  const loneAt = md.indexOf('## Uncategorized');
  assert.ok(diaryAt > 0 && loneAt > diaryAt, 'Uncategorized comes after named categories');
  assert.ok(md.indexOf('### Entry #1') < md.indexOf('### Entry #2'), 'oldest first within a category');
  assert.ok(md.includes('### Entry #1\n\n*2025-01-01 08:00 UTC · Shared · Done*\n\nfirst\n\n---'));
  assert.ok(md.includes('### Loose\n\n*2025-01-02 10:00 UTC · Private*\n\nno category'));
});

test('entriesToMarkdown handles an empty journal', () => {
  assert.equal(entriesToMarkdown([], new Date('2025-02-01T12:00:00Z')), '# Raazdaan — journal export\n\nExported 2025-02-01 12:00 UTC · 0 entries\n');
});
