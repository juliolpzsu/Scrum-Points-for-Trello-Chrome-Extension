/* Run with node --test test/i18n.test.js (no dependencies). */
'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'src/i18n.js'), 'utf8');
const catalogs = Object.fromEntries(['en', 'es'].map(locale => [locale,
  JSON.parse(fs.readFileSync(path.join(root, '_locales', locale, 'messages.json'), 'utf8'))]));

function sharedStorage(initial = {}) {
  const values = { ...initial };
  const listeners = [];
  return {
    values,
    sync: {
      async get(key) { return { [key]: values[key] }; },
      async set(update) {
        const changes = {};
        for (const [key, value] of Object.entries(update)) {
          changes[key] = { oldValue: values[key], newValue: value };
          values[key] = value;
        }
        listeners.forEach(fn => fn(changes, 'sync'));
      }
    },
    onChanged: { addListener(fn) { listeners.push(fn); } },
    notify(changes, area) { listeners.forEach(fn => fn(changes, area)); }
  };
}

function fakeElement(text = '') {
  const attrs = new Map();
  return {
    textContent: text, title: '', lang: '',
    getAttribute(key) { return attrs.has(key) ? attrs.get(key) : null; },
    setAttribute(key, value) { attrs.set(key, String(value)); }
  };
}

function createContext(language, storage = sharedStorage(), messages = catalogs, elements = []) {
  const window = {
    chrome: {
      i18n: { getUILanguage: () => language, getMessage: key => catalogs.en[key]?.message || '' },
      storage,
      runtime: { getURL: p => 'chrome-extension://mock/' + p }
    },
    document: { querySelectorAll: () => elements },
    navigator: { language: 'fr' }, // Chrome UI language, not Trello/navigator, is authoritative.
    fetch: async url => ({ ok: true, json: async () => messages[url.split('/')[4]] })
  };
  vm.runInNewContext(source, { window, console });
  return window.SPT.i18n;
}

test('catalogs have matching nonempty keys and manifest uses native i18n', () => {
  assert.deepEqual(Object.keys(catalogs.en).sort(), Object.keys(catalogs.es).sort());
  for (const catalog of Object.values(catalogs)) {
    for (const value of Object.values(catalog)) assert.ok(value.message.trim());
  }
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
  assert.equal(manifest.default_locale, 'en');
  for (const field of [manifest.name, manifest.description, manifest.action.default_title]) {
    assert.ok(catalogs.en[/^__MSG_(.+)__$/.exec(field)[1]]);
  }
  assert.ok(manifest.permissions.includes('storage'));
  assert.equal(manifest.content_scripts[0].js[0], 'src/i18n.js');
  for (const locale of ['en', 'es']) {
    assert.ok(manifest.web_accessible_resources[0].resources.includes(`_locales/${locale}/messages.json`));
  }
});

for (const [language, expected] of [['es', 'es'], ['es-419', 'es'], ['es-ES', 'es'],
  ['en-GB', 'en'], ['fr-FR', 'en'], ['pt-BR', 'en']]) {
  test(`Auto resolves ${language} to ${expected} without writing a preference`, async () => {
    const storage = sharedStorage();
    const i18n = createContext(language, storage);
    await i18n.init();
    assert.equal(i18n.getPreference(), 'auto');
    assert.equal(i18n.getLocale(), expected);
    assert.equal(i18n.message('estimatedPoints'), catalogs[expected].estimatedPoints.message);
    assert.deepEqual(storage.values, {});
  });
}

