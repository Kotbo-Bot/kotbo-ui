// Composants de formulaire : délégation sur `document`, et initialisation automatique du HTML injecté.
;(() => {
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const pad = (n) => String(n).padStart(2, '0');
  const emit = (node, type) => node.dispatchEvent(new Event(type, { bubbles: true }));
  const custom = (node, type, detail) => node.dispatchEvent(new CustomEvent(type, { bubbles: true, cancelable: true, detail }));
  const show = (node, visible) => { node.style.display = visible ? '' : 'none'; };
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** Construit un élément ; le texte passe toujours par des nœuds texte, jamais par innerHTML. */
  function h(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
      if (value === null || value === undefined || value === false) continue;
      if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
      else node.setAttribute(key, value === true ? '' : value);
    }
    if (tag === 'button' && !props.type) node.type = 'button';
    node.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
    return node;
  }

  const iconFrom = (root, name) => {
    const template = root.querySelector('template').content;
    const source = template.querySelector(`[data-kotbo-icon="${CSS.escape(name)}"]`) ?? template.querySelector('[data-kotbo-icon="default"]');
    return source.firstElementChild.cloneNode(true);
  };

  /* Dates locales */
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const isSameDay = (a, b) => !!a && !!b && startOfDay(a).getTime() === startOfDay(b).getTime();
  const isoDay = (d) => (d ? `${String(d.getFullYear()).padStart(4, '0')}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` : '');
  function parseDate(value) {
    if (!value) return null;
    // `new Date('AAAA-MM-JJ')` donnerait minuit UTC, soit la veille à l'ouest de Greenwich.
    const day = /^(\d{4})-(\d\d)-(\d\d)$/.exec(value);
    const date = day ? new Date(+day[1], +day[2] - 1, +day[3]) : new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  /* ── Segmented et FilterPills ─────────────────────────── */

  function setChoice(root, value, silent) {
    const input = root.querySelector('input[type="hidden"]');
    const buttons = [...root.querySelectorAll('[data-kotbo-value]')];
    const found = buttons.some((b) => b.dataset.kotboValue === value);
    buttons.forEach((button, index) => {
      const on = button.dataset.kotboValue === value;
      if (button.getAttribute('role') === 'radio') {
        button.setAttribute('aria-checked', on);
        button.tabIndex = on || (!found && index === 0) ? 0 : -1;
      } else {
        button.setAttribute('aria-pressed', on);
      }
    });
    if (input.value === value) return;
    input.value = value;
    if (!silent) {
      emit(input, 'input');
      emit(input, 'change');
    }
  }

  /* ── SearchableSelect ─────────────────────────────────── */

  const normalize = (text) => (text || '').toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');

  function ss(root) {
    return {
      root,
      input: root.querySelector('.kotbo-sselect__input'),
      menu: root.querySelector('.kotbo-sselect__menu'),
      value: root.querySelector('input[type="hidden"]'),
      options: [...root.querySelectorAll('.kotbo-sselect__option')],
      create: root.querySelector('.kotbo-sselect__create'),
      clear: root.querySelector('.kotbo-sselect__clear'),
    };
  }
  const ssOpen = (s) => s.menu.matches(':popover-open');
  const ssName = (option) => option.querySelector('.kotbo-sselect__opt-name').textContent;
  const ssSelected = (s) => s.options.find((o) => o.dataset.kotboValue === s.value.value);
  const ssVisible = (s) => s.options.filter((o) => o.style.display !== 'none');

  function ssHighlight(s, index) {
    const visible = ssVisible(s);
    const active = visible[clamp(index, 0, Math.max(0, visible.length - 1))];
    for (const option of s.options) {
      option.classList.toggle('kotbo-sselect__option--active', option === active);
      option.setAttribute('aria-selected', option === active);
    }
    if (active && ssOpen(s)) {
      s.input.setAttribute('aria-activedescendant', active.id);
      active.scrollIntoView({ block: 'nearest' });
    } else s.input.removeAttribute('aria-activedescendant');
  }

  function ssFilter(s) {
    const selected = ssSelected(s);
    const query = selected && s.input.value === ssName(selected) ? '' : s.input.value;
    const needle = normalize(query);
    const seen = new Set();
    for (const option of s.options) {
      const id = option.dataset.kotboValue;
      const match = !seen.has(id) && (normalize(ssName(option)).includes(needle) || id.includes(query));
      seen.add(id);
      show(option, match);
    }
    const none = ssVisible(s).length === 0;
    const creatable = !!s.create && none && s.input.value.trim() !== '';
    if (s.create) {
      show(s.create, creatable);
      s.create.querySelector('.kotbo-sselect__opt-name').textContent = s.create.dataset.kotboLabel.replace('{name}', s.input.value.trim());
    }
    show(s.root.querySelector('.kotbo-sselect__empty'), none && !creatable);
    ssHighlight(s, 0);
  }

  function ssPlace(s) {
    const rect = s.input.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom - 8;
    const above = rect.top - 8;
    const up = below < 180 && above > below;
    Object.assign(s.menu.style, {
      position: 'fixed', margin: '0', right: 'auto', boxSizing: 'border-box',
      left: `${rect.left}px`, width: `${rect.width}px`,
      maxHeight: `${Math.max(120, Math.min(224, up ? above : below))}px`,
      top: up ? 'auto' : `${rect.bottom + 8}px`,
      bottom: up ? `${window.innerHeight - rect.top + 8}px` : 'auto',
    });
  }

  function ssShow(s) {
    if (s.input.disabled || ssOpen(s)) return;
    s.menu.showPopover();
    s.input.setAttribute('aria-expanded', 'true');
    ssPlace(s);
    ssFilter(s);
  }

  function ssSync(s) {
    const selected = ssSelected(s);
    if (selected) s.input.value = ssName(selected);
    else if (!s.value.value) s.input.value = '';
    const adorn = s.root.querySelector('.kotbo-sselect__adorn');
    const mark = selected?.querySelector('.kotbo-sselect__opt-icon svg, .kotbo-sselect__dot');
    adorn.replaceChildren(...(mark ? [mark.cloneNode(true)] : []));
    show(adorn, !!mark);
    s.input.classList.toggle('kotbo-sselect__input--adorned', !!mark);
    ssClearable(s);
  }

  function ssClearable(s) {
    if (!s.clear) return;
    const on = s.input.value !== '';
    show(s.clear, on);
    s.input.classList.toggle('kotbo-sselect__input--clearable', on);
  }

  function ssClose(s) {
    if (ssOpen(s)) s.menu.hidePopover();
    s.input.setAttribute('aria-expanded', 'false');
    s.input.removeAttribute('aria-activedescendant');
    ssSync(s);
  }

  function ssSet(s, value, silent) {
    const changed = s.value.value !== value;
    s.value.value = value;
    if (!value) s.input.value = '';
    ssClose(s);
    if (changed && !silent) {
      emit(s.value, 'input');
      emit(s.value, 'change');
    }
  }

  function ssAdd(s, option) {
    const id = String(option.id);
    if (!s.options.some((o) => o.dataset.kotboValue === id)) {
      const node = h('button', { role: 'option', id: `${s.menu.id}-new-${s.options.length}`, tabindex: '-1', class: 'kotbo-sselect__option', 'data-kotbo-value': id },
        h('span', { class: 'kotbo-sselect__opt-lead' }, h('span', { class: 'kotbo-sselect__opt-name' }, option.name)),
        s.root.querySelector('.kotbo-sselect__opt-id') && h('span', { class: 'kotbo-sselect__opt-id' }, id));
      s.menu.append(node);
      s.options.push(node);
    }
    ssSet(s, id);
  }

  function ssCreate(s) {
    if (s.create.disabled) return;
    s.create.disabled = true;
    const done = (option) => {
      s.create.disabled = false;
      if (option) ssAdd(ss(s.root), option);
    };
    custom(s.root, 'kotbo:create', { name: s.input.value.trim(), done });
  }

  function ssKey(s, event) {
    const visible = ssVisible(s);
    const index = visible.findIndex((o) => o.classList.contains('kotbo-sselect__option--active'));
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!ssOpen(s)) return ssShow(s);
      ssHighlight(s, index + (event.key === 'ArrowDown' ? 1 : -1));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (!ssOpen(s)) return;
      if (visible[index]) ssSet(s, visible[index].dataset.kotboValue);
      else if (s.create && s.create.style.display !== 'none') ssCreate(s);
    } else if (event.key === 'Escape' && ssOpen(s)) {
      event.preventDefault();
      event.stopPropagation();
      ssClose(s);
    }
  }

  /* ── MultiSelect ──────────────────────────────────────── */

  function ms(root) {
    return {
      root,
      box: root.querySelector('.kotbo-mselect__box'),
      input: root.querySelector('.kotbo-mselect__input'),
      list: root.querySelector('.kotbo-mselect__listbox'),
      empty: root.querySelector('.kotbo-mselect__empty'),
      options: [...root.querySelectorAll('.kotbo-mselect__option')],
      store: root.querySelector('[data-kotbo-inputs]'),
    };
  }
  const msValues = (m) => [...m.store.children].map((i) => i.value);
  const msVisible = (m) => m.options.filter((o) => o.style.display !== 'none');
  const msOpen = (m) => m.box.classList.contains('kotbo-mselect__box--open');
  const msActive = (m) => msVisible(m).findIndex((o) => o.classList.contains('kotbo-mselect__option--active'));

  function msHighlight(m, index) {
    const active = msVisible(m)[index];
    for (const option of m.options) {
      option.classList.toggle('kotbo-mselect__option--active', option === active);
      option.setAttribute('aria-selected', option === active);
    }
    if (active) {
      m.input.setAttribute('aria-activedescendant', active.id);
      active.scrollIntoView({ block: 'nearest' });
    } else m.input.removeAttribute('aria-activedescendant');
  }

  function msRefresh(m, open = msOpen(m)) {
    const values = new Set(msValues(m));
    const needle = normalize(m.input.value);
    const seen = new Set();
    for (const option of m.options) {
      const id = option.dataset.kotboValue;
      show(option, !seen.has(id) && !values.has(id) && normalize(option.firstElementChild.textContent).includes(needle));
      seen.add(id);
    }
    const count = msVisible(m).length;
    m.box.classList.toggle('kotbo-mselect__box--open', open);
    show(m.list, open && count > 0);
    show(m.empty, open && count === 0);
    m.empty.textContent = m.input.value ? m.empty.dataset.kotboNone.replace('{query}', () => m.input.value) : m.empty.dataset.kotboAll;
    m.input.setAttribute('aria-expanded', open && count > 0);
    msHighlight(m, open ? Math.min(msActive(m), count - 1) : -1);
  }

  function msSet(m, values, silent) {
    const changed = JSON.stringify(values) !== JSON.stringify(msValues(m));
    m.store.replaceChildren(...values.map((v) => h('input', { type: 'hidden', name: m.root.dataset.kotboName, value: v })));
    for (const pill of m.box.querySelectorAll('.kotbo-mselect__pill')) pill.remove();
    const done = new Set();
    for (const option of m.options) {
      const id = option.dataset.kotboValue;
      if (done.has(id) || !values.includes(id)) continue;
      done.add(id);
      const name = option.firstElementChild.textContent;
      const pill = m.root.querySelector('template').content.firstElementChild.cloneNode(true);
      pill.dataset.kotboValue = id;
      pill.prepend(name);
      pill.querySelector('button').setAttribute('aria-label', m.root.dataset.kotboRemove.replace('{name}', () => name));
      m.input.before(pill);
    }
    msRefresh(m);
    if (changed && !silent) {
      emit(m.root, 'input');
      emit(m.root, 'change');
    }
  }

  function msToggle(m, id) {
    const values = msValues(m);
    m.input.value = '';
    msSet(m, values.includes(id) ? values.filter((v) => v !== id) : [...values, id]);
    m.input.focus();
  }

  function msKey(m, event) {
    if (event.key === 'Backspace' && !m.input.value && msValues(m).length) {
      msSet(m, msValues(m).slice(0, -1));
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      msRefresh(m, true);
      msHighlight(m, Math.min(msActive(m) + 1, msVisible(m).length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      msHighlight(m, Math.max(msActive(m) - 1, 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const active = msOpen(m) && msVisible(m)[msActive(m)];
      if (active) msToggle(m, active.dataset.kotboValue);
    } else if (event.key === 'Escape' && msOpen(m)) {
      event.preventDefault();
      event.stopPropagation();
      msRefresh(m, false);
    }
  }

  /* ── Couleur ──────────────────────────────────────────── */

  function normalizeHex(input) {
    if (!input) return null;
    let c = input.trim().replace(/^#/, '');
    if (/^[0-9a-f]{3}$/i.test(c)) c = [...c].map((x) => x + x).join('');
    return /^[0-9a-f]{6}$/i.test(c) ? `#${c.toLowerCase()}` : null;
  }

  function hexToHsv(hex) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const max = Math.max(r, g, b);
    const d = max - Math.min(r, g, b);
    let hue = 0;
    if (d) {
      if (max === r) hue = ((g - b) / d) % 6;
      else if (max === g) hue = (b - r) / d + 2;
      else hue = (r - g) / d + 4;
      hue = (hue * 60 + 360) % 360;
    }
    return { h: hue, s: max ? d / max : 0, v: max };
  }

  function hsvToHex({ h: hue, s, v }) {
    const f = (n) => {
      const k = (n + hue / 60) % 6;
      return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
    };
    return '#' + [f(5), f(3), f(1)].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
  }

  const colorState = new WeakMap(); // modale -> { text, hsv, owner }

  function colorPaint(modal) {
    const { text, hsv } = colorState.get(modal);
    const hex = normalizeHex(text);
    const find = (s) => modal.querySelector(s);
    find('.kotbo-color-preview').style.backgroundColor = hex ?? 'transparent';
    find('.kotbo-color-preview__hex').textContent = text;
    const area = find('.kotbo-color-pad');
    area.style.backgroundColor = hsvToHex({ h: hsv.h, s: 1, v: 1 });
    area.setAttribute('aria-valuenow', Math.round(hsv.s * 100));
    area.setAttribute('aria-valuetext', `${Math.round(hsv.s * 100)} % / ${Math.round(hsv.v * 100)} %`);
    Object.assign(find('.kotbo-color-pad__thumb').style, { left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, backgroundColor: hex ?? 'transparent' });
    find('.kotbo-color-hue').value = Math.round(hsv.h);
    const field = find('.kotbo-color-hex-input');
    if (field.value !== text) field.value = text;
    field.setAttribute('aria-invalid', !hex);
    find('[data-kotbo-color-apply]').disabled = !hex;
    for (const swatch of modal.querySelectorAll('.kotbo-color-swatch')) {
      swatch.classList.toggle('kotbo-color-swatch--active', swatch.dataset.kotboValue.toLowerCase() === text.toLowerCase());
    }
  }

  function colorFromHex(modal, text) {
    const state = colorState.get(modal);
    state.text = text;
    const n = normalizeHex(text);
    if (n) {
      const next = hexToHsv(n);
      // Un gris n'a pas de teinte : on garde celle du curseur plutôt que de la remettre à 0.
      state.hsv = next.s === 0 || next.v === 0 ? { ...next, h: state.hsv.h } : next;
    }
    colorPaint(modal);
  }

  function colorFromHsv(modal, hsv) {
    Object.assign(colorState.get(modal), { hsv, text: hsvToHex(hsv) });
    colorPaint(modal);
  }

  function colorOpen(root) {
    const modal = document.getElementById(root.querySelector('[data-kotbo-open]').dataset.kotboOpen);
    colorState.set(modal, { text: '', hsv: { h: 235, s: 0.64, v: 0.95 }, owner: root });
    colorFromHex(modal, normalizeHex(root.querySelector('input[type="hidden"]').value) ?? '#5865f2');
    show(modal.querySelector('.kotbo-color-eyedropper'), 'EyeDropper' in window);
    // Sortie vers <body>, comme le portail Svelte : un ancêtre animé ou rogné enfermerait la modale.
    if (modal.parentElement !== document.body) {
      document.body.append(modal);
      new MutationObserver((_, observer) => {
        if (!modal.hidden) return;
        observer.disconnect();
        if (root.isConnected) root.append(modal);
        else modal.remove();
      }).observe(modal, { attributes: true, attributeFilter: ['hidden'] });
    }
  }

  function colorSet(root, value, silent) {
    const input = root.querySelector('input[type="hidden"]');
    const changed = input.value !== value;
    input.value = value;
    root.querySelector('.kotbo-color-trigger__swatch').style.backgroundColor = normalizeHex(value) ?? 'transparent';
    const text = root.querySelector('.kotbo-color-trigger__val');
    if (text) text.textContent = value || root.dataset.kotboNone;
    if (changed && !silent) {
      emit(input, 'input');
      emit(input, 'change');
    }
  }

  function padMove(area, event) {
    const modal = area.closest('[data-kotbo-color-modal]');
    const r = area.getBoundingClientRect();
    colorFromHsv(modal, { ...colorState.get(modal).hsv, s: clamp((event.clientX - r.left) / r.width, 0, 1), v: 1 - clamp((event.clientY - r.top) / r.height, 0, 1) });
  }

  function padKey(area, event) {
    const step = event.shiftKey ? 0.1 : 0.02;
    const delta = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[event.key];
    if (!delta) return;
    event.preventDefault();
    const modal = area.closest('[data-kotbo-color-modal]');
    const { hsv } = colorState.get(modal);
    colorFromHsv(modal, { ...hsv, s: clamp(hsv.s + delta[0], 0, 1), v: clamp(hsv.v + delta[1], 0, 1) });
  }

  /* ── Fourchette de montants ───────────────────────────── */

  const MULTIPLIERS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5];

  function amountSteps({ min, max }) {
    if (max - min < 50) return Array.from({ length: max - min + 1 }, (_, i) => min + i);
    const steps = new Set([min]);
    for (let decade = 1; decade <= max; decade *= 10) {
      for (const multiplier of MULTIPLIERS) {
        const value = Math.round(decade * multiplier);
        if (value > min && value < max) steps.add(value);
      }
    }
    steps.add(max);
    return [...steps].sort((a, b) => a - b);
  }

  function nearestStepIndex(steps, value) {
    if (!Number.isFinite(value) || value <= steps[0]) return 0;
    let best = 0;
    let bestDistance = Infinity;
    steps.forEach((step, index) => {
      const distance = Math.abs(Math.log(step) - Math.log(value));
      if (distance < bestDistance) [best, bestDistance] = [index, distance];
    });
    return best;
  }

  function initAmount(root) {
    const config = JSON.parse(root.dataset.kotboAmount);
    const steps = amountSteps(config);
    const last = steps.length - 1;
    const [low, high] = root.querySelectorAll('input[type="range"]');
    const [minInput, maxInput] = root.querySelectorAll('input[type="hidden"]');
    const band = root.querySelector('.amount-range__band');
    const format = (v) => (Number.isFinite(v) ? v.toLocaleString(config.locale) : '-');
    const percent = (i) => (last > 0 ? (i / last) * 100 : 0);
    const value = (input) => (input.value === '' ? NaN : Number(input.value));
    const indexes = () => [nearestStepIndex(steps, value(minInput)), nearestStepIndex(steps, value(maxInput))];

    function paint() {
      const [a, b] = indexes();
      low.max = high.max = last;
      low.value = a;
      high.value = b;
      low.setAttribute('aria-valuetext', format(value(minInput)));
      high.setAttribute('aria-valuetext', format(value(maxInput)));
      band.style.left = `${percent(a)}%`;
      band.style.width = `${Math.max(0, percent(b) - percent(a))}%`;
      band.setAttribute('aria-valuemax', Math.max(0, last - (b - a)));
      band.setAttribute('aria-valuenow', a);
      band.setAttribute('aria-valuetext', `${format(value(minInput))} - ${format(value(maxInput))}`);
    }

    let committed = [minInput.value, maxInput.value];
    function set(min, max, type) {
      const next = [String(min), String(max)];
      const moved = [minInput, maxInput].filter((input, i) => input.value !== next[i]);
      [minInput.value, maxInput.value] = next;
      paint();
      if (type !== 'silent') for (const input of moved) emit(input, 'input');
      if (type === 'change') [minInput, maxInput].forEach((input, i) => { if (committed[i] !== next[i]) emit(input, 'change'); });
      if (type !== 'input') committed = next;
    }
    const commit = () => set(minInput.value, maxInput.value, 'change');

    for (const range of [low, high]) {
      // Seuls les champs cachés parlent au formulaire.
      range.addEventListener('input', (event) => {
        event.stopPropagation();
        const v = steps[+range.value];
        let min = range === low ? v : value(minInput);
        let max = range === high ? v : value(maxInput);
        if (min > max) [min, max] = range === low ? [min, min] : [max, max];
        set(min, max, 'input');
      });
      range.addEventListener('change', (event) => {
        event.stopPropagation();
        commit();
      });
    }

    const shifted = (a, b, delta) => {
      const by = clamp(delta, -a, last - b);
      return by === 0 ? null : [steps[a + by], steps[b + by]];
    };

    let drag = null;
    band.addEventListener('pointerdown', (event) => {
      if (low.disabled) return;
      band.setPointerCapture(event.pointerId);
      const [a, b] = indexes();
      drag = { x: event.clientX, a, b, width: root.clientWidth, values: [minInput.value, maxInput.value] };
    });
    band.addEventListener('pointermove', (event) => {
      if (!drag || drag.width === 0) return;
      const next = shifted(drag.a, drag.b, Math.round(((event.clientX - drag.x) / drag.width) * last));
      set(...(next ?? drag.values), 'input');
    });
    for (const type of ['pointerup', 'pointercancel']) {
      band.addEventListener(type, () => {
        if (drag) commit();
        drag = null;
      });
    }
    band.addEventListener('keydown', (event) => {
      if (low.disabled) return;
      const [a, b] = indexes();
      const delta = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -5, PageUp: 5, Home: -a, End: last - b }[event.key];
      if (delta === undefined) return;
      event.preventDefault();
      const next = shifted(a, b, delta);
      if (next) set(...next, 'change');
    });

    root.kotbo = { reset: ([min, max]) => set(min, max, 'silent') };
    paint();
  }

  /* ── Plage de dates ───────────────────────────────────── */

  const DRP_LABELS = {
    title: 'Choisir une période', presets: 'Raccourcis', today: "Aujourd'hui", yesterday: 'Hier', last_7: '7 derniers jours',
    last_30: '30 derniers jours', this_month: 'Ce mois-ci', last_month: 'Mois dernier', start: 'Début', end: 'Fin',
    pick_range: 'Choisis un début et une fin', day: '{count} jour', days: '{count} jours', prev_month: 'Mois précédent',
    next_month: 'Mois suivant', prev_year: 'Année précédente', next_year: 'Année suivante', prev_years: 'Années précédentes',
    next_years: 'Années suivantes', choose_month: 'Choisir un mois', choose_year: 'Choisir une année', cancel: 'Annuler', apply: 'Appliquer',
  };

  const dayDiff = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
  const orderRange = (a, b) => (dayDiff(a, b) < 0 ? [startOfDay(b), startOfDay(a)] : [startOfDay(a), startOfDay(b)]);

  function cellState(day, from, to, hover) {
    if (!from) return null;
    const end = to ?? hover;
    if (!end) return isSameDay(day, from) ? 'single' : null;
    const [a, b] = orderRange(from, end);
    if (isSameDay(a, b)) return isSameDay(day, a) ? 'single' : null;
    if (isSameDay(day, a)) return 'start';
    if (isSameDay(day, b)) return 'end';
    return dayDiff(a, day) > 0 && dayDiff(day, b) > 0 ? 'mid' : null;
  }

  function initDrp(root) {
    const config = JSON.parse(root.dataset.kotboDrp);
    const t = { ...DRP_LABELS, ...config.labels };
    const weekStart = config.weekStartsOn;
    const min = parseDate(config.min);
    const max = parseDate(config.max);
    const [fromInput, toInput] = root.querySelectorAll('input[type="hidden"]');
    const panel = root.querySelector('[data-kotbo-drp-panel]');
    const popover = panel.hasAttribute('popover');
    const trigger = root.querySelector('[popovertarget]');
    const today = startOfDay(new Date());
    const fmt = (d, o) => d.toLocaleDateString(config.locale, o);
    const short = (d, fallback) => (d ? fmt(d, { day: 'numeric', month: 'short', year: 'numeric' }) : fallback);
    const clampDay = (d) => (min && d < min ? min : max && d > max ? max : startOfDay(d));
    const off = (d) => (min && dayDiff(min, d) < 0) || (max && dayDiff(d, max) < 0);
    let from, to, hover, focus, year, month, level, els;

    function reset() {
      from = parseDate(fromInput.value);
      to = parseDate(toInput.value);
      hover = null;
      focus = clampDay(to ?? from ?? today);
      year = focus.getFullYear();
      month = focus.getMonth();
      level = 'days';
    }

    function label() {
      const span = root.querySelector('[data-kotbo-drp-text]');
      if (span) span.textContent = from && to ? `${short(from)} → ${short(to)}` : config.placeholder || t.title;
    }

    function years() {
      const first = year - (((year % 12) + 12) % 12);
      return Array.from({ length: 12 }, (_, i) => first + i);
    }

    function close() {
      if (popover) {
        panel.hidePopover();
        trigger.focus();
      } else {
        reset();
        build();
      }
    }

    function commit(a, b, silent) {
      const changed = fromInput.value !== a || toInput.value !== b;
      fromInput.value = a;
      toInput.value = b;
      reset();
      label();
      if (changed && !silent) {
        emit(fromInput, 'input');
        emit(fromInput, 'change');
      }
    }

    function move(step) {
      if (level !== 'days') year += step * (level === 'months' ? 1 : 12);
      else {
        const next = new Date(year, month + step, 1);
        year = next.getFullYear();
        month = next.getMonth();
      }
      body(step);
    }

    function pick(day) {
      if (off(day)) return;
      focus = day;
      if (!from || to) [from, to] = [day, null];
      else [from, to] = orderRange(from, day);
      hover = null;
      paint();
    }

    function usePreset(a, b) {
      [from, to] = orderRange(clampDay(a), clampDay(b));
      focus = clampDay(b);
      year = focus.getFullYear();
      month = focus.getMonth();
      level = 'days';
      hover = null;
      body(0);
    }

    function setLevel(next) {
      level = next;
      body(0);
      (els.body.querySelector('[aria-pressed="true"]') ?? els.body.querySelector('button'))?.focus();
    }

    function onDayKey(event, day) {
      const col = (day.getDay() - weekStart + 7) % 7;
      const steps = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -col, End: 6 - col };
      let target;
      if (event.key in steps) target = addDays(day, steps[event.key]);
      else if (event.key === 'PageUp' || event.key === 'PageDown') {
        const by = event.key === 'PageUp' ? -1 : 1;
        target = new Date(day.getFullYear() + (event.shiftKey ? by : 0), day.getMonth() + (event.shiftKey ? 0 : by), day.getDate());
        // Un 31 qui tombe dans un mois plus court déborde : on revient au dernier jour du mois visé.
        if (target.getDate() !== day.getDate()) target = new Date(target.getFullYear(), target.getMonth(), 0);
      } else return;
      event.preventDefault();
      focus = clampDay(target);
      if (from && !to) hover = focus;
      if (focus.getFullYear() !== year || focus.getMonth() !== month) {
        const dir = focus > new Date(year, month, 1) ? 1 : -1;
        year = focus.getFullYear();
        month = focus.getMonth();
        body(dir);
      } else paint();
      els.body.querySelector(`[data-day="${isoDay(focus)}"]`)?.focus();
    }

    function grid() {
      if (level !== 'days') {
        const items = level === 'months'
          ? Array.from({ length: 12 }, (_, i) => {
              const first = new Date(year, i, 1);
              return h('button', { class: `drp-big${year === today.getFullYear() && i === today.getMonth() ? ' now' : ''}`, 'aria-pressed': String(year === focus.getFullYear() && i === focus.getMonth()), 'aria-label': fmt(first, { month: 'long', year: 'numeric' }), onclick: () => { month = i; setLevel('days'); } }, capitalize(fmt(first, { month: 'short' })));
            })
          : years().map((y) => h('button', { class: `drp-big${y === today.getFullYear() ? ' now' : ''}`, 'aria-pressed': String(y === focus.getFullYear()), onclick: () => { year = y; setLevel('months'); } }, String(y)));
        return h('div', { class: 'drp-grid drp-track' }, items);
      }
      const lead = (new Date(year, month, 1).getDay() - weekStart + 7) % 7;
      const count = new Date(year, month + 1, 0).getDate();
      const cells = [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => new Date(year, month, i + 1))];
      while (cells.length % 7) cells.push(null);
      // 4 janvier 2026 : un dimanche.
      const weekdays = Array.from({ length: 7 }, (_, i) => new Date(2026, 0, 4 + ((i + weekStart) % 7)));
      const rows = [];
      for (let r = 0; r < cells.length; r += 7) {
        rows.push(h('div', { class: 'drp-row', role: 'row' }, cells.slice(r, r + 7).map((day, c) => {
          if (!day) return h('div', { role: 'gridcell', 'aria-hidden': 'true' });
          const button = h('button', {
            class: `drp-day${isSameDay(day, today) ? ' now' : ''}`, 'data-day': isoDay(day), 'aria-disabled': off(day) ? 'true' : null,
            'aria-current': isSameDay(day, today) ? 'date' : null, 'aria-label': fmt(day, { day: 'numeric', month: 'long', year: 'numeric' }),
            onclick: () => pick(day),
            onmouseenter: () => { hover = off(day) ? null : day; paint(); },
            onfocus: () => { focus = day; paint(); },
            onkeydown: (event) => onDayKey(event, day),
          }, String(day.getDate()));
          return h('div', { role: 'gridcell', class: `drp-cell${c === 0 ? ' first' : ''}${c === 6 ? ' last' : ''}` }, button);
        })));
      }
      return h('div', { class: 'drp-grid', role: 'grid', 'aria-label': els.title.textContent },
        h('div', { class: 'drp-row drp-weekdays', role: 'row' }, weekdays.map((d) => h('span', { role: 'columnheader', 'aria-label': fmt(d, { weekday: 'long' }) }, fmt(d, { weekday: 'narrow' })))),
        rows);
    }

    function body(direction) {
      const range = years();
      const title = level === 'days' ? capitalize(fmt(new Date(year, month, 1), { month: 'long', year: 'numeric' })) : level === 'months' ? String(year) : `${range[0]} – ${range[11]}`;
      els.title.textContent = title;
      els.titleButton.disabled = level === 'years';
      if (level === 'years') els.titleButton.removeAttribute('aria-label');
      else els.titleButton.setAttribute('aria-label', `${title}. ${level === 'days' ? t.choose_month : t.choose_year}`);
      els.prev.setAttribute('aria-label', level === 'days' ? t.prev_month : level === 'months' ? t.prev_year : t.prev_years);
      els.next.setAttribute('aria-label', level === 'days' ? t.next_month : level === 'months' ? t.next_year : t.next_years);
      const wrap = h('div', {}, grid());
      els.body.replaceChildren(wrap);
      if (direction && !reduced()) wrap.animate([{ transform: `translateX(${direction * 32}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], 180);
      paint();
    }

    function paint() {
      for (const button of els.body.querySelectorAll('[data-day]')) {
        const day = parseDate(button.dataset.day);
        const state = cellState(day, from, to, from && !to ? hover : null);
        const edge = state === 'start' || state === 'end' || state === 'single';
        const cell = button.parentElement;
        cell.classList.remove('start', 'end', 'single', 'mid');
        if (state) cell.classList.add(state);
        cell.setAttribute('aria-selected', state !== null);
        button.classList.toggle('edge', edge);
        button.setAttribute('aria-pressed', edge);
        button.tabIndex = isSameDay(day, focus) ? 0 : -1;
      }
      els.range.replaceChildren(short(from, t.start), ' ', h('span', { 'aria-hidden': 'true' }, '→'), h('span', { class: 'drp-sr' }, ' – '), ' ', short(to, t.end));
      const count = from && to ? Math.abs(dayDiff(from, to)) + 1 : 0;
      els.count.textContent = count ? (count > 1 ? t.days : t.day).replace('{count}', count) : t.pick_range;
      els.apply.disabled = !count;
    }

    function build() {
      const month1 = new Date(today.getFullYear(), today.getMonth(), 1);
      const presets = [
        [t.today, today, today],
        [t.yesterday, addDays(today, -1), addDays(today, -1)],
        [t.last_7, addDays(today, -6), today],
        [t.last_30, addDays(today, -29), today],
        [t.this_month, month1, today],
        [t.last_month, new Date(today.getFullYear(), today.getMonth() - 1, 1), addDays(month1, -1)],
      ];
      els = {
        title: h('span', { 'aria-live': 'polite' }),
        prev: h('button', { class: 'drp-nav', onclick: () => move(-1) }, iconFrom(root, 'prev')),
        next: h('button', { class: 'drp-nav', onclick: () => move(1) }, iconFrom(root, 'next')),
        body: h('div', { class: 'drp-body', role: 'presentation', onmouseleave: () => { hover = null; paint(); } }),
        range: h('span', { class: 'drp-range' }),
        count: h('span', { class: 'drp-count' }),
        apply: h('button', { class: 'btn btn-primary btn-sm', onclick: () => {
          if (!from || !to) return;
          commit(isoDay(from), isoDay(to));
          if (popover) close();
          else build();
        } }, t.apply),
      };
      els.titleButton = h('button', { class: 'drp-title', onclick: () => setLevel(level === 'days' ? 'months' : 'years') }, els.title);
      panel.replaceChildren(h('div', { class: 'drp', role: 'group', 'aria-label': t.title },
        h('div', { class: 'drp-presets', role: 'group', 'aria-label': t.presets }, presets.map(([name, a, b]) => h('button', { class: 'drp-preset', onclick: () => usePreset(a, b) }, name))),
        h('div', { class: 'drp-main' },
          h('div', { class: 'drp-head' }, els.titleButton, els.prev, els.next),
          els.body,
          h('div', { class: 'drp-foot' },
            h('div', { class: 'drp-summary', 'aria-live': 'polite' }, els.range, els.count),
            h('div', { class: 'drp-actions' }, h('button', { class: 'btn btn-ghost btn-sm', onclick: close }, t.cancel), els.apply)))));
      body(0);
    }

    function place() {
      // Sous 560 px, le style Svelte compte sur la marge de la feuille qui le contient.
      panel.style.padding = window.innerWidth <= 560 ? '0 0.625rem' : '0';
      const rect = trigger.getBoundingClientRect();
      const width = panel.offsetWidth;
      const height = panel.offsetHeight;
      let top = rect.bottom + 8;
      if (top + height > window.innerHeight - 8) top = Math.max(8, rect.top - 8 - height);
      Object.assign(panel.style, { position: 'fixed', right: 'auto', bottom: 'auto', top: `${top}px`, left: `${clamp(rect.left, 8, Math.max(8, window.innerWidth - width - 8))}px` });
    }

    reset();
    label();
    if (popover) {
      panel.setAttribute('aria-label', t.title);
      panel.addEventListener('beforetoggle', (event) => {
        if (event.newState !== 'open') return;
        reset();
        build();
      });
      panel.addEventListener('toggle', (event) => {
        if (event.newState !== 'open') return;
        place();
        panel.querySelector('[data-day][tabindex="0"]')?.focus();
      });
    } else build();
    root.kotbo = {
      reset: ([a, b]) => {
        commit(a, b, true);
        if (!popover) build();
      },
      place,
    };
  }

  /* ── Calendrier ───────────────────────────────────────── */

  const HOUR = 48;
  const SLOT = 30;
  const SNAP = 15;
  const PHONE_VIEWS = ['day', 'twodays', 'agenda'];
  const VIEW_KEYS = { d: 'day', w: 'week', m: 'month', a: 'agenda' };
  const EVENT_COLORS = {
    meeting: 'var(--color-primary)', call: 'var(--color-success)', absence: 'var(--color-warning)', task: 'var(--color-tertiary)',
    server_event: '#0891b2', giveaway: '#db2777', schedule: '#64748b', testing_end: '#ea580c', sanction_end: '#be123c',
    voice: '#0d9488', coverage: 'var(--color-error)', reminder: '#7c3aed',
  };

  const monday = (d) => addDays(d, -((d.getDay() + 6) % 7));
  const isWeekend = (d) => d.getDay() === 0 || d.getDay() === 6;
  const slotDate = (day, minutes) => {
    const d = startOfDay(day);
    d.setMinutes(minutes);
    return d;
  };

  function layoutDay(items) {
    const sorted = [...items].sort((a, b) => a.start - b.start || b.end - a.end);
    let cluster = [];
    let columns = [];
    let clusterEnd = -Infinity;
    const flush = () => {
      for (const e of cluster) e.cols = columns.length;
      cluster = [];
      columns = [];
    };
    for (const e of sorted) {
      if (e.start >= clusterEnd) {
        flush();
        clusterEnd = -Infinity;
      }
      let col = columns.findIndex((end) => end <= e.start);
      if (col === -1) col = columns.push(e.end) - 1;
      else columns[col] = e.end;
      e.col = col;
      cluster.push(e);
      clusterEnd = Math.max(clusterEnd, e.end);
    }
    flush();
  }

  function initCalendar(root) {
    const config = JSON.parse(root.dataset.kotboCalendar);
    const container = root.querySelector('.cal-body');
    const heading = root.querySelector('.cal-nav__title');
    const dateInput = root.querySelector('[data-kotbo-date]');
    const locale = config.locale;
    const fmt = (d, o) => d.toLocaleDateString(locale, o);
    const formatTime = (d) => d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
    const longDay = { weekday: 'long', day: 'numeric', month: 'long' };
    let view = config.view;
    let current = parseDate(dateInput.value || config.date) ?? new Date();
    let events = [];
    let selected = null;
    let days = [];
    let scroller = null;
    let lastRange = '';
    let suppressClick = false;

    const keyOf = (e) => `${e.type}:${e.id}`;
    const colorOf = (e) => e.data.color ?? EVENT_COLORS[e.type] ?? 'var(--color-outline)';
    const endOf = (e) => e.end ?? new Date(e.start.getTime() + 3600000);
    const isPast = (e) => endOf(e) < new Date();
    const load = (list) => {
      events = list.map((data) => ({ data, id: data.id, type: data.type, title: data.title, start: parseDate(data.start), end: parseDate(data.end), allDay: !!data.all_day })).filter((e) => e.start);
    };
    const eventsOn = (day) => {
      const from = startOfDay(day).getTime();
      const to = addDays(day, 1).getTime();
      return events.filter((e) => e.start.getTime() < to && Math.max(endOf(e).getTime(), e.start.getTime() + 1) > from);
    };
    const sortDay = (list) => list.sort((a, b) => Number(!a.allDay) - Number(!b.allDay) || a.start - b.start);
    const colored = (node, e) => {
      node.style.setProperty('--evt', colorOf(e));
      return node;
    };

    function openEvent(e, target) {
      if (suppressClick) {
        suppressClick = false;
        return;
      }
      selected = keyOf(e);
      for (const node of container.querySelectorAll('[data-key]')) {
        const kind = node.classList.contains('cal-chip') ? 'cal-chip' : 'cal-event';
        node.classList.toggle(`${kind}--selected`, node.dataset.key === selected);
      }
      custom(root, 'kotbo:event', { event: e.data, anchor: target.getBoundingClientRect() });
    }

    const slot = (start, end, anchor) => custom(root, 'kotbo:slot', { start, end, anchor });
    const selectDay = (day, target) => slot(slotDate(day, 540), slotDate(day, 600), target.getBoundingClientRect());
    const onActivate = (action) => (event) => {
      if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return;
      event.preventDefault();
      action(event.currentTarget);
    };

    function chip(e, compact) {
      return colored(h('button', {
        class: `cal-chip${selected === keyOf(e) ? ' cal-chip--selected' : ''}${isPast(e) ? ' cal-chip--past' : ''}`, 'data-key': keyOf(e),
        onclick: (ev) => { ev.stopPropagation(); openEvent(e, ev.currentTarget); },
        onpointerdown: (ev) => ev.stopPropagation(),
      }, !compact && !e.allDay && h('span', { class: 'cal-chip__time' }, formatTime(e.start)), h('span', { class: 'cal-chip__title' }, e.title)), e);
    }

    function more(count, day) {
      return h('button', { class: 'cal-more', onclick: (ev) => { ev.stopPropagation(); api.setView('day', day); } }, config.more.replace('{n}', count));
    }

    function agenda() {
      const list = days.map((date) => ({ date, items: sortDay(eventsOn(date)) })).filter((d) => d.items.length);
      if (!list.length) {
        return h('div', { class: 'cal-agenda' }, h('div', { class: 'cal-agenda__empty' },
          h('span', { class: 'cal-agenda__empty-icon' }, iconFrom(root, 'empty')),
          h('p', { class: 'cal-agenda__empty-text' }, config.empty),
          h('button', { class: 'btn btn-tonal btn-sm', onclick: (ev) => {
            const start = new Date(Date.now() + 3600000);
            slot(start, new Date(start.getTime() + 3600000), ev.currentTarget.getBoundingClientRect());
          } }, config.add)));
      }
      return h('div', { class: 'cal-agenda' }, list.map(({ date, items }) => {
        const today = isSameDay(date, new Date());
        return h('section', {},
          h('h3', { class: `cal-agenda__day${today ? ' cal-agenda__day--today' : ''}` }, capitalize(fmt(date, longDay)), today && h('span', { class: 'cal-agenda__today-tag' }, ` · ${config.today}`)),
          h('ul', { class: 'cal-agenda__list' }, items.map((e) => h('li', {}, colored(h('button', {
            class: `cal-agenda__row${isPast(e) ? ' cal-agenda__row--past' : ''}`, onclick: (ev) => openEvent(e, ev.currentTarget),
          },
            h('span', { class: 'cal-agenda__time' }, e.allDay ? config.allDay : `${formatTime(e.start)} – ${formatTime(endOf(e))}`),
            h('span', { class: 'cal-bar' }),
            h('span', { class: 'cal-agenda__info' }, h('span', { class: 'cal-agenda__title' }, e.title), e.data.staff_name && h('span', { class: 'cal-agenda__staff' }, e.data.staff_name)),
            h('span', { class: 'cal-agenda__icon' }, iconFrom(root, e.type ?? 'default'))), e)))));
      }));
    }

    function monthView() {
      return [
        h('div', { class: 'cal-month-head' }, days.slice(0, 7).map((d) => h('div', { class: 'cal-month-head__cell' }, capitalize(fmt(d, { weekday: 'long' }))))),
        h('div', { class: 'cal-month-grid' }, days.map((day, i) => {
          const items = sortDay(eventsOn(day));
          return h('div', {
            class: `cal-month-cell${day.getMonth() !== current.getMonth() ? ' cal-month-cell--out' : ''}${isWeekend(day) ? ' cal-off' : ''}`,
            role: 'button', tabindex: '0', 'aria-label': fmt(day, longDay),
            onclick: (ev) => selectDay(day, ev.currentTarget), onkeydown: onActivate((target) => selectDay(day, target)),
          },
            h('button', { class: `cal-month-day${isSameDay(day, new Date()) ? ' cal-month-day--today' : ''}`, onclick: (ev) => { ev.stopPropagation(); api.setView('day', day); } },
              day.getDate() === 1 || i === 0 ? fmt(day, { day: 'numeric', month: 'short' }) : String(day.getDate())),
            h('div', { class: 'cal-month-events' }, items.slice(0, 3).map((e) => chip(e, false)), items.length > 3 && more(items.length - 3, day)));
        })),
      ];
    }

    function startDrag(item, dayIndex, node, down, mode) {
      down.stopPropagation();
      const e = item.event;
      if (down.pointerType !== 'mouse' || down.button !== 0) return;
      if (!(mode === 'move' ? e.data.movable : e.data.resizable)) return;
      down.preventDefault();
      const duration = item.end - item.start;
      let drag = null;
      let ghost = null;
      const move = (ev) => {
        if (!drag && Math.hypot(ev.clientX - down.clientX, ev.clientY - down.clientY) < 4) return;
        const delta = Math.round((((ev.clientY - down.clientY) / HOUR) * 60) / SNAP) * SNAP;
        if (mode === 'resize') {
          drag = { day: dayIndex, start: item.start, end: clamp(item.end + delta, item.start + SNAP, 1440) };
        } else {
          const column = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-day-index]');
          const day = column && container.contains(column) ? Number(column.dataset.dayIndex) : (drag?.day ?? dayIndex);
          const start = clamp(item.start + delta, 0, 1440 - duration);
          drag = { day, start, end: start + duration };
        }
        node.classList.add('cal-event--dragging');
        ghost?.remove();
        ghost = colored(h('div', { class: 'cal-event cal-event--ghost', 'aria-hidden': 'true' },
          h('span', { class: 'cal-event__title' }, e.title),
          h('span', { class: 'cal-event__meta' }, `${formatTime(slotDate(days[drag.day], drag.start))} – ${formatTime(slotDate(days[drag.day], drag.end))}`)), e);
        Object.assign(ghost.style, { top: `${(drag.start / 60) * HOUR}px`, height: `${((drag.end - drag.start) / 60) * HOUR - 2}px`, left: '1px', width: 'calc(100% - 4px)' });
        container.querySelector(`[data-day-index="${drag.day}"]`).append(ghost);
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        ghost?.remove();
        node.classList.remove('cal-event--dragging');
        if (!drag) return;
        suppressClick = true;
        setTimeout(() => { suppressClick = false; });
        const start = slotDate(days[drag.day], drag.start);
        const end = slotDate(days[drag.day], drag.end);
        if (custom(root, 'kotbo:move', { event: e.data, start, end })) {
          e.start = start;
          e.end = end;
          e.data.start = start.toISOString();
          e.data.end = end.toISOString();
          render();
        }
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    }

    function columnDown(dayIndex, down) {
      if (down.button !== 0) return;
      const column = down.currentTarget;
      const minutesAt = (y) => clamp(Math.floor((((y - column.getBoundingClientRect().top) / HOUR) * 60) / SLOT) * SLOT, 0, 1440 - SLOT);
      const first = minutesAt(down.clientY);
      let last = first;
      const finish = () => {
        const from = Math.min(first, last);
        const to = Math.max(first, last) + SLOT;
        const rect = column.getBoundingClientRect();
        slot(slotDate(days[dayIndex], from), slotDate(days[dayIndex], to), new DOMRect(rect.left, rect.top + (from / 60) * HOUR, rect.width, ((to - from) / 60) * HOUR));
      };
      if (down.pointerType !== 'mouse') {
        const done = (up) => {
          window.removeEventListener('pointerup', done);
          window.removeEventListener('pointercancel', done);
          if (up.type === 'pointerup' && Math.hypot(up.clientX - down.clientX, up.clientY - down.clientY) <= 10) finish();
        };
        window.addEventListener('pointerup', done);
        window.addEventListener('pointercancel', done);
        return;
      }
      down.preventDefault();
      const box = h('div', { class: 'cal-selection' });
      const paint = () => {
        const from = Math.min(first, last);
        const to = Math.max(first, last) + SLOT;
        box.style.top = `${(from / 60) * HOUR}px`;
        box.style.height = `${((to - from) / 60) * HOUR}px`;
        box.textContent = `${formatTime(slotDate(days[dayIndex], from))} – ${formatTime(slotDate(days[dayIndex], to))}`;
      };
      paint();
      column.append(box);
      const move = (ev) => {
        last = minutesAt(ev.clientY);
        paint();
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        box.remove();
        finish();
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    }

    function timeColumn(day, i) {
      const from = startOfDay(day).getTime();
      const items = eventsOn(day).filter((e) => !e.allDay).map((event) => {
        const start = Math.max(0, (event.start.getTime() - from) / 60000);
        return { event, start, end: Math.max(Math.min(1440, (endOf(event).getTime() - from) / 60000), start + 20) };
      });
      layoutDay(items);
      const column = h('div', {
        class: 'cal-col', 'data-day-index': i, role: 'button', tabindex: '0', 'aria-label': fmt(day, longDay),
        onpointerdown: (ev) => columnDown(i, ev), onkeydown: onActivate((target) => selectDay(day, target)),
      }, Array.from({ length: 24 }, (_, hour) => h('div', { class: `cal-hour-cell${isWeekend(day) || hour < 8 || hour >= 18 ? ' cal-off' : ''}` })));
      for (const item of items) {
        const e = item.event;
        const height = ((item.end - item.start) / 60) * HOUR;
        const node = colored(h('button', {
          class: `cal-event${selected === keyOf(e) ? ' cal-event--selected' : ''}${isPast(e) ? ' cal-event--past' : ''}${e.data.movable ? ' cal-event--movable' : ''}`, 'data-key': keyOf(e),
          onclick: (ev) => { ev.stopPropagation(); openEvent(e, ev.currentTarget); },
          onpointerdown: (ev) => startDrag(item, i, ev.currentTarget, ev, 'move'),
        },
          h('span', { class: 'cal-event__title' }, e.title),
          height >= 36 && h('span', { class: 'cal-event__meta' }, `${formatTime(e.start)} – ${formatTime(endOf(e))}`),
          height >= 56 && e.data.staff_name && h('span', { class: 'cal-event__meta' }, e.data.staff_name)), e);
        Object.assign(node.style, { top: `${(item.start / 60) * HOUR}px`, height: `${height - 2}px`, left: `calc(${(item.col / item.cols) * 100}% + 1px)`, width: `calc(${100 / item.cols}% - 4px)` });
        if (e.data.resizable) node.append(h('span', { class: 'cal-event__resize', 'aria-hidden': 'true', onpointerdown: (ev) => startDrag(item, i, node, ev, 'resize') }));
        column.append(node);
      }
      if (isSameDay(day, new Date())) column.append(h('div', { class: 'cal-now', 'aria-hidden': 'true' }));
      return column;
    }

    function timeView() {
      const row = (className, ...children) => {
        const node = h('div', { class: className }, ...children);
        node.style.setProperty('--cols', days.length);
        return node;
      };
      scroller = h('div', { class: 'cal-time-scroll' });
      const grid = row('cal-row cal-row--relative',
        h('div', { class: 'cal-hours-gutter' }, Array.from({ length: 23 }, (_, i) => {
          const label = h('span', { class: 'cal-hour' }, `${pad(i + 1)}:00`);
          label.style.top = `${(i + 1) * HOUR}px`;
          return label;
        })),
        days.map(timeColumn));
      grid.style.height = `${24 * HOUR}px`;
      scroller.append(grid);
      return [
        row('cal-row cal-row--head', h('div'), days.map((day) => h('button', { class: `cal-day-head${isSameDay(day, new Date()) ? ' cal-day-head--today' : ''}`, onclick: () => api.setView('day', day) },
          h('span', { class: 'cal-day-head__num' }, String(day.getDate())),
          h('span', { class: 'cal-day-head__name' }, fmt(day, { weekday: view === 'day' ? 'long' : 'short' }))))),
        row('cal-row cal-row--head', h('div', { class: 'cal-gutter-label' }, config.allDay), days.map((day) => {
          const items = eventsOn(day).filter((e) => e.allDay);
          return h('div', { class: 'cal-allday', role: 'button', tabindex: '-1', onclick: (ev) => selectDay(day, ev.currentTarget) },
            items.slice(0, 3).map((e) => chip(e, true)), items.length > 3 && more(items.length - 3, day));
        })),
        scroller,
      ];
    }

    function tick() {
      const now = new Date();
      const line = container.querySelector('.cal-now');
      if (line) line.style.top = `${((now.getHours() * 60 + now.getMinutes()) / 60) * HOUR}px`;
    }

    function render(keepScroll = true) {
      const top = keepScroll ? scroller?.scrollTop : undefined;
      let range;
      const first = new Date(current.getFullYear(), current.getMonth(), 1);
      if (view === 'day') range = [startOfDay(current)];
      else if (view === 'twodays') range = [startOfDay(current), addDays(current, 1)];
      else if (view === 'week') range = Array.from({ length: 7 }, (_, i) => addDays(monday(current), i));
      else if (view === 'agenda') range = Array.from({ length: new Date(current.getFullYear(), current.getMonth() + 1, 0).getDate() }, (_, i) => addDays(first, i));
      else range = Array.from({ length: 42 }, (_, i) => addDays(monday(first), i));
      days = view === 'week' && config.showWeekend === 'auto' ? range.filter((d) => !isWeekend(d) || eventsOn(d).length) : range;

      let title;
      const a = days[0];
      const b = days.at(-1);
      if (view === 'day') title = capitalize(fmt(current, { ...longDay, year: 'numeric' }));
      else if (view === 'month' || view === 'agenda') title = capitalize(fmt(current, { month: 'long', year: 'numeric' }));
      else if (a.getMonth() === b.getMonth()) title = `${a.getDate()} – ${b.getDate()} ${fmt(b, { month: 'long', year: 'numeric' })}`;
      else title = `${fmt(a, { day: 'numeric', month: 'short' })} – ${fmt(b, { day: 'numeric', month: 'short', year: 'numeric' })}`;
      heading.textContent = title;
      root.setAttribute('aria-label', title);

      scroller = null;
      const content = view === 'agenda' ? agenda() : view === 'month' ? monthView() : timeView();
      container.replaceChildren(...[content].flat());
      if (scroller) {
        const now = new Date();
        const hour = days.some((d) => isSameDay(d, now)) ? clamp(now.getHours() - 2, 0, 17) : 8;
        scroller.scrollTop = top ?? hour * HOUR;
      }
      tick();

      const end = new Date(range.at(-1));
      end.setHours(23, 59, 59, 999);
      const signature = `${range[0].getTime()}|${end.getTime()}`;
      if (signature !== lastRange) {
        lastRange = signature;
        custom(root, 'kotbo:range', { start: range[0], end });
      }
    }

    function navigate(date) {
      current = date;
      const value = isoDay(current);
      const changed = dateInput.value !== value;
      dateInput.value = value;
      render(false);
      if (changed) emit(dateInput, 'change');
    }

    function shift(direction) {
      const step = { day: 1, twodays: 2, week: 7 }[view];
      navigate(step ? addDays(current, step * direction) : new Date(current.getFullYear(), current.getMonth() + direction, 1));
    }

    const api = {
      setEvents(list) {
        load(list);
        render();
      },
      setDate(date) {
        navigate(typeof date === 'string' ? parseDate(date) ?? current : date);
      },
      setView(next, date) {
        view = next;
        const choice = root.querySelector('[data-kotbo-choice]');
        if (choice) setChoice(choice, view, true);
        navigate(date ?? current);
      },
      shortcut(event) {
        const key = event.key.toLowerCase();
        if (event.key === 'ArrowLeft') shift(-1);
        else if (event.key === 'ArrowRight') shift(1);
        else if (key === 't') navigate(new Date());
        else if (VIEW_KEYS[key]) api.setView(VIEW_KEYS[key]);
        else return;
        event.preventDefault();
      },
      tick,
    };

    root.querySelector('.cal-nav__today').addEventListener('click', () => navigate(new Date()));
    for (const arrow of root.querySelectorAll('[data-kotbo-step]')) arrow.addEventListener('click', () => shift(Number(arrow.dataset.kotboStep)));
    root.addEventListener('change', (event) => {
      if (!event.target.closest('[data-kotbo-choice]')) return;
      event.stopPropagation();
      api.setView(event.target.value);
    });
    container.addEventListener('pointerdown', (down) => {
      if (down.pointerType === 'mouse') return;
      const t0 = Date.now();
      const done = (up) => {
        window.removeEventListener('pointerup', done);
        window.removeEventListener('pointercancel', done);
        const dx = up.clientX - down.clientX;
        if (up.type === 'pointerup' && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(up.clientY - down.clientY) * 1.5 && Date.now() - t0 < 800) shift(dx < 0 ? 1 : -1);
      };
      window.addEventListener('pointerup', done);
      window.addEventListener('pointercancel', done);
    });

    root.kotboCalendar = api;
    root.kotbo = api;
    load(config.events);
    if (window.matchMedia('(max-width: 640px)').matches && !PHONE_VIEWS.includes(view)) {
      view = 'day';
      const choice = root.querySelector('[data-kotbo-choice]');
      if (choice) setChoice(choice, view, true);
    }
    dateInput.value = isoDay(current);
    render(false);
  }

  setInterval(() => {
    for (const root of document.querySelectorAll('[data-kotbo-calendar]')) root.kotboCalendar?.tick();
  }, 60000);

  /* ── Initialisation ───────────────────────────────────── */

  const INITS = [
    ['[data-kotbo-amount]', initAmount],
    ['[data-kotbo-drp]', initDrp],
    ['[data-kotbo-calendar]', initCalendar],
  ];

  /** Initialise les composants de `scope` qui ne le sont pas encore. */
  function init(scope = document) {
    for (const [selector, setup] of INITS) {
      const found = [...scope.querySelectorAll(selector)];
      if (scope.matches?.(selector)) found.push(scope);
      for (const node of found) if (!node.kotbo) setup(node);
    }
  }
  window.kotboForms = init;

  function start() {
    init();
    new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) if (node.nodeType === 1 && node.isConnected) init(node);
      }
    }).observe(document.documentElement, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else setTimeout(start);

  /* ── Délégation ───────────────────────────────────────── */

  // Les champs de recherche et les réglages internes ne portent aucune valeur de formulaire :
  // leurs événements ne doivent pas faire croire que le formulaire a changé.
  const INTERNAL = '.kotbo-sselect__input, .kotbo-mselect__input, [data-kotbo-color-modal] input';
  document.addEventListener('change', (event) => {
    if (event.target.matches(INTERNAL)) event.stopPropagation();
  }, true);

  document.addEventListener('input', (event) => {
    const target = event.target;
    if (target.matches('.kotbo-sselect__input')) {
      event.stopPropagation();
      const s = ss(target.closest('[data-kotbo-sselect]'));
      ssShow(s);
      ssFilter(s);
      ssClearable(s);
    } else if (target.matches('.kotbo-mselect__input')) {
      event.stopPropagation();
      msRefresh(ms(target.closest('[data-kotbo-mselect]')), true);
    } else if (target.matches('.kotbo-color-hue')) {
      event.stopPropagation();
      const modal = target.closest('[data-kotbo-color-modal]');
      colorFromHsv(modal, { ...colorState.get(modal).hsv, h: Number(target.value) });
    } else if (target.matches('.kotbo-color-hex-input')) {
      event.stopPropagation();
      colorFromHex(target.closest('[data-kotbo-color-modal]'), target.value);
    }
  }, true);

  // Sur la phase de capture : passer avant la fermeture des modales de kotbo.js.
  document.addEventListener('keydown', (event) => {
    const target = event.target;
    if (target.matches?.('.kotbo-sselect__input')) return ssKey(ss(target.closest('[data-kotbo-sselect]')), event);
    if (target.matches?.('.kotbo-mselect__input')) return msKey(ms(target.closest('[data-kotbo-mselect]')), event);
    if (target.matches?.('.kotbo-color-pad')) return padKey(target, event);
    if (target.matches?.('.kotbo-color-hex-input') && event.key === 'Enter') {
      event.preventDefault();
      return target.closest('[data-kotbo-color-modal]').querySelector('[data-kotbo-color-apply]').click();
    }
    const popover = target.closest?.('[data-kotbo-drp-panel][popover]');
    if (popover && event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      popover.hidePopover();
      popover.parentElement.querySelector('[popovertarget]').focus();
    }
  }, true);

  document.addEventListener('keydown', (event) => {
    const target = event.target;
    const radio = target.closest?.('[data-kotbo-choice] [role="radiogroup"]');
    if (radio) {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      const buttons = [...radio.querySelectorAll('[role="radio"]')];
      const from = Math.max(0, buttons.findIndex((b) => b.getAttribute('aria-checked') === 'true'));
      const next = buttons[(from + step + buttons.length) % buttons.length];
      next.focus();
      return setChoice(radio.parentElement, next.dataset.kotboValue);
    }
    // Raccourcis du calendrier : celui qui a le focus, sinon le premier de la page.
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    if (target.closest?.('input, textarea, select, [contenteditable="true"], [role="slider"], [role="tablist"], [popover]')) return;
    if (document.querySelector('.kotbo-modal:not([hidden])')) return;
    const calendar = target.closest?.('[data-kotbo-calendar]') ?? document.querySelector('[data-kotbo-calendar]');
    if (calendar?.offsetParent) calendar.kotboCalendar?.shortcut(event);
  });

  document.addEventListener('click', (event) => {
    const target = event.target;
    const choice = target.closest('[data-kotbo-choice] [data-kotbo-value]');
    if (choice) return setChoice(choice.closest('[data-kotbo-choice]'), choice.dataset.kotboValue);

    const sselect = target.closest('[data-kotbo-sselect]');
    if (sselect) {
      const s = ss(sselect);
      const option = target.closest('.kotbo-sselect__option');
      if (option) return ssSet(s, option.dataset.kotboValue);
      if (target.closest('.kotbo-sselect__create')) return ssCreate(s);
      if (target.closest('.kotbo-sselect__clear')) return ssSet(s, '');
      if (target === s.input) return ssShow(s);
      return;
    }

    const mselect = target.closest('[data-kotbo-mselect]');
    if (mselect) {
      const m = ms(mselect);
      if (m.input.disabled) return;
      const option = target.closest('.kotbo-mselect__option');
      if (option) return msToggle(m, option.dataset.kotboValue);
      const remove = target.closest('.kotbo-mselect__pill-remove');
      if (remove) {
        const id = remove.parentElement.dataset.kotboValue;
        msSet(m, msValues(m).filter((v) => v !== id));
        return m.input.focus();
      }
      if (target.closest('.kotbo-mselect__box')) {
        m.input.focus();
        msRefresh(m, true);
      }
      return;
    }

    const trigger = target.closest('[data-kotbo-color] .kotbo-color-trigger');
    if (trigger) return colorOpen(trigger.closest('[data-kotbo-color]'));

    const modal = target.closest('[data-kotbo-color-modal]');
    if (!modal) return;
    const swatch = target.closest('.kotbo-color-swatch');
    if (swatch) return colorFromHex(modal, swatch.dataset.kotboValue);
    if (target.closest('[data-kotbo-color-apply]')) {
      const { text, owner } = colorState.get(modal);
      const hex = normalizeHex(text);
      if (hex) colorSet(owner, hex);
    }
    if (target.closest('.kotbo-color-eyedropper')) {
      new window.EyeDropper().open().then(({ sRGBHex }) => colorFromHex(modal, sRGBHex), () => {});
    }
  });

  // La liste ne doit pas prendre le focus au champ de recherche.
  document.addEventListener('mousedown', (event) => {
    if (event.target.closest('.kotbo-sselect__menu, .kotbo-mselect__listbox, .kotbo-sselect__clear')) event.preventDefault();
  });

  document.addEventListener('pointerdown', (event) => {
    const area = event.target.closest('.kotbo-color-pad');
    if (!area) return;
    area.setPointerCapture(event.pointerId);
    padMove(area, event);
  });
  document.addEventListener('pointermove', (event) => {
    const area = event.buttons === 1 && event.target.closest?.('.kotbo-color-pad');
    if (area) padMove(area, event);
  });

  document.addEventListener('focusin', (event) => {
    if (event.target.matches('.kotbo-sselect__input')) ssShow(ss(event.target.closest('[data-kotbo-sselect]')));
    else if (event.target.matches('.kotbo-mselect__input')) msRefresh(ms(event.target.closest('[data-kotbo-mselect]')), true);
  });
  document.addEventListener('focusout', (event) => {
    const root = event.target.closest?.('[data-kotbo-sselect], [data-kotbo-mselect]');
    if (!root || root.contains(event.relatedTarget) || !root.isConnected) return;
    if (root.matches('[data-kotbo-sselect]')) ssClose(ss(root));
    else msRefresh(ms(root), false);
  });

  const reposition = () => {
    for (const menu of document.querySelectorAll('.kotbo-sselect__menu:popover-open')) ssPlace(ss(menu.closest('[data-kotbo-sselect]')));
    for (const panel of document.querySelectorAll('[data-kotbo-drp-panel]:popover-open')) panel.closest('[data-kotbo-drp]').kotbo.place();
  };
  window.addEventListener('scroll', reposition, true);
  window.addEventListener('resize', reposition);

  // Un champ caché ne suit pas `form.reset()` : on remet la valeur rendue par le serveur.
  document.addEventListener('reset', (event) => {
    setTimeout(() => {
      if (event.defaultPrevented) return;
      for (const root of event.target.querySelectorAll('[data-kotbo-default]')) {
        const value = root.dataset.kotboDefault;
        if (root.matches('[data-kotbo-choice]')) setChoice(root, value, true);
        else if (root.matches('[data-kotbo-sselect]')) ssSet(ss(root), value, true);
        else if (root.matches('[data-kotbo-mselect]')) msSet(ms(root), JSON.parse(value).map(String), true);
        else if (root.matches('[data-kotbo-color]')) colorSet(root, value, true);
        else root.kotbo?.reset(JSON.parse(value));
      }
    });
  });
})();
