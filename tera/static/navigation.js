// Navigation et mise en page : menu, popovers, feuilles, coque du dashboard et coque téléphone.
;(() => {
  const phone = window.matchMedia('(max-width: 767px)');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const visible = (el) => el.getClientRects().length > 0;
  const show = (el, on) => { if (el) el.style.display = on ? '' : 'none'; };
  const emit = (el, name, detail) => el.dispatchEvent(new CustomEvent(name, { bubbles: true, cancelable: true, detail }));
  const store = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); } catch { /* stockage indisponible */ } },
  };
  const normalize = (text) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

  // ── Menu d'actions ──
  let menu = null; // { list, trigger, home }

  function placeMenu() {
    const { list, trigger } = menu;
    const rect = trigger.getBoundingClientRect();
    const height = list.offsetHeight;
    const above = rect.bottom + 8 + height > innerHeight && rect.top - 8 - height > 0;
    const left = Math.max(8, Math.min(rect.right - 256, innerWidth - 264));
    Object.assign(list.style, { width: '256px', left: `${left}px`, top: `${above ? rect.top - 8 - height : rect.bottom + 8}px` });
  }

  function openMenu(trigger, focus) {
    closeMenu(false);
    const home = trigger.parentElement;
    const list = $('[role="menu"]', home);
    menu = { list, trigger, home };
    document.body.append(list);
    list.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    placeMenu();
    const items = $$('[role="menuitem"]', list);
    if (focus) (focus === 'last' ? items.at(-1) : items[0])?.focus();
  }

  function closeMenu(restore = true) {
    if (!menu) return;
    const { list, trigger, home } = menu;
    menu = null;
    list.hidden = true;
    if (home.isConnected) home.append(list);
    else list.remove();
    trigger.setAttribute('aria-expanded', 'false');
    if (restore) trigger.focus();
  }

  // ── Popover adaptatif ──
  let popover = null; // { root, trigger, host, sheet }

  function placePopover() {
    if (!popover || popover.sheet) return;
    const panel = popover.host.firstElementChild;
    const rect = popover.trigger.getBoundingClientRect();
    panel.style.position = 'fixed';
    panel.style.maxHeight = `${innerHeight - 16}px`;
    const { offsetWidth: width, offsetHeight: height } = panel;
    const above = innerHeight - rect.bottom - 16 < height && rect.top > innerHeight - rect.bottom;
    const top = above ? rect.top - 8 - height : rect.bottom + 8;
    const left = popover.root.dataset.align === 'start' ? rect.left : rect.right - width;
    panel.style.top = `${Math.max(8, Math.min(top, innerHeight - 8 - height))}px`;
    panel.style.left = `${Math.max(8, Math.min(left, innerWidth - 8 - width))}px`;
  }

  function openPopover(trigger) {
    const root = trigger.closest('[data-kotbo-popover]');
    const id = root.dataset.kotboPopover;
    const host = document.getElementById(id);
    const sheet = phone.matches ? document.getElementById(`${id}-sheet`) : null;
    popover = { root, trigger, host, sheet, content: $('[data-kotbo-popover-content]', host) };
    trigger.setAttribute('aria-expanded', 'true');
    $('.adaptive-popover__chevron', trigger)?.classList.add('adaptive-popover__chevron--open');
    if (sheet) {
      $('.sheet__body', sheet).append(popover.content);
      openModal(id + '-sheet', trigger);
    } else {
      host.hidden = false;
      placePopover();
      host.firstElementChild.focus({ preventScroll: true });
    }
  }

  function closePopover(restore = true) {
    if (!popover) return;
    const { trigger, host, sheet, content } = popover;
    popover = null;
    if (sheet && !sheet.hidden) $('.sheet__close', sheet).click();
    host.firstElementChild.append(content);
    host.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    $('.adaptive-popover__chevron', trigger)?.classList.remove('adaptive-popover__chevron--open');
    if (restore) trigger.focus();
  }

  /** Passe par le gestionnaire d'ouverture de kotbo.js, qui tient la pile des modales. */
  function openModal(id, from) {
    const opener = document.createElement('button');
    opener.dataset.kotboOpen = id;
    opener.hidden = true;
    opener.focus = () => from?.focus();
    document.body.append(opener);
    opener.click();
    opener.remove();
  }

  // ── Feuilles du bas ──
  const sizes = () => ({ full: innerHeight - 40, half: Math.round(innerHeight * 0.58) });

  function setDetent(sheet, detent) {
    const panel = $('.sheet__panel', sheet);
    sheet.dataset.detent = detent;
    panel.classList.remove('sheet__panel--dragging');
    panel.style.transform = '';
    panel.style.height = detent === 'half' ? '58dvh' : 'calc(100dvh - 2.5rem)';
    $('.sheet__scrim', sheet).classList.toggle('sheet__scrim--light', detent === 'half');
  }

  let drag = null;

  function dragStart(x, y, target, time) {
    const panel = target.closest?.('[data-kotbo-sheet] .sheet__panel');
    if (!panel || target.closest('input, textarea, select, [contenteditable="true"], [data-no-swipe]')) return;
    const sheet = panel.closest('[data-kotbo-sheet]');
    if ($('.sheet--immersive', sheet)) return;
    let scrolled = false;
    for (let up = target; up && up !== panel; up = up.parentElement) if (up.scrollTop > 0) scrolled = true;
    drag = { sheet, panel, x, y, base: panel.offsetHeight, handle: !!target.closest('[data-grab]'), scrolled, claimed: false, last: y, at: time, v: 0, height: 0 };
  }

  function dragMove(x, y, event) {
    if (!drag) return;
    const dx = x - drag.x;
    const dy = y - drag.y;
    if (!drag.claimed) {
      if (Math.hypot(dx, dy) < 6) return;
      const claims = Math.abs(dx) <= Math.abs(dy) && (drag.handle || drag.sheet.dataset.detent === 'half' || (dy > 0 && !drag.scrolled));
      if (!claims) { drag = null; return; }
      drag.claimed = true;
    }
    if (event.cancelable) event.preventDefault();
    drag.v = (y - drag.last) / Math.max(1, event.timeStamp - drag.at);
    drag.last = y;
    drag.at = event.timeStamp;
    const { full, half } = sizes();
    const height = drag.base - dy;
    drag.height = height > full ? full + (height - full) / 5 : Math.max(0, height);
    drag.panel.classList.add('sheet__panel--dragging');
    drag.panel.style.height = `${Math.max(drag.height, half)}px`;
    drag.panel.style.transform = `translateY(${Math.max(0, half - drag.height)}px)`;
  }

  function dragEnd(time) {
    if (drag?.claimed) {
      const { full, half } = sizes();
      const goal = drag.height - (time - drag.at > 90 ? 0 : drag.v) * 220;
      const [next] = [['full', full], ['half', half], ['closed', 0]].reduce((a, b) => (Math.abs(b[1] - goal) < Math.abs(a[1] - goal) ? b : a));
      if (next === 'closed') {
        drag.panel.classList.remove('sheet__panel--dragging');
        $('.sheet__close', drag.sheet).click();
      } else setDetent(drag.sheet, next);
    }
    drag = null;
  }

  document.addEventListener('touchstart', (e) => (e.touches.length === 1 ? dragStart(e.touches[0].clientX, e.touches[0].clientY, e.target, e.timeStamp) : (drag = null)), { passive: true });
  document.addEventListener('touchmove', (e) => dragMove(e.touches[0].clientX, e.touches[0].clientY, e), { passive: false });
  document.addEventListener('touchend', (e) => dragEnd(e.timeStamp));
  document.addEventListener('touchcancel', (e) => dragEnd(e.timeStamp));
  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button === 0 && e.target.closest('[data-grab]') && !e.target.closest('button')) dragStart(e.clientX, e.clientY, e.target, e.timeStamp);
  });
  document.addEventListener('pointermove', (e) => e.pointerType === 'mouse' && dragMove(e.clientX, e.clientY, e));
  document.addEventListener('pointerup', (e) => e.pointerType === 'mouse' && dragEnd(e.timeStamp));
  document.addEventListener('focusin', (e) => {
    const sheet = e.target.closest?.('[data-kotbo-sheet]');
    if (!sheet) return;
    if (e.target.matches('[data-kotbo-search]')) searching(sheet, true);
    else if (e.target.matches('input, textarea')) setDetent(sheet, 'full');
  });

  function sheetToggled(sheet) {
    if (!sheet.hidden) {
      setDetent(sheet, sheet.dataset.start);
      $('.sheet__body', sheet).scrollTop = 0;
      renderTabs();
      return;
    }
    if (popover?.sheet === sheet) closePopover();
    if ($('[data-kotbo-nav-sheet]', sheet)) searching(sheet, false);
    const query = $('[data-kotbo-editor-search]', sheet);
    if (query) query.value = '';
  }

  // ── Recherche dans la feuille de navigation ──
  function searching(sheet, on) {
    const input = $('[data-kotbo-search]', sheet);
    const panel = $('.sheet__panel', sheet);
    $('.sheet', sheet).classList.toggle('sheet--immersive', on);
    if (!on) {
      input.value = '';
      input.blur();
      panel.style.marginTop = '';
      setDetent(sheet, 'full');
    }
    $('[data-kotbo-searching]', sheet).hidden = !on;
    $('[data-kotbo-browsing]', sheet).hidden = on;
    show($('[data-kotbo-cancel]', sheet), on);
    filterNav(sheet);
    fitViewport();
  }

  function filterNav(sheet) {
    const input = $('[data-kotbo-search]', sheet);
    const needle = normalize(input.value.trim());
    let found = 0;
    for (const row of $$('[data-kotbo-section="results"]', sheet)) {
      const match = !!needle && normalize(row.dataset.search).includes(needle);
      show(row, match);
      found += match;
    }
    $('[data-kotbo-empty]', sheet).hidden = !needle || found > 0;
    show($('[data-kotbo-suggestions]', sheet), found === 0);
    show($('[data-kotbo-clear]', sheet), !!input.value);
  }

  /** Le clavier réduit la fenêtre visuelle : la recherche plein écran s'y cale, la barre se cache. */
  function fitViewport() {
    const vv = window.visualViewport;
    if (!vv) return;
    const panel = $('[data-kotbo-sheet] .sheet--immersive .sheet__panel');
    if (panel) {
      panel.style.height = `${vv.height}px`;
      panel.style.marginTop = `${vv.offsetTop}px`;
    }
    const keyboard = innerHeight - vv.height > 160;
    for (const bar of $$('[data-kotbo-tabbar]')) {
      bar.classList.toggle('tabbar--hidden', keyboard);
      bar.inert = keyboard;
    }
  }
  window.visualViewport?.addEventListener('resize', fitViewport);

  // ── Raccourcis de la barre du bas ──
  const memory = new Map();

  function tabState() {
    const bar = $('[data-kotbo-tabbar]');
    if (!bar) return null;
    const tabs = $$('[data-kotbo-nav]', bar);
    // L'ordre du menu, relevé avant que la barre ne soit réordonnée.
    bar.kotboMenu ??= tabs.map((tab) => tab.dataset.kotboNav);
    const available = bar.kotboMenu;
    const slots = Number(bar.dataset.slots);
    const key = bar.dataset.storage;
    let chosen = memory.get(key);
    if (chosen === undefined) {
      try { chosen = JSON.parse(store.get(key)); } catch { chosen = null; }
    }
    chosen = Array.isArray(chosen) ? [...new Set(chosen.filter((id) => typeof id === 'string'))].slice(0, slots) : null;
    let ids = (chosen ?? []).filter((id) => available.includes(id));
    if (!ids.length) {
      const preferred = JSON.parse(bar.dataset.defaults).filter((id) => available.includes(id));
      ids = [...preferred, ...available.filter((id) => !preferred.includes(id))].slice(0, slots);
    }
    return { bar, tabs, ids, slots, key, custom: chosen !== null };
  }

  function saveTabs(ids) {
    const { key } = tabState();
    memory.set(key, ids);
    store.set(key, ids && JSON.stringify(ids));
    renderTabs();
    emit(document.body, 'kotbo:tabs', { ids });
  }

  /** Déplace les nœuds dans l'ordre choisi sans toucher à ceux déjà en place (le focus y reste). */
  function order(parent, nodes, before = null) {
    let next = before;
    for (const node of [...nodes].reverse()) {
      if (node.nextSibling !== next || node.parentNode !== parent) parent.insertBefore(node, next);
      next = node;
    }
  }

  function renderTabs() {
    const state = tabState();
    if (!state) return;
    const { bar, tabs, ids, slots, custom } = state;
    const byId = (nodes, attr) => ids.map((id) => nodes.find((n) => n.getAttribute(attr) === id)).filter(Boolean);
    for (const tab of tabs) show(tab, ids.includes(tab.dataset.kotboNav));
    order(bar, byId(tabs, 'data-kotbo-nav'), $('[data-kotbo-more]', bar));

    const editor = $('[data-kotbo-editor]');
    if (!editor) return;
    for (const [attr, parent, before] of [['data-kotbo-preview', '.ed__preview', '.ed__tab--fixed'], ['data-kotbo-slot', '.ed__slots', null]]) {
      const nodes = $$(`[${attr}]`, editor);
      for (const node of nodes) show(node, ids.includes(node.getAttribute(attr)));
      order($(parent, editor), byId(nodes, attr), before && $(before, editor));
    }
    for (const slot of $$('[data-kotbo-slot]', editor)) {
      const index = ids.indexOf(slot.dataset.kotboSlot);
      $('[data-kotbo-move="-1"]', slot).disabled = index === 0;
      $('[data-kotbo-move="1"]', slot).disabled = index === ids.length - 1;
      $('[data-kotbo-remove]', slot).disabled = ids.length <= 1;
    }
    $('[data-kotbo-count]', editor).textContent = `${ids.length}/${slots}`;
    show($('[data-kotbo-reset]', editor.closest('[data-kotbo-sheet]')), custom);
    $('[data-kotbo-full]', editor).hidden = ids.length < slots;
    $('[data-kotbo-adding]', editor).hidden = ids.length >= slots;
    const needle = normalize($('[data-kotbo-editor-search]', editor).value.trim());
    let found = 0;
    for (const row of $$('[data-kotbo-candidate]', editor)) {
      const match = !ids.includes(row.dataset.kotboCandidate) && normalize(row.dataset.search).includes(needle);
      show(row, match);
      found += match;
    }
    for (const group of $$('[data-kotbo-group]', editor)) show(group, $$('[data-kotbo-candidate]', group).some((row) => row.style.display !== 'none'));
    $('[data-kotbo-empty]', editor).hidden = !needle || found > 0;
  }

  function editTabs(button) {
    const { ids } = tabState();
    if (button.matches('[data-kotbo-reset]')) return saveTabs(null);
    const added = button.closest('[data-kotbo-candidate]')?.dataset.kotboCandidate;
    if (added) {
      $('[data-kotbo-editor-search]').value = '';
      saveTabs([...ids, added]);
      return $(`[data-kotbo-slot="${CSS.escape(added)}"] button:not(:disabled)`)?.focus();
    }
    const id = button.closest('[data-kotbo-slot]').dataset.kotboSlot;
    if (button.matches('[data-kotbo-remove]')) {
      saveTabs(ids.filter((other) => other !== id));
      return $('[data-kotbo-editor] [data-kotbo-slot]:not([style*="none"]) [data-kotbo-remove]')?.focus();
    }
    const from = ids.indexOf(id);
    const to = from + Number(button.dataset.kotboMove);
    const next = [...ids];
    [next[from], next[to]] = [next[to], next[from]];
    saveTabs(next);
    if (button.disabled) $('button:not(:disabled)', button.parentElement)?.focus();
    else button.focus();
  }

  // Appui long sur la barre : éditeur ; le toucher qui le termine ne navigue pas.
  let press = null;
  let pressed = false;
  const cancelPress = () => { clearTimeout(press?.timer); press = null; };
  document.addEventListener('pointerdown', (e) => {
    pressed = false;
    const bar = e.target.closest('[data-kotbo-tabbar][data-editable="true"]');
    if (!bar || e.pointerType === 'mouse') return;
    cancelPress();
    press = {
      x: e.clientX,
      y: e.clientY,
      timer: setTimeout(() => {
        pressed = true;
        navigator.vibrate?.(12);
        openModal('kotbo-tabs-sheet', $('[data-kotbo-more]', bar));
      }, 500),
    };
  });
  document.addEventListener('pointermove', (e) => press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10 && cancelPress());
  document.addEventListener('pointerup', cancelPress);
  document.addEventListener('pointercancel', cancelPress);
  document.addEventListener('contextmenu', (e) => e.target.closest('[data-kotbo-tabbar][data-editable="true"]') && e.preventDefault());

  // ── Coque du dashboard ──
  function setCollapsed(shell, collapsed) {
    shell.classList.toggle('dash-shell--collapsed', collapsed);
    hideTip();
    for (const button of $$('[data-kotbo-collapse]', shell)) {
      const foot = button.classList.contains('dash-collapse-foot-btn');
      const label = `${collapsed ? 'Déplier' : 'Replier'} ${foot ? 'le menu' : 'la barre latérale'}`;
      button.setAttribute('aria-label', label);
      if (foot) button.dataset.kotboTip = label;
      else button.setAttribute('aria-expanded', !collapsed);
      $('svg', button).style.transform = collapsed ? 'scaleX(-1)' : '';
    }
    for (const item of $$('.dash-sidebar-nav [data-kotbo-tip]', shell)) {
      if (collapsed) item.setAttribute('aria-label', item.dataset.kotboTip);
      else item.removeAttribute('aria-label');
    }
    for (const dot of $$('.dash-nav-dot', shell)) dot.hidden = !collapsed;
  }

  let tip = null;
  function hideTip() {
    tip?.remove();
    tip = null;
  }
  function showTip(target) {
    hideTip();
    if (!target.closest('.dash-shell--collapsed')) return;
    const rect = target.getBoundingClientRect();
    tip = document.createElement('div');
    tip.className = 'dash-rail-tooltip';
    tip.setAttribute('role', 'tooltip');
    tip.textContent = target.dataset.kotboTip;
    tip.style.top = `${rect.top + rect.height / 2}px`;
    document.body.append(tip);
  }
  const tipFrom = (e) => e.target.closest?.('.dash-sidebar [data-kotbo-tip]');
  document.addEventListener('mouseover', (e) => { const t = tipFrom(e); if (t && !t.contains(e.relatedTarget)) showTip(t); });
  document.addEventListener('mouseout', (e) => { const t = tipFrom(e); if (t && !t.contains(e.relatedTarget)) hideTip(); });
  document.addEventListener('focusin', (e) => { const t = tipFrom(e); if (t && t.matches(':focus-visible')) showTip(t); });
  document.addEventListener('focusout', (e) => tipFrom(e) && hideTip());

  function drawer(open) {
    const sidebar = document.getElementById('dash-sidebar');
    if (!sidebar || sidebar.classList.contains('dash-sidebar--open') === open) return false;
    sidebar.classList.toggle('dash-sidebar--open', open);
    $('[data-kotbo-menu]')?.setAttribute('aria-expanded', open);
    $('.dash-backdrop')?.remove();
    if (open) {
      const backdrop = document.createElement('div');
      backdrop.className = 'dash-backdrop';
      backdrop.setAttribute('role', 'presentation');
      sidebar.before(backdrop);
      requestAnimationFrame(() => $('.dash-sidebar-close', sidebar)?.focus());
    }
    return true;
  }

  function account(open) {
    const button = $('[data-kotbo-account]');
    if (!button || button.getAttribute('aria-expanded') === String(open)) return false;
    button.setAttribute('aria-expanded', open);
    button.nextElementSibling.hidden = !open;
    return true;
  }

  // ── Thème ──
  const THEME_KEY = 'kotbo_theme';
  let theme = null;
  function applyTheme(mode) {
    theme = mode;
    const root = document.documentElement;
    if (mode === 'auto') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', mode);
    root.classList.toggle('dark', mode === 'dark' || (mode === 'auto' && systemDark.matches));
    for (const button of $$('[data-kotbo-theme-set]')) {
      const on = button.dataset.kotboThemeSet === mode;
      button.setAttribute('aria-pressed', on);
      if (button.closest('.ac__segmented')) button.classList.toggle('ac__segment--on', on);
    }
  }
  systemDark.addEventListener('change', () => theme === 'auto' && applyTheme('auto'));

  // ── Segmented glissant ──
  function selectSlide(button) {
    const group = button.closest('[data-kotbo-sliding]');
    const buttons = $$('[role="radio"]', group);
    const index = buttons.indexOf(button);
    const changed = button.getAttribute('aria-checked') !== 'true';
    buttons.forEach((other, i) => {
      other.setAttribute('aria-checked', i === index);
      other.tabIndex = i === index ? 0 : -1;
    });
    const thumb = $('[data-kotbo-thumb]', group);
    if (reduced.matches) thumb.style.transition = 'none';
    thumb.style.visibility = '';
    thumb.style.transform = `translateX(${index * 100}%)`;
    if (!changed) return;
    const input = group.nextElementSibling;
    if (input?.type === 'hidden') {
      input.value = button.dataset.value;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
    emit(group, 'kotbo:change', { value: button.dataset.value });
  }

  // ── Événements ──
  document.addEventListener('click', (event) => {
    const t = event.target;
    if (pressed && t.closest('[data-kotbo-tabbar]')) {
      pressed = false;
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    const actions = t.closest('[data-kotbo-actions-trigger]');
    if (actions) return menu?.trigger === actions ? closeMenu() : openMenu(actions);
    const item = t.closest('.kotbo-menu__item');
    if (item && menu) {
      const { trigger } = menu;
      closeMenu();
      if (item.dataset.kotboValue !== undefined) emit(trigger, 'kotbo:select', { value: item.dataset.kotboValue });
      return;
    }
    if (menu && !menu.list.contains(t)) closeMenu(false);

    const popTrigger = t.closest('[data-kotbo-popover-trigger]');
    if (popTrigger) {
      const same = popover?.trigger === popTrigger;
      closePopover(false);
      return same ? undefined : openPopover(popTrigger);
    }
    if (popover && t.closest('[data-kotbo-dismiss]')) return closePopover();

    const collapse = t.closest('[data-kotbo-collapse]');
    if (collapse) {
      const shell = collapse.closest('[data-kotbo-shell]');
      const collapsed = !shell.classList.contains('dash-shell--collapsed');
      store.set(shell.dataset.storage, collapsed ? '1' : '0');
      return setCollapsed(shell, collapsed);
    }
    if (t.closest('[data-kotbo-menu]')) return drawer(!$('#dash-sidebar').classList.contains('dash-sidebar--open'));
    if (t.closest('[data-kotbo-drawer-close], .dash-backdrop')) {
      drawer(false);
      return $('[data-kotbo-menu]')?.focus();
    }
    if (t.closest('[data-kotbo-account]')) return account($('[data-kotbo-account]').getAttribute('aria-expanded') !== 'true');
    if (!t.closest('.dash-user-menu')) account(false);

    const themeButton = t.closest('[data-kotbo-theme-set]');
    if (themeButton) {
      const mode = themeButton.dataset.kotboThemeSet;
      store.set(THEME_KEY, mode);
      applyTheme(mode);
      return emit(themeButton, 'kotbo:theme', { mode });
    }

    const slide = t.closest('[data-kotbo-sliding] [role="radio"]');
    if (slide) return selectSlide(slide);

    const grabber = t.closest('[data-kotbo-grabber]');
    if (grabber) {
      const sheet = grabber.closest('[data-kotbo-sheet]');
      return setDetent(sheet, sheet.dataset.detent === 'full' ? 'half' : 'full');
    }
    const swap = t.closest('[data-kotbo-switch]');
    if (swap) {
      const from = $(`[data-kotbo-sheet]:not([hidden]) .sheet__close`);
      const back = swap.closest('#kotbo-nav-sheet') ? $('[data-kotbo-more]') : $('.topbar__avatar');
      from?.click();
      return openModal(swap.dataset.kotboSwitch, back);
    }

    const editing = t.closest('[data-kotbo-add], [data-kotbo-remove], [data-kotbo-move], [data-kotbo-reset]');
    if (editing) return editTabs(editing);
    const sheet = t.closest('[data-kotbo-sheet]');
    if (t.closest('[data-kotbo-cancel]')) return searching(sheet, false);
    if (t.closest('[data-kotbo-clear]')) {
      const input = $('[data-kotbo-search]', sheet);
      input.value = '';
      input.focus();
      return filterNav(sheet);
    }
    const space = t.closest('[data-kotbo-space]');
    if (space) {
      const expand = space.getAttribute('aria-expanded') !== 'true';
      for (const other of $$('[data-kotbo-space]', sheet)) {
        const on = expand && other === space;
        other.setAttribute('aria-expanded', on);
        $('.ns__chevron', other).classList.toggle('ns__chevron--open', on);
        document.getElementById(other.getAttribute('aria-controls')).hidden = !on;
      }
      return;
    }
    const pin = t.closest('[data-kotbo-pin]');
    if (pin) {
      const id = pin.dataset.kotboPin;
      const on = pin.getAttribute('aria-pressed') !== 'true';
      for (const other of $$(`[data-kotbo-pin="${CSS.escape(id)}"]`, sheet)) {
        other.setAttribute('aria-pressed', on);
        other.classList.toggle('ns__pin--on', on);
      }
      for (const row of $$(`[data-kotbo-section="pinned"][data-kotbo-item="${CSS.escape(id)}"]`, sheet)) show(row, on);
      $('[data-kotbo-pinned]', sheet).hidden = !$('[data-kotbo-pinned] .ns__pin--on', sheet);
      return emit(pin, 'kotbo:pin', { id, pinned: on });
    }
    const nav = t.closest('[data-kotbo-nav]');
    if (nav) {
      if (nav.getAttribute('aria-current') === 'page') {
        event.preventDefault();
        scrollTo({ top: 0, behavior: reduced.matches ? 'auto' : 'smooth' });
      } else emit(nav, 'kotbo:navigate', { id: nav.dataset.kotboNav });
      if (sheet) $('.sheet__close', sheet).click();
    }
  });

  document.addEventListener('pointerdown', (e) => {
    if (menu && !menu.list.contains(e.target) && !menu.trigger.contains(e.target)) closeMenu(false);
    if (popover && !popover.sheet) {
      const path = e.composedPath();
      if (!path.includes(popover.host) && !path.includes(popover.root)) closePopover(false);
    }
  });

  document.addEventListener('input', (e) => {
    if (e.target.matches('[data-kotbo-search]')) filterNav(e.target.closest('[data-kotbo-sheet]'));
    else if (e.target.matches('[data-kotbo-editor-search]')) renderTabs();
  });

  // En capture : un menu ou un popover ouvert dans une modale consomme Échap avant elle.
  document.addEventListener('keydown', (event) => {
    const { key, target } = event;
    const eat = () => { event.preventDefault(); event.stopPropagation(); };

    if (menu) {
      const items = $$('[role="menuitem"]', menu.list);
      const index = items.indexOf(document.activeElement);
      const to = { ArrowDown: (index + 1) % items.length, ArrowUp: (Math.max(index, 0) - 1 + items.length) % items.length, Home: 0, End: items.length - 1 }[key];
      if (to !== undefined) { eat(); return items[to]?.focus(); }
      if (key === 'Escape') { eat(); return closeMenu(); }
      // Le focus revient au bouton avant que Tab n'avance : le menu est en fin de <body>.
      if (key === 'Tab') return closeMenu();
    }
    const actions = target.closest?.('[data-kotbo-actions-trigger]');
    if (actions && (key === 'ArrowDown' || key === 'ArrowUp')) { eat(); return openMenu(actions, key === 'ArrowUp' ? 'last' : 'first'); }

    if (key === 'Escape') {
      if (popover && !popover.sheet) { eat(); return closePopover(); }
      if (account(false)) { eat(); return $('[data-kotbo-account]').focus(); }
      if (drawer(false)) { eat(); return $('[data-kotbo-menu]')?.focus(); }
    }

    const slide = target.closest?.('[data-kotbo-sliding] [role="radio"]');
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[key];
    if (slide && step) {
      eat();
      const buttons = $$('[role="radio"]', slide.parentElement);
      const next = buttons[(buttons.indexOf(slide) + step + buttons.length) % buttons.length];
      next.focus();
      return selectSlide(next);
    }

    if (key === 'Enter' && target.matches?.('[data-kotbo-search]')) {
      eat();
      return $$('[data-kotbo-section="results"]', target.closest('[data-kotbo-sheet]')).find(visible)?.querySelector('.ns__row').click();
    }
    // Les feuilles ont des éléments masqués : le piège du focus ne doit compter que les visibles.
    const sheet = key === 'Tab' && target.closest?.('[data-kotbo-sheet]');
    if (sheet) {
      const items = $$(FOCUSABLE, sheet).filter(visible);
      const edge = event.shiftKey ? items[0] : items.at(-1);
      event.stopPropagation();
      if (target === edge || (event.shiftKey && target.matches('.sheet__panel'))) {
        event.preventDefault();
        (event.shiftKey ? items.at(-1) : items[0])?.focus();
      }
    }
  }, true);

  addEventListener('resize', () => { closeMenu(false); placePopover(); });
  addEventListener('scroll', () => { if (menu) placeMenu(); placePopover(); }, true);

  // La barre du haut se cache à la descente et revient à la remontée.
  let lastY = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY;
    const bar = $('.topbar');
    if (!bar) return;
    if (Math.abs(y - lastY) > 6 || y <= 72) {
      const hidden = y > 72 && y > lastY;
      bar.classList.toggle('topbar--hidden', hidden);
      if (phone.matches) document.documentElement.style.setProperty('--app-navbar-height', hidden ? 'env(safe-area-inset-top, 0px)' : 'calc(3.25rem + env(safe-area-inset-top, 0px))');
      lastY = y;
    }
  }, { passive: true });

  phone.addEventListener('change', () => {
    closePopover(false);
    for (const sheet of $$('[data-kotbo-sheet]:not([hidden])')) $('.sheet__close', sheet).click();
    if (!phone.matches) document.documentElement.style.removeProperty('--app-navbar-height');
  });

  // ── Initialisation, y compris du HTML injecté après coup ──
  const ready = new WeakSet();
  const once = (selector, run) => {
    for (const el of $$(selector)) if (!ready.has(el)) { ready.add(el); run(el); }
  };

  function init() {
    once('[data-kotbo-shell]', (shell) => {
      setCollapsed(shell, store.get(shell.dataset.storage) === '1');
      const fallback = shell.dataset.themeDefault;
      if (fallback) applyTheme(store.get(THEME_KEY) ?? fallback);
    });
    once('[data-kotbo-tabbar]', renderTabs);
    once('[data-kotbo-halo]', (halo) => {
      if (!reduced.matches) halo.animate([{ opacity: 0.55, transform: 'scale(1)' }, { opacity: 0.9, transform: 'scale(1.12)' }], { duration: 2500, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
    });
  }

  new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'attributes' && record.target.matches('[data-kotbo-sheet]')) {
        sheetToggled(record.target);
        const more = $('[data-kotbo-more]');
        if (more) {
          const open = !document.getElementById('kotbo-nav-sheet')?.hidden;
          more.setAttribute('aria-expanded', open);
          more.classList.toggle('tabbar__tab--active', open);
        }
      }
    }
    if (records.some((r) => r.addedNodes.length)) init();
  }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'] });
  init();
})();
