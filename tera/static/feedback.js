// Retours à l'utilisateur : toasts, confirmation, modifications non enregistrées, actualisation.
;(() => {
  const icons = { success: 'check_circle', error: 'error', warning: 'warning', info: 'info' };
  const MAX_VISIBLE = 4;
  const UNDO_DURATION = 6000;

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  /* ── Toasts ─────────────────────────────────────────────── */

  const toasts = new Map();

  function container() {
    let box = document.querySelector('.kotbo-toast-container');
    if (!box) {
      box = element('div', 'kotbo-toast-container');
      box.setAttribute('aria-live', 'polite');
      box.setAttribute('aria-relevant', 'additions');
      document.body.append(box);
    }
    return box;
  }

  function icon(name) {
    const source = document.querySelector('template[data-kotbo-toast-icons]')?.content.querySelector(`[data-icon="${name}"] > *`);
    return source ? source.cloneNode(true) : null;
  }

  function stop(item) {
    if (!item.handle) return;
    clearTimeout(item.handle);
    item.handle = null;
    item.remaining = Math.max(0, item.remaining - (Date.now() - item.startedAt));
  }

  function run(id) {
    const item = toasts.get(id);
    if (!item || item.handle || item.remaining <= 0 || item.hovered || item.focused) return;
    item.startedAt = Date.now();
    item.handle = setTimeout(() => remove(id), item.remaining);
  }

  function schedule(id, duration) {
    const item = toasts.get(id);
    stop(item);
    item.remaining = duration;
    run(id);
  }

  function sync(id) {
    const item = toasts.get(id);
    if (!item) return;
    const paused = item.hovered || item.focused;
    const countdown = item.node.querySelector('.kotbo-toast__countdown');
    if (countdown) countdown.style.animationPlayState = paused ? 'paused' : 'running';
    if (paused) stop(item);
    else run(id);
  }

  let counter = 0;

  function push(message, type, duration, action, pending) {
    const box = container();
    const id = `kotbo-toast-${++counter}`;
    const node = element('div', `kotbo-toast kotbo-toast--${type}`);
    node.id = id;
    if (type === 'error') node.setAttribute('role', 'alert');
    if (pending && duration > 0) {
      const countdown = element('span', 'kotbo-toast__countdown');
      countdown.style.animationDuration = `${duration}ms`;
      countdown.setAttribute('aria-hidden', 'true');
      node.append(countdown);
    }
    const mark = element('span', 'kotbo-toast__icon');
    const svg = icon(type);
    if (svg) mark.append(svg);
    node.append(mark, element('p', 'kotbo-toast__msg', message));
    if (action) {
      const button = element('button', 'kotbo-toast__action', action.label);
      button.type = 'button';
      button.addEventListener('click', async () => {
        try {
          await action.onClick();
        } catch (error) {
          console.error('Toast action failed:', error);
        }
        remove(id);
      });
      node.append(button);
    }
    const close = element('button', 'kotbo-toast__close');
    close.type = 'button';
    close.setAttribute('aria-label', box.dataset.closeLabel || 'Fermer');
    close.append(icon('close') || '×');
    close.addEventListener('click', () => remove(id));
    node.append(close);

    const item = { node, type, message, pending, handle: null, remaining: 0, startedAt: 0, hovered: false, focused: false };
    node.addEventListener('mouseenter', () => { item.hovered = true; sync(id); });
    node.addEventListener('mouseleave', () => { item.hovered = false; sync(id); });
    node.addEventListener('focusin', () => { item.focused = true; sync(id); });
    node.addEventListener('focusout', (event) => { item.focused = node.contains(event.relatedTarget); sync(id); });
    toasts.set(id, item);
    box.append(node);
    while (toasts.size > MAX_VISIBLE) remove(toasts.keys().next().value);
    schedule(id, duration);
    return id;
  }

  async function commit(pending) {
    if (pending.done) return;
    pending.done = true;
    try {
      await pending.commit();
      pending.resolve(true);
    } catch (error) {
      console.error('Undoable action failed:', error);
      pending.onError?.(error);
      if (!pending.quietError) add(document.querySelector('.kotbo-toast-container')?.dataset.failedLabel || "L'action a échoué.", 'error');
      pending.resolve(false);
    }
  }

  function remove(id) {
    const item = toasts.get(id);
    if (!item) return;
    stop(item);
    toasts.delete(id);
    item.node.remove();
    if (item.pending) commit(item.pending);
  }

  function add(message, type = 'info', duration = 5000, action) {
    if (!Object.hasOwn(icons, type)) type = 'info';
    message = String(message);
    for (const [id, item] of toasts) {
      // Un toast retiré du DOM par un échange de page ne compte plus.
      if (!item.node.isConnected) remove(id);
      else if (!item.pending && item.type === type && item.message === message) return schedule(id, duration), id;
    }
    return push(message, type, duration, action);
  }

  window.kotboToast = {
    add,
    remove,
    success: (message, duration, action) => add(message, 'success', duration, action),
    error: (message, duration, action) => add(message, 'error', duration, action),
    info: (message, duration, action) => add(message, 'info', duration, action),
    warning: (message, duration, action) => add(message, 'warning', duration, action),
    /** `commit` n'est appelé qu'à l'expiration ou à la fermeture ; « Annuler » l'empêche. */
    undoable(message, options) {
      return new Promise((resolve) => {
        const pending = { ...options, resolve, done: false };
        push(String(message), 'success', options.duration ?? UNDO_DURATION, {
          label: container().dataset.undoLabel || 'Annuler',
          onClick() {
            if (pending.done) return;
            pending.done = true;
            pending.onUndo?.();
            resolve(false);
          },
        }, pending);
      });
    },
  };

  window.addEventListener('pagehide', () => {
    for (const [id, item] of [...toasts]) if (item.pending) remove(id);
  });

  // En-tête htmx : `HX-Trigger: {"kotboToast": {"type": "success", "message": "…"}}`.
  document.addEventListener('kotboToast', (event) => {
    const { message, type, duration } = event.detail || {};
    if (message) add(message, type, duration);
  });

  function flashes() {
    for (const node of document.querySelectorAll('[data-kotbo-flash]')) {
      const { kotboFlash: type, duration } = node.dataset;
      const message = node.textContent;
      node.remove();
      // Le délai laisse la région `aria-live` s'installer avant qu'on y écrive.
      setTimeout(() => add(message, type, Number(duration ?? 5000)), 100);
    }
  }

  /* ── Confirmation ───────────────────────────────────────── */

  function confirmBusy(form, busy) {
    const button = form.querySelector('[type="submit"]');
    button.querySelector('.btn-spinner')?.remove();
    if (busy) {
      const spinner = element('span', 'btn-spinner');
      spinner.setAttribute('aria-hidden', 'true');
      button.prepend(spinner);
      button.setAttribute('aria-busy', 'true');
    } else {
      button.removeAttribute('aria-busy');
    }
    const input = form.querySelector('[data-kotbo-require]');
    button.disabled = busy || (!!input && input.value !== input.dataset.kotboRequire);
  }

  function confirmClose(modal) {
    // La pile des modales appartient à kotbo.js : on passe par son bouton de fermeture.
    if (!modal.hidden) modal.querySelector('[data-kotbo-close]').click();
  }

  document.addEventListener('click', (event) => {
    const opener = event.target.closest('[data-kotbo-open]');
    if (!opener) return;
    const modal = document.getElementById(opener.dataset.kotboOpen);
    if (!modal?.hasAttribute('data-kotbo-confirm')) return;
    const form = modal.querySelector('form');
    const input = form.querySelector('[data-kotbo-require]');
    if (input) input.value = '';
    confirmBusy(form, false);
    modal.querySelector('[data-autofocus]')?.focus();
  });

  document.addEventListener('input', (event) => {
    const input = event.target.closest('[data-kotbo-require]');
    if (input) input.form.querySelector('[type="submit"]').disabled = input.value !== input.dataset.kotboRequire;
  });

  document.addEventListener('submit', (event) => {
    const form = event.target;
    const modal = form.closest('[data-kotbo-confirm]');
    if (!modal) return;
    const handled = event.defaultPrevented; // htmx écoute sur le formulaire et passe avant.
    const confirm = new CustomEvent('kotbo:confirm', {
      bubbles: true,
      cancelable: true,
      detail: { form, close: () => confirmClose(modal) },
    });
    const keep = !modal.dispatchEvent(confirm);
    if (keep || handled || form.hasAttribute('action')) {
      if (keep) event.preventDefault();
      confirmBusy(form, true);
    } else {
      event.preventDefault();
      confirmClose(modal);
    }
  });

  /* ── Modifications non enregistrées ─────────────────────── */

  const snapshots = new WeakMap();
  let owner = null; // { id, label, onSave, onReset, form? }
  let saving = false;
  let restoring = false;

  const controls = (form) => [...form.elements].filter((el) => !['button', 'submit', 'reset', 'image', 'fieldset'].includes(el.type) && el.tagName !== 'BUTTON');

  function read(el) {
    if (el.type === 'checkbox' || el.type === 'radio') return el.checked;
    if (el.type === 'select-multiple') return JSON.stringify([...el.options].map((o) => o.selected));
    return el.value;
  }

  const snapshot = (form) => snapshots.set(form, controls(form).map((el) => [el, read(el)]));

  function changed(form) {
    const saved = snapshots.get(form);
    const now = controls(form);
    return now.length !== saved.length || now.some((el, i) => el !== saved[i][0] || read(el) !== saved[i][1]);
  }

  function restore(form) {
    restoring = true;
    for (const [el, value] of snapshots.get(form)) {
      if (read(el) === value) continue;
      if (el.type === 'checkbox' || el.type === 'radio') el.checked = value;
      else if (el.type === 'select-multiple') JSON.parse(value).forEach((on, i) => (el.options[i].selected = on));
      else el.value = value;
      const toggle = el.type === 'hidden' ? el.previousElementSibling : null;
      if (toggle?.matches('[data-kotbo-toggle]')) {
        toggle.setAttribute('aria-checked', value);
        toggle.classList.toggle('kotbo-switch--checked', value === 'true');
      }
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
    restoring = false;
  }

  function render() {
    for (const bar of document.querySelectorAll('[data-kotbo-unsaved]')) {
      const form = bar.dataset.kotboUnsaved;
      const mine = owner && (!form || owner.id === form);
      bar.hidden = !(mine || bar.hasAttribute('data-visible'));
      const subtitle = bar.querySelector('.unsaved-bar__subtitle');
      const text = bar.dataset.subtitle || (mine && owner.label) || '';
      if (subtitle.textContent !== text) subtitle.textContent = text;
      subtitle.hidden = !text;
      for (const button of bar.querySelectorAll('button')) button.disabled = saving;
      bar.querySelector('[data-kotbo-idle]').style.display = saving ? 'none' : 'contents';
      bar.querySelector('[data-kotbo-saving]').style.display = saving ? 'contents' : 'none';
    }
  }

  function track(action) {
    document.dispatchEvent(new CustomEvent('kotbo:unsaved', { detail: { action } }));
  }

  function clear() {
    owner = null;
    saving = false;
    render();
  }

  function saved() {
    if (owner?.form) snapshot(owner.form);
    track('save');
    clear();
  }

  function failed() {
    saving = false;
    track('save_failed');
    render();
  }

  window.kotboUnsaved = {
    register({ id, label = '', onSave, onReset }) {
      owner = { id: id ?? label, label, onSave, onReset };
      render();
    },
    release(id) {
      if (owner?.id === id) clear();
    },
    clear,
    saved,
    failed,
    async save() {
      if (!owner || saving) return false;
      // Un formulaire passe à « Enregistrement » à son événement `submit`, donc après validation.
      if (owner.form) return owner.form.requestSubmit(), true;
      if (!owner.onSave) return false;
      const current = owner;
      saving = true;
      render();
      try {
        if ((await current.onSave()) === false) return failed(), false;
        if (owner === current) saved();
        return true;
      } catch (error) {
        console.error('Save failed:', error);
        failed();
        return false;
      }
    },
    reset() {
      if (!owner) return;
      track('discard');
      if (owner.form) restore(owner.form);
      else owner.onReset?.();
      clear();
    },
    canNavigate: () => !owner,
    get isDirty() {
      return !!owner;
    },
  };

  function check(event) {
    const form = event.target.form;
    if (restoring || !form || !snapshots.has(form)) return;
    if (changed(form)) {
      const label = document.querySelector(`[data-kotbo-unsaved="${CSS.escape(form.id)}"]`)?.dataset.subtitle;
      owner = { id: form.id, label: label || form.getAttribute('aria-label') || '', form };
      render();
    } else if (owner?.form === form) {
      clear();
    }
  }

  document.addEventListener('input', check);
  document.addEventListener('change', check);
  document.addEventListener('reset', (event) => setTimeout(() => check({ target: { form: event.target } })));

  document.addEventListener('submit', (event) => {
    if (owner?.form !== event.target) return;
    saving = true;
    render();
  });

  document.addEventListener('click', (event) => {
    if (event.target.closest('[data-kotbo-unsaved-save]')) window.kotboUnsaved.save();
    else if (event.target.closest('[data-kotbo-unsaved-reset]')) {
      const bar = event.target.closest('[data-kotbo-unsaved]');
      window.kotboUnsaved.reset();
      // Une barre forcée par `visible` sans registre : l'application écoute ce clic.
      bar.dispatchEvent(new CustomEvent('kotbo:unsaved-reset', { bubbles: true }));
    }
  });

  /* ── Actualisation et htmx ──────────────────────────────── */

  window.kotboBusy = (button, busy) => {
    button.setAttribute('aria-busy', busy);
    button.querySelector('.kotbo-refresh-btn__icon')?.classList.toggle('kotbo-refresh-btn__icon--spin', busy);
  };

  document.addEventListener('htmx:beforeRequest', (event) => {
    const elt = event.detail.elt;
    if (elt.matches?.('.kotbo-refresh-btn')) window.kotboBusy(elt, true);
  });

  document.addEventListener('htmx:afterRequest', (event) => {
    const { elt, successful } = event.detail;
    if (elt.matches?.('.kotbo-refresh-btn')) window.kotboBusy(elt, false);
    const modal = elt.closest?.('[data-kotbo-confirm]');
    if (modal && elt.matches('form')) {
      if (successful) confirmClose(modal);
      else confirmBusy(elt, false);
    }
    if (owner?.form && owner.form === elt) {
      if (successful) saved();
      else failed();
    }
  });

  /* ── HTML présent au chargement ou injecté ensuite ──────── */

  function scan() {
    flashes();
    for (const bar of document.querySelectorAll('[data-kotbo-unsaved]')) {
      const form = bar.dataset.kotboUnsaved && document.getElementById(bar.dataset.kotboUnsaved);
      if (form && !snapshots.has(form)) snapshot(form);
    }
    if (owner?.form && !owner.form.isConnected) clear();
  }

  let queued = false;
  function start() {
    scan();
    new MutationObserver(() => {
      if (queued) return;
      queued = true;
      queueMicrotask(() => { queued = false; scan(); });
    }).observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
