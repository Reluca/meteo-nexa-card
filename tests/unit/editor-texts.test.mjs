import test from 'node:test';
import assert from 'node:assert/strict';
import { EN, EDITOR_TRANSLATIONS, translateEditor } from '../../src/editor-texts.js';
import locale from '../../src/locale.js';

test('every language has a translation for every editor text', () => {
  for (const [code, list] of Object.entries(EDITOR_TRANSLATIONS)) {
    assert.equal(list.length, EN.length, `${code}: ${list.length} of ${EN.length}`);
    list.forEach((text, index) => assert.ok(typeof text === 'string' && text.trim(), `${code} #${index} empty`));
  }
});

test('every card language is covered by the editor', () => {
  const missing = Object.keys(locale).filter(code => code !== 'en' && !(code in EDITOR_TRANSLATIONS));
  assert.deepEqual(missing, []);
});

test('English texts are unique and untranslated texts fall back', () => {
  assert.equal(new Set(EN).size, EN.length);
  assert.equal(translateEditor('Show humidity', 'en'), 'Show humidity');
  assert.equal(translateEditor('Show humidity', 'de'), 'Luftfeuchtigkeit anzeigen');
  assert.equal(translateEditor('Show humidity', 'de-AT'), 'Luftfeuchtigkeit anzeigen');
  assert.equal(translateEditor('Show humidity', 'no'), translateEditor('Show humidity', 'nb'));
  assert.equal(translateEditor('hPa', 'de'), 'hPa');
  assert.equal(translateEditor('Show humidity', 'xx'), 'Show humidity');
});

test('translations keep technical values', () => {
  const index = EN.indexOf('Accent colour (default #00dcc8)');
  for (const [code, list] of Object.entries(EDITOR_TRANSLATIONS)) {
    assert.ok(list[index].includes('#00dcc8'), code);
  }
});
