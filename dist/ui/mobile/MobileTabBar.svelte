<script lang="ts">
  import Papicon from '../../icons/Papicon.svelte';
  import { getMessages } from '../../config.svelte.js';
  import type { MobileNavItem } from './types.js';

  let {
    tabs,
    activeId = null,
    moreOpen,
    navLabel,
    editable,
    onselect,
    onmore,
    onedit,
  }: {
    tabs: MobileNavItem[];
    activeId?: string | null;
    moreOpen: boolean;
    navLabel: string;
    editable: boolean;
    onselect: (item: MobileNavItem) => void;
    onmore: () => void;
    onedit: () => void;
  } = $props();

  const msgs = $derived(getMessages());

  /** Le clavier virtuel réduit la fenêtre visuelle : on masque la barre pour ne pas la laisser flotter. */
  let keyboardOpen = $state(false);
  $effect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const onResize = () => (keyboardOpen = window.innerHeight - viewport.height > 160);
    viewport.addEventListener('resize', onResize);
    onResize();
    return () => viewport.removeEventListener('resize', onResize);
  });

  /** Appui long sur la barre = éditeur d'onglets ; le toucher qui le termine ne navigue pas. */
  const LONG_PRESS_MS = 500;
  const SLOP = 10;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let origin = { x: 0, y: 0 };
  let fired = false;

  function cancel() {
    if (timer !== null) clearTimeout(timer);
    timer = null;
  }
  function consume(): boolean {
    const was = fired;
    fired = false;
    return was;
  }
  function down(e: PointerEvent) {
    if (!editable || e.pointerType === 'mouse') return;
    fired = false;
    origin = { x: e.clientX, y: e.clientY };
    cancel();
    timer = setTimeout(() => {
      timer = null;
      fired = true;
      navigator.vibrate?.(12);
      onedit();
    }, LONG_PRESS_MS);
  }
  function move(e: PointerEvent) {
    if (timer === null) return;
    if (Math.abs(e.clientX - origin.x) > SLOP || Math.abs(e.clientY - origin.y) > SLOP) cancel();
  }

  function click(e: MouseEvent, item: MobileNavItem) {
    if (item.href) e.preventDefault();
    if (consume()) return;
    onselect(item);
  }
</script>

{#if tabs.length > 0}
  <nav
    class="tabbar"
    class:tabbar--hidden={keyboardOpen}
    aria-label={navLabel}
    aria-hidden={keyboardOpen}
    inert={keyboardOpen}
    onpointerdown={down}
    onpointermove={move}
    onpointerup={cancel}
    onpointercancel={cancel}
    oncontextmenu={(e) => editable && e.preventDefault()}
  >
    {#each tabs as tab (tab.id)}
      {@const active = !moreOpen && activeId === tab.id}
      {#if tab.href}
        <a
          href={tab.href}
          class="tabbar__tab"
          class:tabbar__tab--active={active}
          aria-current={active ? 'page' : undefined}
          onclick={(e) => click(e, tab)}
        >
          {@render tabInner(tab)}
        </a>
      {:else}
        <button
          type="button"
          class="tabbar__tab"
          class:tabbar__tab--active={active}
          aria-current={active ? 'page' : undefined}
          onclick={(e) => click(e, tab)}
        >
          {@render tabInner(tab)}
        </button>
      {/if}
    {/each}

    <button
      type="button"
      class="tabbar__tab"
      class:tabbar__tab--active={moreOpen}
      aria-expanded={moreOpen}
      aria-haspopup="dialog"
      onclick={() => !consume() && onmore()}
    >
      <span class="tabbar__glyph"><Papicon icon={moreOpen ? 'x' : 'menu'} size={20} /></span>
      <span class="tabbar__label">{msgs.mshell_more()}</span>
    </button>
  </nav>
{/if}

{#snippet tabInner(tab: MobileNavItem)}
  {@const badge = tab.badge ?? 0}
  <span class="tabbar__glyph">
    <Papicon icon={tab.icon ?? 'circle'} size={20} />
    {#if badge > 0}
      <span class="tabbar__badge" aria-hidden="true">{badge > 9 ? '9+' : badge}</span>
    {/if}
  </span>
  <span class="tabbar__label">{tab.shortLabel ?? tab.label}</span>
  {#if badge > 0}<span class="sr-only">{badge}</span>{/if}
{/snippet}

<style>
  .tabbar {
    position: fixed;
    z-index: 45;
    right: 0;
    bottom: 0;
    left: 0;
    display: grid;
    grid-auto-columns: minmax(0, 1fr);
    grid-auto-flow: column;
    align-items: stretch;
    padding: 0.125rem max(0px, env(safe-area-inset-right)) env(safe-area-inset-bottom, 0px)
      max(0px, env(safe-area-inset-left));
    border-top: 1px solid var(--ms-border);
    background: color-mix(in srgb, var(--ms-surface) 88%, transparent);
    transition: transform 200ms ease, opacity 200ms ease;
    -webkit-backdrop-filter: blur(20px) saturate(1.6);
    backdrop-filter: blur(20px) saturate(1.6);
    -webkit-touch-callout: none;
    user-select: none;
  }
  .tabbar--hidden {
    opacity: 0;
    pointer-events: none;
    transform: translateY(100%);
  }
  .tabbar__tab {
    position: relative;
    display: flex;
    min-width: 0;
    min-height: 3rem;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.125rem;
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    color: var(--ms-muted);
    text-decoration: none;
    transition: color 150ms ease;
    -webkit-tap-highlight-color: transparent;
  }
  .tabbar__tab:focus-visible {
    outline: 2px solid var(--ms-accent);
    outline-offset: -4px;
    border-radius: 0.75rem;
  }
  .tabbar__tab--active {
    color: var(--ms-ink);
  }
  /* Une pastille derrière l'icône : la couleur seule ne se lit pas en plein soleil. */
  .tabbar__glyph {
    position: relative;
    display: grid;
    width: 3.25rem;
    height: 1.75rem;
    place-items: center;
    border-radius: 999px;
    transition: background-color 150ms ease, transform 150ms ease;
  }
  .tabbar__tab--active .tabbar__glyph {
    background: color-mix(in srgb, var(--ms-accent) 16%, transparent);
    color: var(--ms-accent);
  }
  .tabbar__tab:active .tabbar__glyph {
    transform: scale(0.94);
  }
  .tabbar__label {
    max-width: 100%;
    overflow: hidden;
    padding: 0 0.125rem;
    font-size: 0.6875rem;
    font-weight: 500;
    line-height: 1rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .tabbar__tab--active .tabbar__label {
    font-weight: 600;
  }
  .tabbar__badge {
    position: absolute;
    top: -0.125rem;
    right: 0.5rem;
    display: grid;
    min-width: 1.125rem;
    height: 1.125rem;
    padding: 0 0.25rem;
    place-items: center;
    border: 2px solid var(--ms-surface);
    border-radius: 999px;
    background: var(--ms-accent);
    color: var(--ms-accent-ink);
    font-size: 0.6875rem;
    font-weight: 600;
    line-height: 1;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  @media (max-height: 460px) and (orientation: landscape) {
    .tabbar__label {
      display: none;
    }
    .tabbar__tab {
      min-height: 2.75rem;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .tabbar,
    .tabbar__tab,
    .tabbar__glyph {
      transition: none;
    }
    .tabbar__tab:active .tabbar__glyph {
      transform: none;
    }
  }
</style>
