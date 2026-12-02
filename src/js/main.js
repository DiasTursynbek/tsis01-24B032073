/* Personal site behaviour: language, menu, subjects filter, reveal, active nav.
   No frameworks. DOM is updated with textContent / setAttribute only. */
(function () {
  'use strict';

  var SUPPORTED = ['kk', 'ru', 'en'];
  var STORAGE_KEY = 'lang';
  var FALLBACK = {
    filter_error: 'Please enter at least 2 characters.',
    filter_none: 'No subjects match your search.',
    notice_error: 'The language could not be loaded. The current language is kept.'
  };

  var root = document.documentElement;
  root.classList.add('js');

  var state = { lang: null, dict: null, filterError: false, filterNone: false, token: 0 };

  /* ---------- helpers ---------- */
  function t(key) {
    if (state.dict && typeof state.dict[key] === 'string') { return state.dict[key]; }
    return FALLBACK[key] || '';
  }

  function isSupported(lang) {
    return SUPPORTED.indexOf(lang) !== -1;
  }

  function readStorage() {
    try { return window.localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
  }

  function writeStorage(lang) {
    try { window.localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* storage may be blocked */ }
  }

  function initialLanguage() {
    var fromUrl = null;
    try { fromUrl = new URLSearchParams(window.location.search).get('lang'); } catch (e) { /* ignore */ }
    if (isSupported(fromUrl)) { return fromUrl; }

    var saved = readStorage();
    if (isSupported(saved)) { return saved; }

    var prefs = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || ''];
    for (var i = 0; i < prefs.length; i++) {
      var code = String(prefs[i] || '').toLowerCase().split('-')[0];
      if (code === 'kk' || code === 'ru') { return code; }
    }
    return 'en';
  }

  /* ---------- (1) language controller ---------- */
  var notice = document.getElementById('notice');

  function showNotice(message) {
    if (!notice) { return; }
    notice.textContent = message;
    window.setTimeout(function () {
      if (notice.textContent === message) { notice.textContent = ''; }
    }, 6000);
  }

  function applyDictionary(dict) {
    var nodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      var key = nodes[i].getAttribute('data-i18n');
      if (typeof dict[key] === 'string') { nodes[i].textContent = dict[key]; }
    }

    var attrNodes = document.querySelectorAll('[data-i18n-attr]');
    for (var j = 0; j < attrNodes.length; j++) {
      var pairs = attrNodes[j].getAttribute('data-i18n-attr').split(';');
      for (var k = 0; k < pairs.length; k++) {
        var idx = pairs[k].indexOf(':');
        if (idx < 1) { continue; }
        var attr = pairs[k].slice(0, idx).trim();
        var akey = pairs[k].slice(idx + 1).trim();
        if (typeof dict[akey] === 'string') { attrNodes[j].setAttribute(attr, dict[akey]); }
      }
    }

    if (typeof dict.meta_title === 'string') { document.title = dict.meta_title; }
    var meta = document.querySelector('meta[name="description"]');
    if (meta && typeof dict.meta_desc === 'string') { meta.setAttribute('content', dict.meta_desc); }
  }

  function updateButtons(lang) {
    var buttons = document.querySelectorAll('[data-testid^="lang-"]');
    for (var i = 0; i < buttons.length; i++) {
      var code = buttons[i].getAttribute('data-testid').slice(5);
      buttons[i].setAttribute('aria-pressed', code === lang ? 'true' : 'false');
    }
  }

  function updateUrl(lang) {
    try {
      var url = new URL(window.location.href);
      url.searchParams.set('lang', lang);
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    } catch (e) { /* ignore */ }
  }

  function setLanguage(lang, persist) {
    var token = ++state.token;
    return fetch('i18n/' + lang + '.json', { headers: { Accept: 'application/json' } })
      .then(function (response) {
        if (!response.ok) { throw new Error('HTTP ' + response.status); }
        return response.json();
      })
      .then(function (dict) {
        if (token !== state.token) { return; }
        state.lang = lang;
        state.dict = dict;
        root.lang = lang;
        applyDictionary(dict);
        updateButtons(lang);
        renderFilterMessages();
        if (persist) { writeStorage(lang); }
        updateUrl(lang);
        if (notice) { notice.textContent = ''; }
      })
      .catch(function () {
        if (token !== state.token) { return; }
        showNotice(t('notice_error'));
      });
  }

  function initLanguage() {
    var buttons = document.querySelectorAll('[data-testid^="lang-"]');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener('click', function (event) {
        var code = event.currentTarget.getAttribute('data-testid').slice(5);
        if (isSupported(code)) { setLanguage(code, true); }
      });
    }
    setLanguage(initialLanguage(), false);
  }

  /* ---------- (2) mobile menu ---------- */
  function initMenu() {
    var button = document.querySelector('[data-testid="menu"]');
    var nav = document.getElementById('site-nav');
    if (!button || !nav) { return; }

    function setOpen(open) {
      nav.classList.toggle('open', open);
      button.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    button.addEventListener('click', function () {
      setOpen(button.getAttribute('aria-expanded') !== 'true');
    });

    nav.addEventListener('click', function (event) {
      if (event.target.closest && event.target.closest('a')) { setOpen(false); }
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        button.focus();
      }
    });

    if (window.matchMedia) {
      var wide = window.matchMedia('(min-width: 900px)');
      var onChange = function () { if (wide.matches) { setOpen(false); } };
      if (wide.addEventListener) { wide.addEventListener('change', onChange); }
    }
  }

  /* ---------- (3) subjects filter ---------- */
  var filterForm = document.getElementById('subject-filter');
  var filterInput = document.getElementById('filter-input');
  var filterMsg = document.getElementById('filter-msg');
  var filterNone = document.getElementById('filter-none');

  function renderFilterMessages() {
    if (filterMsg) { filterMsg.textContent = state.filterError ? t('filter_error') : ''; }
    if (filterNone) { filterNone.textContent = state.filterNone ? t('filter_none') : ''; }
  }

  function applyFilter(query) {
    var cards = document.querySelectorAll('[data-subject]');
    var q = query.toLocaleLowerCase();
    var visible = 0;
    for (var i = 0; i < cards.length; i++) {
      var match = q === '' || cards[i].textContent.toLocaleLowerCase().indexOf(q) !== -1;
      cards[i].hidden = !match;
      if (match) { visible++; }
    }
    var groups = document.querySelectorAll('[data-group]');
    for (var g = 0; g < groups.length; g++) {
      groups[g].hidden = groups[g].querySelectorAll('[data-subject]:not([hidden])').length === 0;
    }
    state.filterNone = q !== '' && visible === 0;
  }

  function initFilter() {
    if (!filterForm || !filterInput) { return; }

    filterForm.addEventListener('submit', function (event) {
      event.preventDefault();
      var value = filterInput.value.trim();
      if (value.length < 2) {
        state.filterError = true;
        filterInput.setAttribute('aria-invalid', 'true');
        renderFilterMessages();
        filterInput.focus();
        return;
      }
      state.filterError = false;
      filterInput.removeAttribute('aria-invalid');
      applyFilter(value);
      renderFilterMessages();
    });

    var clear = document.getElementById('filter-clear');
    if (clear) {
      clear.addEventListener('click', function () {
        filterInput.value = '';
        filterInput.removeAttribute('aria-invalid');
        state.filterError = false;
        applyFilter('');
        renderFilterMessages();
        filterInput.focus();
      });
    }
  }

  /* ---------- (4) reveal on scroll + (5) current section ---------- */
  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function initReveal() {
    if (prefersReducedMotion() || !('IntersectionObserver' in window)) { return; }
    var items = document.querySelectorAll('.reveal');
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.05, rootMargin: '0px 0px -5% 0px' });
    root.classList.add('reveal-ready');
    items.forEach(function (el) { observer.observe(el); });

    /* Fallback: never leave anything offset (slow devices, jump links, printing). */
    function revealAll() {
      items.forEach(function (el) { el.classList.add('visible'); });
      observer.disconnect();
    }
    window.setTimeout(revealAll, 1500);
    window.addEventListener('beforeprint', revealAll);
  }

  function initActiveNav() {
    if (!('IntersectionObserver' in window)) { return; }
    var links = document.querySelectorAll('.site-nav a[href^="#"]');
    var byId = {};
    links.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) { return; }
        links.forEach(function (a) { a.removeAttribute('aria-current'); });
        var link = byId[entry.target.id];
        if (link) { link.setAttribute('aria-current', 'location'); }
      });
    }, { rootMargin: '-35% 0px -55% 0px', threshold: 0 });

    document.querySelectorAll('main section[id]').forEach(function (s) { observer.observe(s); });
  }

  /* ---------- start ---------- */
  function start() {
    initMenu();
    initFilter();
    initReveal();
    initActiveNav();
    initLanguage();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
