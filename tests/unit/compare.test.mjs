import test from 'node:test';
import assert from 'node:assert/strict';
import { alignForecast } from '../../src/compare.js';

test('hourly slots match by hour, even with different minutes', () => {
  const main = [{ datetime: '2026-12-19T10:00:00Z' }, { datetime: '2026-12-19T11:00:00Z' }, { datetime: '2026-12-19T12:00:00Z' }];
  const other = [{ datetime: '2026-12-19T11:00:00Z', temperature: 3 }, { datetime: '2026-12-19T12:00:00Z', temperature: 4 }];
  assert.deepEqual(alignForecast(main, other, true, 'UTC').map(item => item?.temperature ?? null), [null, 3, 4]);
});

test('daily slots match by calendar day, not by time of day', () => {
  const main = [{ datetime: '2026-12-19T00:00:00Z' }, { datetime: '2026-12-20T00:00:00Z' }];
  const other = [{ datetime: '2026-12-19T12:00:00Z', temperature: 1 }, { datetime: '2026-12-21T12:00:00Z', temperature: 9 }];
  assert.deepEqual(alignForecast(main, other, false, 'UTC').map(item => item?.temperature ?? null), [1, null]);
});

test('missing or invalid input gives empty matches', () => {
  assert.deepEqual(alignForecast(undefined, undefined, true), []);
  assert.deepEqual(alignForecast([{ datetime: 'bad' }], [{ datetime: 'bad' }], true), [null]);
});
