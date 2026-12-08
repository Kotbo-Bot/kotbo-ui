/** Avale le clic que le navigateur émet après un glisser. */
function suppressNextClick() {
  const stop = (e: Event) => {
    e.stopPropagation();
    e.preventDefault();
  };
  window.addEventListener('click', stop, { capture: true, once: true });
  setTimeout(() => window.removeEventListener('click', stop, true));
}

/**
 * Suit un pointeur jusqu'au relâchement. `move` ne part qu'au-delà du seuil ;
 * `end` reçoit null si le geste est annulé (défilement tactile, Échap).
 */
export function trackPointer(
  event: PointerEvent,
  handlers: { move?: (e: PointerEvent) => void; end: (e: PointerEvent | null, moved: boolean) => void },
  threshold = 4,
) {
  let moved = false;
  const move = (e: PointerEvent) => {
    if (e.pointerId !== event.pointerId) return;
    if (!moved && Math.hypot(e.clientX - event.clientX, e.clientY - event.clientY) < threshold) return;
    moved = true;
    handlers.move?.(e);
  };
  const finish = (e: PointerEvent | null) => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', cancel);
    window.removeEventListener('keydown', key, true);
    if (e && moved) suppressNextClick();
    handlers.end(e, moved);
  };
  const up = (e: PointerEvent) => e.pointerId === event.pointerId && finish(e);
  const cancel = (e: PointerEvent) => e.pointerId === event.pointerId && finish(null);
  const key = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    e.stopPropagation();
    finish(null);
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', cancel);
  window.addEventListener('keydown', key, true);
}