test('manual override persists, notifies two open boards and survives reopening', async () => {
  const storage = sharedStorage();
  const label = fakeElement();
  const chip = fakeElement('3.5');
  const originalCardTitle = fakeElement('Task (.5) [3.5]');
  const board = createContext('es-ES', storage, catalogs, [label, chip]);
  const popup = createContext('es-ES', storage);
  const otherBoard = createContext('es-ES', storage);
  await Promise.all([board.init(), popup.init(), otherBoard.init()]);
  board.bindText(label, 'estimatedPoints');
  board.bindTitle(chip, 'totalSpent', chip.textContent);
  await popup.setPreference('en');
  assert.equal(label.textContent, 'Estimated Points');
  assert.equal(chip.title, 'Total Spent: 3.5');
  assert.equal(chip.textContent, '3.5');
  assert.equal(otherBoard.getLocale(), 'en');
  assert.deepEqual(storage.values, { sptLanguage: 'en' });
  const reopened = createContext('es', storage);
  await reopened.init();
  assert.equal(reopened.getPreference(), 'en');
  assert.equal(reopened.getLocale(), 'en');
  await popup.setPreference('es');
  assert.equal(label.textContent, 'Puntos estimados');
  assert.equal(chip.title, 'Total consumido: 3.5');
  assert.equal(chip.getAttribute('aria-label'), chip.title);
  assert.equal(originalCardTitle.textContent, 'Task (.5) [3.5]');
  assert.equal(chip.lang, 'es');
  await popup.setPreference('auto');
  assert.equal(board.getLocale(), 'es');
  assert.equal(otherBoard.getPreference(), 'auto');
});

test('invalid saved preference defaults to Auto; missing Spanish message falls back to English', async () => {
  const messages = { ...catalogs, es: { ...catalogs.es } };
  delete messages.es.saveHint;
  const storage = sharedStorage({ sptLanguage: 'invalid', unrelated: 42 });
  const i18n = createContext('es', storage, messages);
  await i18n.init();
  assert.equal(i18n.getPreference(), 'auto');
  assert.equal(i18n.message('saveHint'), 'Press Enter to save');
  storage.notify({ sptLanguage: { newValue: 'en' } }, 'local');
  assert.equal(i18n.getLocale(), 'es');
  storage.notify({ sptLanguage: { newValue: undefined } }, 'sync');
  assert.equal(i18n.getPreference(), 'auto');
  await i18n.setPreference('en');
  assert.equal(storage.values.unrelated, 42);
});

test('changes received during initialization win over the initial read', async () => {
  const storage = sharedStorage({ sptLanguage: 'es' });
  let finishRead;
  storage.sync.get = () => new Promise(resolve => { finishRead = resolve; });
  const i18n = createContext('es', storage);
  const ready = i18n.init();
  await storage.sync.set({ sptLanguage: 'en' });
  finishRead({ sptLanguage: 'es' });
  await ready;
  assert.equal(i18n.getPreference(), 'en');
  assert.equal(i18n.message('spentPoints'), 'Spent Points');
});

test('a failed save leaves the previous language intact', async () => {
  const storage = sharedStorage({ sptLanguage: 'es' });
  const i18n = createContext('en', storage);
  await i18n.init();
  storage.sync.set = async () => { throw new Error('quota'); };
  await assert.rejects(i18n.setPreference('en'), /quota/);
  assert.equal(i18n.getLocale(), 'es');
});

test('Spanish override on an English browser leaves all legacy decimal marker formats intact', async () => {
  const storage = sharedStorage();
  const i18n = createContext('en-GB', storage);
  const window = {};
  vm.runInNewContext(fs.readFileSync(path.join(root, 'src/parser.js'), 'utf8'), { window });
  const parser = window.SPT.parser;
  const titles = ['Task (0.5) [1.5]', 'Task (.5) [.5]', 'Task (?) [0]', 'Task (3) [2]'];
  const before = titles.map(title => JSON.stringify(parser.parseTitle(title)));
  await i18n.init();
  await i18n.setPreference('es');
  assert.equal(i18n.message('spentPoints'), 'Puntos consumidos');
  assert.deepEqual(titles.map(title => JSON.stringify(parser.parseTitle(title))), before);
  assert.equal(parser.parseTitle(titles[1]).estimated.value, 0.5);
  assert.equal(parser.parseTitle(titles[1]).consumed.value, 0.5);
  await i18n.setPreference('auto');
  assert.equal(i18n.getLocale(), 'en');
});
