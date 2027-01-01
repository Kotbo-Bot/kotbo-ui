/**
 * Bulles d'aide aux couleurs du thème, à la place des `title` natifs.
 * Posée sur un conteneur : couvre ses `[title]` et ses boutons à icône seule.
 * `delay` : attente avant l'apparition, en millisecondes.
 */
export function tooltips(root: HTMLElement, { delay = 350 }: { delay?: number } = {}) {
  let target: HTMLElement | null = null;
  let title: string | null = null;
  let bubble: HTMLDivElement | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function hide() {
    clearTimeout(timer);
    bubble?.remove();
    // Le title natif revient : il sert aussi de nom accessible.
    if (target && title !== null && !target.hasAttribute('title')) target.setAttribute('title', title);
    target = bubble = title = null;
  }

  function show(event: Event) {
    const el = (event.target as Element).closest<HTMLElement>('[title], button[aria-label]');
    if (el === target) return;
    hide();
    if (!el || !root.contains(el)) return;
    const visible = el.innerText.trim();
    title = el.getAttribute('title');
    const text = title || (visible ? '' : el.getAttribute('aria-label'));
    target = el;
    el.removeAttribute('title');
    // Un libellé déjà lisible en entier ne se répète pas.
    if (!text || (text === visible && el.scrollWidth <= el.clientWidth)) return;
    timer = setTimeout(() => {
      bubble = document.createElement('div');
      bubble.className = 'app-tooltip';
      bubble.setAttribute('role', 'tooltip');
      bubble.textContent = text;
      document.body.append(bubble);
      const rect = el.getBoundingClientRect();
      const { offsetWidth: width, offsetHeight: height } = bubble;
      const below = rect.bottom + 8;
      bubble.style.top = `${below + height > window.innerHeight - 8 ? rect.top - 8 - height : below}px`;
      bubble.style.left = `${Math.max(8, Math.min(rect.left + (rect.width - width) / 2, window.innerWidth - width - 8))}px`;
    }, delay);
  }

  const over = (event: PointerEvent) => event.pointerType === 'mouse' && show(event);
  const focus = (event: FocusEvent) => (event.target as Element).matches(':focus-visible') && show(event);

  root.addEventListener('pointerover', over);
  root.addEventListener('pointerleave', hide);
  root.addEventListener('pointerdown', hide, true);
  root.addEventListener('focusin', focus);
  root.addEventListener('focusout', hide);
  window.addEventListener('scroll', hide, true);

  return {
    destroy() {
      hide();
      root.removeEventListener('pointerover', over);
      root.removeEventListener('pointerleave', hide);
      root.removeEventListener('pointerdown', hide, true);
      root.removeEventListener('focusin', focus);
      root.removeEventListener('focusout', hide);
      window.removeEventListener('scroll', hide, true);
    },
  };
}
