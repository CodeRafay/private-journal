import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parsePrefs, applyPrefsScript, PREFS_KEY } from './prefs.ts';

test('parsePrefs keeps only known values', () => {
  assert.deepEqual(parsePrefs('{"theme":"paper","font":"kalam"}'), { theme: 'paper', font: 'kalam' });
  assert.deepEqual(parsePrefs('{"theme":"neon","font":"comic-sans"}'), {});
  assert.deepEqual(parsePrefs('{"theme":"ink"}'), { theme: 'ink' });
  assert.deepEqual(parsePrefs('{"theme":"parchment"}'), { theme: 'parchment' });
});

test('parsePrefs survives garbage', () => {
  for (const raw of [null, '', 'not json', '42', 'null', '[]', '{"theme":{"x":1}}']) {
    assert.deepEqual(parsePrefs(raw), {}, String(raw));
  }
});

test('applyPrefsScript sets the same attributes parsePrefs would accept', () => {
  const run = (stored: string | null, prefersLight = false) => {
    const dataset: Record<string, string> = {};
    const g = {
      localStorage: { getItem: (k: string) => (k === PREFS_KEY ? stored : null) },
      document: { documentElement: { dataset } },
      window: { matchMedia: true },
      matchMedia: () => ({ matches: prefersLight }),
    };
    new Function(...Object.keys(g), applyPrefsScript)(...Object.values(g));
    return dataset;
  };
  assert.deepEqual(run('{"theme":"paper","font":"caveat"}'), { theme: 'paper', font: 'caveat' });
  assert.deepEqual(run('{"theme":"bogus","font":"bogus"}'), { theme: 'ink' });
  assert.deepEqual(run(null, true), { theme: 'paper' });
  assert.deepEqual(run('{oops'), { theme: 'ink' });
});
