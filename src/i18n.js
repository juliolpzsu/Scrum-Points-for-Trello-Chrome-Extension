/*
 * Scrum Points for Trello — i18n.js
 *
 * Los catálogos de Chrome son la única fuente de traducciones. La elección
 * manual se aplica solo a la interfaz de la extensión, nunca a los datos.
 */
(function (global) {
  'use strict';

  var SPT = (global.SPT = global.SPT || {});
  var KEY = 'sptLanguage';
  var api = global.chrome || {};
  var storage = api.storage && api.storage.sync;
  var dictionaries = {};
  var preference = 'auto';
  var locale = 'en';
  var ready;
  var revision = 0;
  var listeners = [];

  function normalizePreference(value) {
    return value === 'en' || value === 'es' ? value : 'auto';
  }

  function browserLocale() {
    var language = api.i18n && api.i18n.getUILanguage
      ? api.i18n.getUILanguage() : global.navigator.language;
    return /^es(?:[-_]|$)/i.test(language || '') ? 'es' : 'en';
  }

  function resolveLocale(value) {
    return value === 'auto' ? browserLocale() : value;
  }

  function loadDictionary(language) {
    var path = '_locales/' + language + '/messages.json';
    var url = api.runtime && api.runtime.getURL
      ? api.runtime.getURL(path) : '../' + path; // banco de pruebas local
    return global.fetch(url).then(function (response) {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    }).then(function (messages) {
      dictionaries[language] = messages;
    }).catch(function (error) {
      console.warn('[Scrum Points] i18n: ' + language, error);
    });
  }

  function message(key) {
    var entry = (dictionaries[locale] || {})[key] || (dictionaries.en || {})[key];
    if (entry) return entry.message;
    // Native fallback for the browser locale if packaged loading fails.
    if (locale === browserLocale() && api.i18n && api.i18n.getMessage) {
      return api.i18n.getMessage(key) || key;
    }
    return key;
  }

  function translateElement(el) {
    var textKey = el.getAttribute('data-spt-i18n');
    var titleKey = el.getAttribute('data-spt-i18n-title');
    if (textKey) {
      var text = message(textKey);
      if (el.textContent !== text) el.textContent = text;
    }
    if (titleKey) {
      var title = message(titleKey);
      var value = el.getAttribute('data-spt-i18n-value');
      if (value !== null) title += ': ' + value;
      if (el.title !== title) el.title = title;
      if (el.getAttribute('aria-label') !== title) el.setAttribute('aria-label', title);
    }
    if (el.lang !== locale) el.lang = locale;
  }

  function bindText(el, key) {
    el.setAttribute('data-spt-i18n', key);
    translateElement(el);
  }

  function bindTitle(el, key, value) {
    el.setAttribute('data-spt-i18n-title', key);
    if (value !== undefined) el.setAttribute('data-spt-i18n-value', value);
    translateElement(el);
  }

  function refresh(root) {
    var elements = root.querySelectorAll('[data-spt-i18n], [data-spt-i18n-title]');
    for (var i = 0; i < elements.length; i++) translateElement(elements[i]);
  }

  function applyPreference(value) {
    preference = normalizePreference(value);
    locale = resolveLocale(preference);
    refresh(global.document);
    listeners.forEach(function (listener) { listener(); });
  }

  function init() {
    if (ready) return ready;
    var initialRevision = revision;
    if (storage) {
      api.storage.onChanged.addListener(function (changes, area) {
        if (area === 'sync' && Object.prototype.hasOwnProperty.call(changes, KEY)) {
          revision++;
          applyPreference(changes[KEY].newValue);
        }
      });
    }
    var stored = storage ? storage.get(KEY).catch(function (error) {
      console.warn('[Scrum Points] i18n: storage', error);
      return {};
    }) : Promise.resolve({});
    ready = Promise.all([loadDictionary('en'), loadDictionary('es'), stored]).then(function (results) {
      applyPreference(revision === initialRevision ? results[2][KEY] : preference);
    });
    return ready;
  }

  function setPreference(value) {
    value = normalizePreference(value);
    return init().then(function () {
      if (!storage) throw new Error('Storage unavailable');
      var changes = {};
      changes[KEY] = value;
      var before = revision;
      return storage.set(changes).then(function () {
        if (before === revision) applyPreference(value);
      });
    });
  }

  SPT.i18n = {
    init: init,
    message: message,
    bindText: bindText,
    bindTitle: bindTitle,
    refresh: refresh,
    getLocale: function () { return locale; },
    getPreference: function () { return preference; },
    setPreference: setPreference,
    onChange: function (listener) { listeners.push(listener); }
  };
})(window);
