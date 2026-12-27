// Comportements des composants Tera. Délégation sur `document` : compatible avec du HTML injecté après coup.
(() => {
  const opened = [];
  const focusable = 'a[href], button:not([disabled]), input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  function open(modal, trigger) {
    if (!modal || !modal.hidden) return;
    modal.hidden = false;
    opened.push({ modal, trigger });
    document.body.style.overflow = 'hidden';
    modal.querySelector('[role="dialog"]').focus();
  }

  function close() {
    const top = opened.pop();
    if (!top) return;
    top.modal.hidden = true;
    if (!opened.length) document.body.style.overflow = '';
    top.trigger?.focus();
  }

  function selectTab(tab) {
    for (const other of tab.parentElement.querySelectorAll('[role="tab"]')) {
      const selected = other === tab;
      other.setAttribute('aria-selected', selected);
      other.tabIndex = selected ? 0 : -1;
      other.classList.toggle('active', selected);
      const panel = document.getElementById(other.getAttribute('aria-controls'));
      if (panel) panel.hidden = !selected;
    }
  }

  document.addEventListener('click', (event) => {
    const target = event.target;
    const opener = target.closest('[data-kotbo-open]');
    if (opener) return open(document.getElementById(opener.dataset.kotboOpen), opener);
    if (target.closest('[data-kotbo-close]')) return close();

    const tab = target.closest('[data-kotbo-tabs] [role="tab"]');
    if (tab) return selectTab(tab);

    const toggle = target.closest('[data-kotbo-toggle]');
    if (toggle) {
      const checked = toggle.getAttribute('aria-checked') !== 'true';
      toggle.setAttribute('aria-checked', checked);
      toggle.classList.toggle('kotbo-switch--checked', checked);
      const input = toggle.nextElementSibling;
      if (input?.type === 'hidden') {
        input.value = checked;
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }
      return;
    }

    const menu = target.closest('[data-kotbo-menu]');
    const sidebar = document.getElementById('dash-sidebar');
    if (menu) {
      menu.setAttribute('aria-expanded', sidebar.classList.toggle('dash-sidebar--open'));
    } else if (sidebar && !sidebar.contains(target)) {
      sidebar.classList.remove('dash-sidebar--open');
      document.querySelector('[data-kotbo-menu]')?.setAttribute('aria-expanded', 'false');
    }
  });

  document.addEventListener('keydown', (event) => {
    const tab = event.target.closest?.('[data-kotbo-tabs] [role="tab"]');
    if (tab && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      const tabs = [...tab.parentElement.querySelectorAll('[role="tab"]')];
      const next = tabs[(tabs.indexOf(tab) + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
      next.focus();
      return selectTab(next);
    }
    const top = opened.at(-1);
    if (!top) return;
    if (event.key === 'Escape') return close();
    if (event.key !== 'Tab') return;
    const items = [...top.modal.querySelectorAll(focusable)];
    const edge = event.shiftKey ? items[0] : items.at(-1);
    if (document.activeElement === edge || !top.modal.contains(document.activeElement)) {
      event.preventDefault();
      (event.shiftKey ? items.at(-1) : items[0])?.focus();
    }
  });
})();
