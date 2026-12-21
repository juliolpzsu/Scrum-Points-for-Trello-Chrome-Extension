/* Scrum Points for Trello — popup.js */
(function (global) {
  'use strict';

  var i18n = global.SPT.i18n;
  var select = document.getElementById('language');
  var error = document.getElementById('language-error');

  function render() {
    document.documentElement.lang = i18n.getLocale();
    select.value = i18n.getPreference();
  }

  i18n.onChange(render);
  i18n.init().then(function () {
    render();
    select.disabled = false;
  });

  select.addEventListener('change', function () {
    select.disabled = true;
    error.hidden = true;
    i18n.setPreference(select.value).catch(function () {
      error.hidden = false;
    }).finally(function () {
      render();
      select.disabled = false;
    });
  });
})(window);
