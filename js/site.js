// Shared page chrome: the colour theme and the navbar.
//
// Loaded synchronously in every page's <head>, before the stylesheet has a
// chance to paint, so the saved theme is on <html> from the very first frame
// (no flash of the light theme on a Night page). The navbar wiring waits for
// the DOM.
//
// Themes: 'light', 'dark' (shown as "Night") or 'auto' (follow the system),
// saved per device as localStorage.sb_theme. Bootstrap reads the result from
// <html data-bs-theme="light|dark">.
(function () {
  const KEY = 'sb_theme';
  const THEMES = ['light', 'dark', 'auto'];
  const darkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function storedTheme() {
    try {
      const v = localStorage.getItem(KEY);
      if (THEMES.includes(v)) return v;
    } catch (e) { /* storage blocked: fall through to the default */ }
    // A first visit (nothing saved) follows the device's setting, as QB
    // Reader does: Night on a device set to dark mode. The theme menu shows
    // Auto until Light or Night is picked. (Light every time from November 7
    // to November 26, 2026.)
    return 'auto';
  }
  function resolved(theme) {
    if (theme === 'auto') return darkQuery && darkQuery.matches ? 'dark' : 'light';
    return theme;
  }
  function apply(theme) {
    const t = resolved(theme);
    document.documentElement.setAttribute('data-bs-theme', t);
    // The browser's bar colour (phones) follows the page's theme, not the
    // device's: the theme-color tags lose their media query and take the
    // navbar colour of the theme in use.
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
      m.removeAttribute('media');
      m.setAttribute('content', t === 'dark' ? '#333333' : '#dfebfb');
    });
  }

  apply(storedTheme());
  // Again once the page is parsed: the theme-color tags come after this script.
  document.addEventListener('DOMContentLoaded', () => apply(storedTheme()));
  if (darkQuery) {
    const onChange = () => { if (storedTheme() === 'auto') apply('auto'); };
    if (darkQuery.addEventListener) darkQuery.addEventListener('change', onChange);
    else if (darkQuery.addListener) darkQuery.addListener(onChange);
  }

  const ICONS = {
    light: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M8 0a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-1 0v-2A.5.5 0 0 1 8 0m0 13a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-1 0v-2A.5.5 0 0 1 8 13m8-5a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1 0-1h2a.5.5 0 0 1 .5.5M3 8a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1 0-1h2A.5.5 0 0 1 3 8m10.657-5.657a.5.5 0 0 1 0 .707l-1.414 1.415a.5.5 0 1 1-.707-.708l1.414-1.414a.5.5 0 0 1 .707 0m-9.193 9.193a.5.5 0 0 1 0 .707L3.05 13.657a.5.5 0 0 1-.707-.707l1.414-1.414a.5.5 0 0 1 .707 0m9.193 2.121a.5.5 0 0 1-.707 0l-1.414-1.414a.5.5 0 0 1 .707-.707l1.414 1.414a.5.5 0 0 1 0 .707M4.464 4.465a.5.5 0 0 1-.707 0L2.343 3.05a.5.5 0 1 1 .707-.707l1.414 1.414a.5.5 0 0 1 0 .708"/></svg>',
    dark: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M6 .278a.77.77 0 0 1 .08.858 7.2 7.2 0 0 0-.878 3.46c0 4.021 3.278 7.277 7.318 7.277q.792-.001 1.533-.16a.79.79 0 0 1 .81.316.73.73 0 0 1-.031.893A8.35 8.35 0 0 1 8.344 16C3.734 16 0 12.286 0 7.71 0 4.266 2.114 1.312 5.124.06A.75.75 0 0 1 6 .278"/><path d="M10.794 3.148a.217.217 0 0 1 .412 0l.387 1.162c.173.518.579.924 1.097 1.097l1.162.387a.217.217 0 0 1 0 .412l-1.162.387a1.73 1.73 0 0 0-1.097 1.097l-.387 1.162a.217.217 0 0 1-.412 0l-.387-1.162A1.73 1.73 0 0 0 9.31 6.593l-1.162-.387a.217.217 0 0 1 0-.412l1.162-.387a1.73 1.73 0 0 0 1.097-1.097zM13.863.099a.145.145 0 0 1 .274 0l.258.774c.115.346.386.617.732.732l.774.258a.145.145 0 0 1 0 .274l-.774.258a1.16 1.16 0 0 0-.732.732l-.258.774a.145.145 0 0 1-.274 0l-.258-.774a1.16 1.16 0 0 0-.732-.732l-.774-.258a.145.145 0 0 1 0-.274l.774-.258c.346-.115.617-.386.732-.732z"/></svg>',
    auto: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 15A7 7 0 1 0 8 1zm0 1A8 8 0 1 1 8 0a8 8 0 0 1 0 16"/></svg>',
  };

  // Small inline icons other scripts can reuse (no icon font needed).
  window.SBIcons = {
    gear: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 4.754a3.246 3.246 0 1 0 0 6.492 3.246 3.246 0 0 0 0-6.492M5.754 8a2.246 2.246 0 1 1 4.492 0 2.246 2.246 0 0 1-4.492 0"/><path d="M9.796 1.343c-.527-1.79-3.065-1.79-3.592 0l-.094.319a.873.873 0 0 1-1.255.52l-.292-.16c-1.64-.892-3.433.902-2.54 2.541l.159.292a.873.873 0 0 1-.52 1.255l-.319.094c-1.79.527-1.79 3.065 0 3.592l.319.094a.873.873 0 0 1 .52 1.255l-.16.292c-.892 1.64.901 3.434 2.541 2.54l.292-.159a.873.873 0 0 1 1.255.52l.094.319c.527 1.79 3.065 1.79 3.592 0l.094-.319a.873.873 0 0 1 1.255-.52l.292.16c1.64.893 3.434-.902 2.54-2.541l-.159-.292a.873.873 0 0 1 .52-1.255l.319-.094c1.79-.527 1.79-3.065 0-3.592l-.319-.094a.873.873 0 0 1-.52-1.255l.16-.292c.893-1.64-.902-3.433-2.541-2.54l-.292.159a.873.873 0 0 1-1.255-.52zm-2.633.283c.246-.835 1.428-.835 1.674 0l.094.319a1.873 1.873 0 0 0 2.693 1.115l.291-.16c.764-.415 1.6.42 1.184 1.185l-.159.292a1.873 1.873 0 0 0 1.116 2.692l.318.094c.835.246.835 1.428 0 1.674l-.319.094a1.873 1.873 0 0 0-1.115 2.693l.16.291c.415.764-.42 1.6-1.185 1.184l-.291-.159a1.873 1.873 0 0 0-2.693 1.116l-.094.318c-.246.835-1.428.835-1.674 0l-.094-.319a1.873 1.873 0 0 0-2.692-1.115l-.292.16c-.764.415-1.6-.42-1.184-1.185l.159-.291A1.873 1.873 0 0 0 1.945 8.93l-.319-.094c-.835-.246-.835-1.428 0-1.674l.319-.094A1.873 1.873 0 0 0 3.06 4.377l-.16-.292c-.415-.764.42-1.6 1.185-1.184l.292.159a1.873 1.873 0 0 0 2.692-1.115z"/></svg>',
    pause: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M5.5 3.5A1.5 1.5 0 0 1 7 5v6a1.5 1.5 0 0 1-3 0V5a1.5 1.5 0 0 1 1.5-1.5m5 0A1.5 1.5 0 0 1 12 5v6a1.5 1.5 0 0 1-3 0V5a1.5 1.5 0 0 1 1.5-1.5"/></svg>',
    // Bootstrap Icons' star and star-fill, as QB Reader's star buttons use.
    star: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" class="bi bi-star"><path d="M2.866 14.85c-.078.444.36.791.746.593l4.39-2.256 4.389 2.256c.386.198.824-.149.746-.592l-.83-4.73 3.522-3.356c.33-.314.16-.888-.282-.95l-4.898-.696L8.465.792a.513.513 0 0 0-.927 0L5.354 5.12l-4.898.696c-.441.062-.612.636-.283.95l3.523 3.356-.83 4.73zm4.905-2.767-3.686 1.894.694-3.957a.56.56 0 0 0-.163-.505L1.71 6.745l4.052-.576a.53.53 0 0 0 .393-.288L8 2.223l1.847 3.658a.53.53 0 0 0 .393.288l4.052.575-2.906 2.77a.56.56 0 0 0-.163.506l.694 3.957-3.686-1.894a.5.5 0 0 0-.461 0z"/></svg>',
    starFill: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" class="bi bi-star-fill"><path d="M3.612 15.443c-.386.198-.824-.149-.746-.592l.83-4.73L.173 6.765c-.329-.314-.158-.888.283-.95l4.898-.696L7.538.792c.197-.39.73-.39.927 0l2.184 4.327 4.898.696c.441.062.612.636.282.95l-3.522 3.356.83 4.73c.078.443-.36.79-.746.592L8 13.187l-4.389 2.256z"/></svg>',
    play: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="m11.596 8.697-6.363 3.692c-.54.313-1.233-.066-1.233-.697V4.308c0-.63.692-1.01 1.233-.696l6.363 3.692a.802.802 0 0 1 0 1.393"/></svg>',
  };

  // (A menu with its own way of closing, a checklist's, sets _sbClose.)
  function closeDropdown(menu) {
    if (typeof menu._sbClose === 'function') { menu._sbClose(); return; }
    menu.classList.remove('show');
    const toggle = menu.parentElement && menu.parentElement.querySelector('[data-sb-dropdown]');
    if (toggle) { toggle.setAttribute('aria-expanded', 'false'); toggle.classList.remove('show'); }
  }
  function closeAllDropdowns(except) {
    document.querySelectorAll('.dropdown-menu.show').forEach((menu) => {
      if (except && menu === except) return;
      closeDropdown(menu);
    });
  }

  function markTheme(theme) {
    document.querySelectorAll('[data-sb-theme-value]').forEach((btn) => {
      const on = btn.getAttribute('data-sb-theme-value') === theme;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      // A check mark beside the chosen theme, as on QB Reader.
      const check = btn.querySelector('.theme-check');
      if (check) check.classList.toggle('d-none', !on);
    });
    const active = document.querySelector('.theme-icon-active');
    if (active) active.innerHTML = ICONS[theme] || ICONS.auto;
  }

  // A toggle with data-sb-dropdown opens the .dropdown-menu beside it; a
  // click elsewhere or Esc closes it. From the keyboard, as with Bootstrap's
  // script (December 16, 2026): ↓ and ↑ open it and step through its items
  // (from the toggle, ↓ goes to the first and ↑ to the last), and Esc closes
  // it and puts focus back on the toggle.
  function wireDropdown(toggle) {
    const menu = toggle.parentElement.querySelector('.dropdown-menu');
    if (!menu || toggle.dataset.sbWired) return;
    toggle.dataset.sbWired = '1';
    toggle.setAttribute('aria-expanded', 'false');
    const setOpen = (open) => {
      closeAllDropdowns(menu);
      menu.classList.toggle('show', open);
      // The open menu's toggle is marked too, as Bootstrap's script does, so
      // a navbar toggle (Database, the theme button) shows in full black, or
      // full white in Night, while its menu is open, as on QB Reader (since
      // December 17, 2026; for part of December 20 it didn't, after the
      // owner's "they should stay fully dark" was misread as undoing it),
      // and a player's Votekick arrow is outlined while its menu is open.
      toggle.classList.toggle('show', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    toggle.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      setOpen(!menu.classList.contains('show'));
    });
    toggle.parentElement.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape' && menu.classList.contains('show')) {
        e.preventDefault();
        setOpen(false);
        toggle.focus();
        return;
      }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      if (e.target.matches('input, textarea, select')) return;
      e.preventDefault();
      // (The arrows move through the menu only, not the page.)
      e.stopPropagation();
      if (!menu.classList.contains('show')) setOpen(true);
      const items = [...menu.querySelectorAll('.dropdown-item')].filter((x) => !x.disabled && !x.classList.contains('disabled') && x.getClientRects().length);
      if (!items.length) return;
      const down = e.key === 'ArrowDown';
      const i = items.indexOf(e.target.closest('.dropdown-item'));
      const next = i < 0 ? items[down ? 0 : items.length - 1] : items[Math.max(0, Math.min(items.length - 1, i + (down ? 1 : -1)))];
      next.focus();
    });
  }

  // Applies and saves a theme chosen elsewhere (an account's settings).
  function setTheme(theme) {
    if (!THEMES.includes(theme)) return;
    try { localStorage.setItem(KEY, theme); } catch (e) { /* not saved */ }
    apply(theme);
    markTheme(theme);
  }
  // Bootstrap modals without Bootstrap's JS: show/hide with a backdrop;
  // Esc, the close buttons ([data-sb-dismiss]) and a click outside the
  // dialog close it.
  let openModalEl = null;
  let backdrop = null;
  // While a dialog is open the page behind it doesn't scroll, as with
  // Bootstrap's own script (December 16, 2026; it scrolled before). The
  // scrollbar's width is made up with padding, on the page and on bars
  // fixed to the screen's edges, so nothing shifts sideways. The play
  // pages' button bar (`position-fixed bottom-0`) is one of them: left out
  // until December 17, 2026, it widened and the Buzz button at its right
  // end moved sideways whenever a dialog opened.
  const FIXED_SEL = '.fixed-top, .fixed-bottom, .sticky-top, .position-fixed';
  // (Counted: a figure opened full size over a dialog locks it again.)
  let scrollLocked = null;
  let scrollLocks = 0;
  function lockScroll() {
    if (scrollLocks++) return;
    const bar = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
    const els = [document.body, ...document.querySelectorAll(FIXED_SEL)];
    scrollLocked = els.map((x) => [x, x.style.paddingRight]);
    document.body.dataset.sbOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (bar) els.forEach((x) => { x.style.paddingRight = `${(parseFloat(getComputedStyle(x).paddingRight) || 0) + bar}px`; });
  }
  function unlockScroll() {
    if (!scrollLocks || --scrollLocks || !scrollLocked) return;
    scrollLocked.forEach(([x, pad]) => { x.style.paddingRight = pad; });
    scrollLocked = null;
    document.body.style.overflow = document.body.dataset.sbOverflow || '';
    delete document.body.dataset.sbOverflow;
  }
  // Dialogs fade in while they slide down a little, and fade out again, as
  // with Bootstrap's script on QB Reader (the .fade rules in Bootstrap's
  // stylesheet; December 16, 2026: they appeared and went at once before).
  // With reduced motion asked for, the stylesheet turns the motion off and
  // they come and go at once.
  const MODAL_FADE_MS = 300;
  function reducedMotion() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  // When a dialog closes, focus goes back to whatever had it before it
  // opened (the Report link, the answer box), as with Bootstrap; a dialog
  // that replaces another hands on the first one's.
  let returnFocusTo = null;
  function hide(el, replacing) {
    el = el || openModalEl;
    // Only the dialog that's open: a late close of one already replaced
    // mustn't take the open one's backdrop away.
    if (!el || el !== openModalEl) return;
    openModalEl = null;
    el.classList.remove('show');
    el.setAttribute('aria-hidden', 'true');
    el.removeAttribute('aria-modal');
    // (Not in the way of a click while it fades.)
    el.style.pointerEvents = 'none';
    const bd = backdrop;
    backdrop = null;
    if (bd) bd.classList.remove('show');
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      clearTimeout(el._sbHideTimer);
      el._sbHideTimer = null;
      el._sbFinishHide = null;
      if (el !== openModalEl) { el.style.display = 'none'; el.style.pointerEvents = ''; }
      if (bd) bd.remove();
      if (!openModalEl) document.body.classList.remove('modal-open');
      unlockScroll();
    };
    el._sbFinishHide = finish;
    if (reducedMotion()) finish(); else el._sbHideTimer = setTimeout(finish, MODAL_FADE_MS);
    if (!replacing) {
      const to = returnFocusTo;
      returnFocusTo = null;
      const here = document.activeElement;
      // (Unless something else has been focused on purpose meanwhile.)
      if (to && to !== document.body && to.isConnected && typeof to.focus === 'function' && (!here || here === document.body || el.contains(here))) to.focus({ preventScroll: true });
    }
    el.dispatchEvent(new CustomEvent('sb-modal-hidden'));
  }
  function hideModal(el) { hide(el, false); }
  function showModal(el) {
    if (openModalEl) hide(openModalEl, true);
    else returnFocusTo = document.activeElement;
    // Shown again while still fading out: that fade ends here.
    if (el._sbFinishHide) el._sbFinishHide();
    backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop fade';
    document.body.appendChild(backdrop);
    el.classList.add('fade');
    el.style.display = 'block';
    el.style.pointerEvents = '';
    el.removeAttribute('aria-hidden');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('role', 'dialog');
    document.body.classList.add('modal-open');
    lockScroll();
    openModalEl = el;
    void el.offsetHeight; // (so the fade starts from hidden)
    el.classList.add('show');
    backdrop.classList.add('show');
    if (!el.dataset.sbModalWired) {
      el.dataset.sbModalWired = '1';
      el.addEventListener('click', (e) => {
        // (A [data-sb-static] dialog closes only by its own buttons.)
        if (e.target === el && el.hasAttribute('data-sb-static')) bump(el);
        else if (e.target === el || e.target.closest('[data-sb-dismiss]')) hideModal(el);
      });
    }
    // As Bootstrap (and QB Reader) do: focus the dialog itself, not its
    // first button, so the close × doesn't open with a focus ring.
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  }
  // A dialog only its own buttons close (an alert) grows a little and back
  // when clicked outside or sent Esc, to say it's still waiting, as with
  // Bootstrap's script (.modal-static in Bootstrap's stylesheet; December
  // 16, 2026: nothing happened before). Not with reduced motion.
  function bump(el) {
    if (reducedMotion() || el.classList.contains('modal-static')) return;
    el.classList.add('modal-static');
    setTimeout(() => el.classList.remove('modal-static'), MODAL_FADE_MS);
  }
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !openModalEl) return;
    e.stopPropagation();
    if (openModalEl.hasAttribute('data-sb-static')) bump(openModalEl); else hideModal(openModalEl);
  }, true);
  // Tab stays inside an open dialog, as with Bootstrap: focus that leaves it
  // goes back to its first control (its last, going backwards with
  // Shift+Tab). Until December 16, 2026 Tab went on to the page behind it.
  const FOCUSABLE = 'a[href], button, input, textarea, select, details, [tabindex], [contenteditable="true"]';
  function focusables(root) {
    return [...root.querySelectorAll(FOCUSABLE)].filter((x) => !x.disabled && !x.matches('[tabindex^="-"]') && x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden');
  }
  let tabbingBack = false;
  // Safari on a Mac skips buttons on Tab, so from one button of a dialog it
  // left for the page behind, or for nothing: focus then goes to the control
  // that comes next in the dialog (December 26, 2026).
  let tabTo = null;
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    tabbingBack = e.shiftKey;
    // Past the last control (or, with Shift+Tab, before the first) Tab goes
    // round to the other end here. Left to the browser, Firefox moved on to
    // the page behind whatever focusin said below (December 22, 2026).
    const m = openModalEl;
    if (!m || e.ctrlKey || e.altKey || e.metaKey) return;
    const at = document.activeElement;
    if (at && at.closest && at.closest('#sbLightbox')) return;
    const items = focusables(m);
    const end = tabbingBack ? items[0] : items[items.length - 1];
    if (m.contains(at) && items.length && at !== end && !(tabbingBack && at === m)) {
      const next = tabTo = items[items.indexOf(at) + (tabbingBack ? -1 : 1)] || items[0];
      setTimeout(() => {
        if (tabTo === next) tabTo = null;
        if (openModalEl === m && !m.contains(document.activeElement) && !document.getElementById('sbLightbox')) next.focus({ preventScroll: true });
      }, 0);
      return;
    }
    e.preventDefault();
    (!items.length ? m : (tabbingBack ? items[items.length - 1] : items[0])).focus({ preventScroll: true });
  }, true);
  document.addEventListener('focusin', (e) => {
    const m = openModalEl;
    if (!m || m.contains(e.target)) return;
    // (A figure opened full size over the dialog keeps its own focus.)
    if (e.target.closest && e.target.closest('#sbLightbox')) return;
    const items = focusables(m);
    const to = !items.length ? m : tabTo || (tabbingBack ? items[items.length - 1] : items[0]);
    to.focus({ preventScroll: true });
  });

  // A message in a dialog on the page, as QB Reader's alert modal: centred,
  // the text and an OK button, closed only by OK (or Enter / Space on it;
  // not Esc or a click outside). Unlike window.alert it doesn't freeze the
  // page. onClose runs when it's dismissed.
  let alertEl = null;
  function showAlert(text, onClose) {
    if (!alertEl) {
      alertEl = document.createElement('div');
      alertEl.className = 'modal';
      alertEl.id = 'alert-modal';
      alertEl.tabIndex = -1;
      alertEl.setAttribute('data-sb-static', '');
      alertEl.setAttribute('aria-labelledby', 'alert-modal-text');
      alertEl.innerHTML = '<div class="modal-dialog modal-dialog-centered"><div class="modal-content">'
        + '<div class="modal-body"><p id="alert-modal-text" class="mb-0"></p></div>'
        + '<div class="modal-footer"><button class="btn btn-primary" id="alert-modal-close" data-sb-dismiss type="button">OK</button></div>'
        + '</div></div>';
      document.body.appendChild(alertEl);
    }
    // Shown first: an alert already open closes then (with its own onClose),
    // and only after that does this one's onClose start listening.
    showModal(alertEl);
    alertEl.querySelector('#alert-modal-text').textContent = text;
    if (onClose) alertEl.addEventListener('sb-modal-hidden', () => onClose(), { once: true });
    alertEl.querySelector('#alert-modal-close').focus({ preventScroll: true });
  }

  // A question in a dialog on the page, in place of window.confirm: the
  // text, Cancel, and a button named for what it does. Resolves true when
  // that button is pressed, false for Cancel, Esc or a click outside.
  // opts: { title, ok (the button's label; "OK"), danger (a red button) }
  let confirmEl = null;
  function showConfirm(text, opts) {
    opts = opts || {};
    if (!confirmEl) {
      confirmEl = document.createElement('div');
      confirmEl.className = 'modal';
      confirmEl.id = 'confirm-modal';
      confirmEl.tabIndex = -1;
      confirmEl.setAttribute('aria-labelledby', 'confirm-modal-title');
      confirmEl.innerHTML = '<div class="modal-dialog modal-dialog-centered"><div class="modal-content">'
        + '<div class="modal-header"><h5 class="modal-title" id="confirm-modal-title"></h5>'
        + '<button type="button" class="btn-close" data-sb-dismiss aria-label="Close"></button></div>'
        + '<div class="modal-body"><p id="confirm-modal-text" class="mb-0"></p></div>'
        + '<div class="modal-footer"><button class="btn btn-secondary" id="confirm-modal-cancel" data-sb-dismiss type="button">Cancel</button>'
        + '<button class="btn" id="confirm-modal-ok" type="button"></button></div>'
        + '</div></div>';
      document.body.appendChild(confirmEl);
    }
    // Shown first: a question already open is answered "no" then, before
    // this one's buttons and answer are wired.
    showModal(confirmEl);
    confirmEl.querySelector('#confirm-modal-title').textContent = opts.title || 'Are you sure?';
    confirmEl.querySelector('#confirm-modal-text').textContent = text;
    const ok = confirmEl.querySelector('#confirm-modal-ok');
    ok.textContent = opts.ok || 'OK';
    ok.className = 'btn ' + (opts.danger ? 'btn-danger' : 'btn-primary');
    return new Promise((resolve) => {
      let yes = false;
      ok.onclick = () => { yes = true; hideModal(confirmEl); };
      confirmEl.addEventListener('sb-modal-hidden', () => resolve(yes), { once: true });
    });
  }

  window.SBSite = { wireDropdown, setTheme, showModal, hideModal, modalOpen: () => !!openModalEl, lockScroll, unlockScroll, alert: showAlert, confirm: showConfirm };

  // The service worker (sw.js, beside the pages) keeps the question bank and
  // the site's files cached for repeat visits; see sw.js. It sits next to
  // js/, so its address comes from this script's own.
  // Once it's running, it's asked to save every page for offline use; it
  // does that only on the first visit and after a deploy (sw.js).
  const siteScript = document.currentScript && document.currentScript.src;
  const worker = siteScript && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost');
  const saveForOffline = (fresh) => {
    if (!worker || navigator.onLine === false) return;
    navigator.serviceWorker.ready.then((reg) => {
      if (reg.active) reg.active.postMessage({ type: 'sb-save-offline', fresh: !!fresh, version: (document.querySelector('meta[name="sb-version"]') || {}).content || '' });
    }).catch(() => {});
  };
  if (worker) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register(new URL('../sw.js', siteScript).href, { scope: new URL('../', siteScript).href }).catch(() => {});
      saveForOffline();
    });
  }

  // Updates after a redeploy. Each deploy writes version.json and stamps
  // its commit into every page (<meta name="sb-version">; see
  // tools/stamp-version.js). When the two differ, this page is older than
  // the site. Nothing is shown and the page is never reloaded for you: it
  // carries on as it is, and the new version arrives when you refresh or
  // next open the site. The one thing done meanwhile is fetching the new
  // service worker, so that refresh gets the new files and not cached old
  // ones. Checked on load, when the tab comes back into view, and every
  // five minutes. Pages without the meta tag (a local copy) never check.
  const pageVersion = (document.querySelector('meta[name="sb-version"]') || {}).content;
  if (siteScript && pageVersion && window.fetch) {
    const versionUrl = new URL('../version.json', siteScript).href;
    let seen = pageVersion;
    const check = async () => {
      try {
        const res = await fetch(versionUrl, { cache: 'no-store' });
        if (!res.ok) return;
        const v = String((await res.json()).version || '');
        if (!v || v === seen) return;
        seen = v;
        if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
          navigator.serviceWorker.getRegistration().then((r) => r && r.update()).catch(() => {});
        }
        // And the new pages are saved for offline use now, not on the next visit.
        saveForOffline(true);
      } catch (e) { /* offline: try again later */ }
    };
    window.addEventListener('load', check);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
    setInterval(check, 5 * 60 * 1000);
  }

  function wireNavbar() {
    document.querySelectorAll('[data-sb-dropdown]').forEach(wireDropdown);
    document.addEventListener('click', (e) => {
      if (e.target.closest('.dropdown-menu')) return;
      // A checklist dropdown (SBData.enhanceMultiSelect) opens its own menu
      // on this click; leave that one open.
      const own = e.target.closest('.dropdown-checklist');
      closeAllDropdowns(own ? own.querySelector('.dropdown-menu') : null);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeAllDropdowns();
    });
    // A menu closes when focus moves out of it and its toggle (Tab past its
    // last item), as with Bootstrap's script (December 16, 2026; it stayed
    // open before).
    document.addEventListener('focusin', (e) => {
      document.querySelectorAll('.dropdown-menu.show').forEach((menu) => {
        if (menu.parentElement && !menu.parentElement.contains(e.target)) closeDropdown(menu);
      });
    });

    // Collapsed (phone-width) navbar. It slides open and shut, as with
    // Bootstrap's script on QB Reader (December 16, 2026; it snapped open
    // before), at once when reduced motion is asked for.
    const toggler = document.querySelector('[data-sb-collapse]');
    if (toggler) {
      const target = document.getElementById(toggler.getAttribute('data-sb-collapse'));
      let open = target.classList.contains('show');
      let timer = null;
      toggler.addEventListener('click', () => {
        open = !open;
        toggler.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (timer) { clearTimeout(timer); timer = null; }
        const finish = () => {
          timer = null;
          target.classList.remove('collapsing');
          target.classList.add('collapse');
          target.classList.toggle('show', open);
          target.style.height = '';
        };
        if (reducedMotion()) { finish(); return; }
        // Measured as it is now, mid-slide included.
        const from = target.getBoundingClientRect().height;
        target.classList.remove('collapse', 'show');
        target.classList.add('collapsing');
        target.style.height = from + 'px';
        void target.offsetHeight;
        target.style.height = open ? target.scrollHeight + 'px' : '0px';
        timer = setTimeout(finish, 350);
      });
    }

    // Theme menu.
    document.querySelectorAll('[data-sb-theme-value]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const theme = btn.getAttribute('data-sb-theme-value');
        try { localStorage.setItem(KEY, theme); } catch (e) { /* not saved */ }
        apply(theme);
        markTheme(theme);
        closeAllDropdowns();
      });
    });
    markTheme(storedTheme());

    // Highlight the link for the current page (and its dropdown parent).
    // Pages are linked without ".html" ("solo", "./" for the home page);
    // either form of the address counts.
    // A folder's address ("frequency-list/") counts as the folder's name, not
    // the home page: until December 13, 2026 it read as the home page, so
    // Database lit up there.
    const bare = (p) => {
      const path = (p || '').split(/[?#]/)[0];
      const parts = path.split('/');
      let last = parts.pop();
      if (last === '' && parts.length && /[^/.]/.test(parts[parts.length - 1])) last = parts.pop();
      last = last.toLowerCase().replace(/\.html$/, '');
      return last === '' || last === '.' || last === 'index' ? 'index' : last;
    };
    let page = bare(location.pathname);
    // A set's and a packet's pages belong to the Set List, the static
    // copies (/sets/<slug>/, /sets/<slug>/<n>) too.
    if (page === 'set' || page === 'packet' || /\/sets\/[^/]+\//.test(location.pathname)) page = 'set-list';
    // Each subject's frequency list belongs to Frequency List.
    if (/\/frequency-list\//.test(location.pathname)) page = 'frequency-list';
    document.querySelectorAll('#navbar-navigation a[href]').forEach((link) => {
      if (bare(link.getAttribute('href')) !== page) return;
      link.classList.add('active');
      link.setAttribute('aria-current', 'page');
      const dropdown = link.closest('.dropdown');
      if (dropdown) {
        const toggle = dropdown.querySelector('[data-sb-dropdown]');
        if (toggle) toggle.classList.add('active');
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wireNavbar);
  else wireNavbar();

  // Copying math. Exponents and subscripts are shown raised and lowered
  // (<sup>/<sub>), which a plain-text copy would flatten: "x²" would paste
  // as "x2". Copied text gets them back in the notation the questions are
  // written in - "x^2", "K_c", "x_1", "e^(i*pi)" - with parentheses when
  // the exponent is more than one number or word, or when it runs straight
  // into the next letter. A chemical formula's counts (marked class="chem")
  // paste as typed: CO2, not CO_2. Rich-text pastes (a document editor)
  // still get the raised and lowered text.
  const SUP_BARE_RE = /^(?:[+\-−]?(?:\d+(?:\.\d+)?|[A-Za-z][A-Za-z0-9]*|[Ͱ-Ͽ]|∞|°)|[+\-−])$/;
  const SUB_BARE_RE = /^[+\-−]?(?:[A-Za-z0-9]+|[Ͱ-Ͽ])$/;
  function scriptAsText(el) {
    const inner = el.textContent;
    if (!inner) return '';
    if (el.tagName === 'SUB' && el.classList.contains('chem')) return inner;
    const isSup = el.tagName === 'SUP';
    const next = (el.nextSibling && el.nextSibling.textContent || '').charAt(0);
    // "x^3y" reads back as x³y (a number exponent stops at its digits);
    // a word exponent or subscript followed by a letter needs parentheses.
    const runsOn = /[A-Za-z0-9Ͱ-Ͽ]/.test(next) && !(isSup && /^\d+$/.test(inner) && !/\d/.test(next));
    const bare = (isSup ? SUP_BARE_RE : SUB_BARE_RE).test(inner) && !runsOn;
    return (isSup ? '^' : '_') + (bare ? inner : '(' + inner + ')');
  }
  function mathAsText(root) {
    // Innermost first, so "2^(2^2)" keeps its nesting.
    const scripts = [...root.querySelectorAll('sup, sub')].reverse();
    scripts.forEach((el) => el.replaceWith(document.createTextNode(scriptAsText(el))));
  }
  document.addEventListener('copy', (e) => {
    const sel = window.getSelection();
    if (!e.clipboardData || !sel || sel.isCollapsed || !sel.rangeCount) return;
    const range = sel.getRangeAt(0);
    const html = document.createElement('div');
    for (let i = 0; i < sel.rangeCount; i++) html.appendChild(sel.getRangeAt(i).cloneContents());
    if (!html.querySelector('sup, sub')) return;
    // The text is read with the copy laid out off screen, so line breaks
    // come out as the browser's own copy would give them (innerText);
    // it keeps the white-space rule of where it was copied from, since
    // question text breaks its numbered statements onto their own lines.
    const text = html.cloneNode(true);
    mathAsText(text);
    let from = range.commonAncestorContainer;
    if (from.nodeType !== 1) from = from.parentElement;
    text.style.cssText = 'position:fixed;left:-99999px;top:0;white-space:' + (from ? getComputedStyle(from).whiteSpace : 'normal');
    document.body.appendChild(text);
    const plain = text.innerText;
    text.remove();
    e.clipboardData.setData('text/plain', plain);
    e.clipboardData.setData('text/html', html.innerHTML);
    e.preventDefault();
  });
})();
