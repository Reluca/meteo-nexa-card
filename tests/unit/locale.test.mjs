import test from 'node:test';
import assert from 'node:assert/strict';
import locale from '../../src/locale.js';

const SKIP = ['units', 'cardinalDirections'];
const keys = Object.keys(locale.en).filter(key => !SKIP.includes(key));

test('every language has every text key of the English base', () => {
  for (const [code, texts] of Object.entries(locale)) {
    const missing = keys.filter(key => !(key in texts));
    assert.deepEqual(missing, [], `${code} misses ${missing.join(', ')}`);
  }
});

test('placeholders of translated texts match the English ones', () => {
  const placeholders = text => (String(text).match(/\{[a-z]+\}/g) || []).sort().join();
  for (const [code, texts] of Object.entries(locale)) {
    for (const key of keys) {
      if (typeof locale.en[key] !== 'string') continue;
      assert.equal(placeholders(texts[key]), placeholders(locale.en[key]), `${code}.${key}`);
    }
  }
});
