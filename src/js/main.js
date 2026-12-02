/* Personal site behaviour: language, menu, subjects filter, reveal, active nav.
   No frameworks. DOM is updated with textContent / setAttribute only. */
(function () {
  'use strict';

  /* ---------- constants ---------- */
  var SUPPORTED = ['kk', 'ru', 'en'];
  var DEFAULT_LANG = 'en';
  var BROWSER_LANGS = ['kk', 'ru'];          // browser languages we translate to (besides English)
  var STORAGE_KEY = 'lang';
  var LANG_BUTTON_SELECTOR = '[data-testid^="lang-"]';
  var LANG_BUTTON_PREFIX_LENGTH = 'lang-'.length;
  var NOTICE_TIMEOUT_MS = 6000;              // how long the "language not loaded" notice stays
  var FILTER_MIN_CHARS = 2;                  // shortest accepted filter query
  var WIDE_QUERY = '(min-width: 900px)';     // keep in sync with the desktop breakpoint in styles.css
  var REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
  var REVEAL_OPTIONS = { threshold: 0.05, rootMargin: '0px 0px -5% 0px' };
  var REVEAL_FALLBACK_MS = 1500;             // show everything after this time even if not scrolled to
  var ACTIVE_NAV_OPTIONS = { rootMargin: '-35% 0px -55% 0px', threshold: 0 };

  var FALLBACK = {
    filter_error: 'Please enter at least 2 characters.',
    filter_none: 'No subjects match your search.',
    notice_error: 'The language could not be loaded. The current language is kept.'
  };

  var root = document.documentElement;
  root.classList.add('js');

  var state = { lang: null, dict: null, filterError: false, filterNone: false, token: 0 };
  var el = {};   // frequently used elements, filled in by cacheElements()

  /* ---------- helpers ---------- */

  /* Look up the elements that several features share. */
  function cacheElements() {
    el.notice = document.getElementById('notice');
    el.filterInput = document.getElementById('filter-input');
    el.filterMsg = document.getElementById('filter-msg');
    el.filterNone = document.getElementById('filter-none');
  }

  /* Return the text for a message key in the current language (English fallback). */
  function t(key) {
    if (state.dict && typeof state.dict[key] === 'string') { return state.dict[key]; }
    return FALLBACK[key] || '';
  }

  /* True for the three languages the site offers. */
  function isSupported(lang) {
    return SUPPORTED.indexOf(lang) !== -1;
  }

  /* All language buttons in the header. */
  function langButtons() {
    return document.querySelectorAll(LANG_BUTTON_SELECTOR);
  }

  /* Language code of a button, taken from its data-testid ("lang-kk" → "kk"). */
  function buttonLang(button) {
    return button.getAttribute('data-testid').slice(LANG_BUTTON_PREFIX_LENGTH);
  }

  /* Read the saved language; null if storage is blocked. */
  function readStorage() {
    try { return window.localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
  }

  /* Save the language; silently ignore blocked storage. */
  function writeStorage(lang) {
    try { window.localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* storage may be blocked */ }
  }

  /* True when the visitor asked the OS/browser for reduced motion. */
  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia(REDUCED_MOTION_QUERY).matches);
  }

  /* ---------- (1) language controller ---------- */

  /* Pick the start language: ?lang= → saved choice → browser language → English. */
  function initialLanguage() {
    var fromUrl = null;
    try { fromUrl = new URLSearchParams(window.location.search).get('lang'); } catch (e) { /* ignore */ }
    if (isSupported(fromUrl)) { return fromUrl; }

    var saved = readStorage();
    if (isSupported(saved)) { return saved; }

    var prefs = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || ''];
    for (var i = 0; i < prefs.length; i++) {
      var code = String(prefs[i] || '').toLowerCase().split('-')[0];
      if (BROWSER_LANGS.indexOf(code) !== -1) { return code; }
    }
    return DEFAULT_LANG;
  }

  /* Show a short status message that clears itself. */
  function showNotice(message) {
    if (!el.notice) { return; }
    el.notice.textContent = message;
    window.setTimeout(function () {
      if (el.notice.textContent === message) { el.notice.textContent = ''; }
    }, NOTICE_TIMEOUT_MS);
  }

  /* Write the dictionary into text nodes, attributes, <title> and the meta description. */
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
        var attrKey = pairs[k].slice(idx + 1).trim();
        if (typeof dict[attrKey] === 'string') { attrNodes[j].setAttribute(attr, dict[attrKey]); }
      }
    }

    if (typeof dict.meta_title === 'string') { document.title = dict.meta_title; }
    var meta = document.querySelector('meta[name="description"]');
    if (meta && typeof dict.meta_desc === 'string') { meta.setAttribute('content', dict.meta_desc); }
  }

  /* Mark the active language button with aria-pressed. */
  function updateButtons(lang) {
    var buttons = langButtons();
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].setAttribute('aria-pressed', buttonLang(buttons[i]) === lang ? 'true' : 'false');
    }
  }

  /* Keep ?lang= in the address bar without reloading. */
  function updateUrl(lang) {
    try {
      var url = new URL(window.location.href);
      url.searchParams.set('lang', lang);
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    } catch (e) { /* ignore */ }
  }

  /* Load a dictionary and apply it; a newer request cancels an older one. */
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
        refreshFilter();
        renderFilterMessages();
        if (persist) { writeStorage(lang); }
        updateUrl(lang);
        if (el.notice) { el.notice.textContent = ''; }
      })
      .catch(function () {
        if (token !== state.token) { return; }
        showNotice(t('notice_error'));
      });
  }

  /* Wire the language buttons and load the start language. */
  function initLanguage() {
    var buttons = langButtons();
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener('click', function (event) {
        var code = buttonLang(event.currentTarget);
        if (isSupported(code)) { setLanguage(code, true); }
      });
    }
    setLanguage(initialLanguage(), false);
  }

  /* ---------- (2) mobile menu ---------- */

  /* Menu button toggles the nav; closes on link click, Escape and wide screens. */
  function initMenu() {
    var button = document.querySelector('[data-testid="menu"]');
    var nav = document.getElementById('site-nav');
    if (!button || !nav) { return; }

    function isOpen() { return button.getAttribute('aria-expanded') === 'true'; }

    function setOpen(open) {
      nav.classList.toggle('open', open);
      button.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    button.addEventListener('click', function () { setOpen(!isOpen()); });

    /* Move focus to the heading of the chosen section so keyboard users keep their place. */
    function focusTarget(link) {
      var href = link.getAttribute('href') || '';
      var section = href.charAt(0) === '#' ? document.getElementById(href.slice(1)) : null;
      var heading = section && document.getElementById(section.getAttribute('aria-labelledby'));
      if (!heading) { return; }
      heading.setAttribute('tabindex', '-1');
      heading.addEventListener('blur', function () { heading.removeAttribute('tabindex'); }, { once: true });
      heading.focus({ preventScroll: true });
    }

    nav.addEventListener('click', function (event) {
      var link = event.target.closest('a');
      if (!link) { return; }
      var wasOpen = isOpen();
      setOpen(false);
      if (wasOpen) { focusTarget(link); }
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && isOpen()) {
        setOpen(false);
        button.focus();
      }
    });

    if (window.matchMedia) {
      var wide = window.matchMedia(WIDE_QUERY);
      if (wide.addEventListener) {
        wide.addEventListener('change', function () { if (wide.matches) { setOpen(false); } });
      }
    }
  }

  /* ---------- (3) subjects filter ---------- */

  /* Show or hide the two filter messages in the current language. */
  function renderFilterMessages() {
    if (el.filterMsg) { el.filterMsg.textContent = state.filterError ? t('filter_error') : ''; }
    if (el.filterNone) { el.filterNone.textContent = state.filterNone ? t('filter_none') : ''; }
  }

  /* Set or clear the "query too short" error state and its aria-invalid flag. */
  function setFilterError(hasError) {
    state.filterError = hasError;
    if (hasError) {
      el.filterInput.setAttribute('aria-invalid', 'true');
    } else {
      el.filterInput.removeAttribute('aria-invalid');
    }
  }

  /* Hide subject cards (and empty semester groups) that do not contain the query. */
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

  /* After a language change: re-filter with the current input if it is valid, else show all cards. */
  function refreshFilter() {
    if (!el.filterInput) { return; }
    var value = el.filterInput.value.trim();
    applyFilter(value.length >= FILTER_MIN_CHARS ? value : '');
  }

  /* Validate on submit, filter on success, reset with the clear button. */
  function initFilter() {
    var form = document.getElementById('subject-filter');
    var input = el.filterInput;
    if (!form || !input) { return; }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var value = input.value.trim();
      if (value.length < FILTER_MIN_CHARS) {
        setFilterError(true);
        renderFilterMessages();
        input.focus();
        return;
      }
      setFilterError(false);
      applyFilter(value);
      renderFilterMessages();
    });

    var clear = document.getElementById('filter-clear');
    if (clear) {
      clear.addEventListener('click', function () {
        input.value = '';
        setFilterError(false);
        applyFilter('');
        renderFilterMessages();
        input.focus();
      });
    }
  }

  /* ---------- (4) reveal on scroll ---------- */

  /* Slide sections in once when they scroll into view; skipped for reduced motion. */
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
    }, REVEAL_OPTIONS);
    root.classList.add('reveal-ready');
    items.forEach(function (item) { observer.observe(item); });

    /* Fallback: never leave anything offset (slow devices, jump links, printing). */
    function revealAll() {
      items.forEach(function (item) { item.classList.add('visible'); });
      observer.disconnect();
    }
    window.setTimeout(revealAll, REVEAL_FALLBACK_MS);
    window.addEventListener('beforeprint', revealAll);
  }

  /* ---------- (5) current section in the navigation ---------- */

  /* Highlight the nav link of the section that is in the middle of the screen. */
  function initActiveNav() {
    if (!('IntersectionObserver' in window)) { return; }
    var links = document.querySelectorAll('.site-nav a[href^="#"]');
    var linkById = {};
    links.forEach(function (a) { linkById[a.getAttribute('href').slice(1)] = a; });

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) { return; }
        links.forEach(function (a) { a.removeAttribute('aria-current'); });
        var link = linkById[entry.target.id];
        if (link) { link.setAttribute('aria-current', 'location'); }
      });
    }, ACTIVE_NAV_OPTIONS);

    document.querySelectorAll('main section[id]').forEach(function (section) { observer.observe(section); });
  }

  /* ---------- start ---------- */

  /* Start every feature once the DOM is ready. */
  function start() {
    cacheElements();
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
