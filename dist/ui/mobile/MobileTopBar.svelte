<script lang="ts">
  import type { Snippet } from 'svelte';
  import Papicon from '../../icons/Papicon.svelte';
  import { getMessages } from '../../config.svelte.js';
  import type { MobileShellBack } from './types.js';

  let {
    title,
    context = '',
    back = null,
    avatarUrl,
    accountOpen,
    lead,
    actions,
    onaccount,
  }: {
    title: string;
    context?: string;
    back?: MobileShellBack | null;
    avatarUrl: string;
    accountOpen: boolean;
    lead?: Snippet;
    actions?: Snippet;
    onaccount: () => void;
  } = $props();

  const msgs = $derived(getMessages());

  /** La barre se cache à la descente et revient à la remontée, pour laisser tout l'écran aux longues listes. */
  let hidden = $state(false);
  $effect(() => {
    let lastY = window.scrollY;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        const delta = y - lastY;
        if (Math.abs(delta) > 6 && y > 72) hidden = delta > 0;
        if (y <= 72) hidden = false;
        lastY = y;
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  });

  /** Les barres collantes des pages se calent sur cette variable. */
  $effect(() => {
    const root = document.documentElement.style;
    root.setProperty(
      '--app-navbar-height',
      hidden ? 'env(safe-area-inset-top, 0px)' : 'calc(3.25rem + env(safe-area-inset-top, 0px))',
    );
    return () => root.removeProperty('--app-navbar-height');
  });

  // Jamais de barre cachée après un changement de page.
  $effect(() => {
    void title;
    hidden = false;
  });
</script>

<header class="topbar" class:topbar--hidden={hidden}>
  {#if lead}
    {@render lead()}
  {:else}
    {#if back}
      <a
        class="topbar__lead"
        href={back.href ?? '#'}
        aria-label={msgs.mshell_back_to({ page: back.label })}
        onclick={(e) => {
          e.preventDefault();
          void back.onSelect();
        }}
      >
        <Papicon icon="arrow-left" size={20} />
      </a>
    {/if}
    <div class="topbar__heading">
      <h1 class="topbar__title">{title}</h1>
      {#if context}<p class="topbar__context">{context}</p>{/if}
    </div>
  {/if}

  <div class="topbar__trailing">
    {#if actions}{@render actions()}{/if}
    <button
      type="button"
      class="topbar__avatar"
      class:topbar__avatar--active={accountOpen}
      aria-haspopup="dialog"
      aria-expanded={accountOpen}
      aria-label={msgs.mshell_account_open()}
      onclick={onaccount}
    >
      <img src={avatarUrl} alt="" referrerpolicy="no-referrer" width="30" height="30" />
    </button>
  </div>
</header>

<div class="topbar-spacer" aria-hidden="true"></div>

<style>
  .topbar {
    position: fixed;
    z-index: 40;
    top: 0;
    right: 0;
    left: 0;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-height: calc(3.25rem + env(safe-area-inset-top, 0px));
    padding: env(safe-area-inset-top, 0px) max(0.5rem, env(safe-area-inset-right)) 0
      max(0.5rem, env(safe-area-inset-left));
    border-bottom: 1px solid var(--ms-border);
    background: color-mix(in srgb, var(--ms-surface) 86%, transparent);
    transition: transform 220ms ease;
    -webkit-backdrop-filter: blur(20px) saturate(1.6);
    backdrop-filter: blur(20px) saturate(1.6);
  }
  .topbar--hidden {
    transform: translateY(-100%);
  }
  .topbar__lead,
  .topbar__avatar {
    display: grid;
    width: 2.75rem;
    height: 2.75rem;
    flex: none;
    place-items: center;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: none;
    color: var(--ms-ink);
    -webkit-tap-highlight-color: transparent;
  }
  .topbar__lead:active {
    background: var(--ms-surface-2);
  }
  .topbar__lead:focus-visible,
  .topbar__avatar:focus-visible {
    outline: 2px solid var(--ms-accent);
    outline-offset: -2px;
  }
  .topbar__heading {
    min-width: 0;
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  .topbar__title {
    margin: 0;
    overflow: hidden;
    color: var(--ms-ink);
    font-size: 1rem;
    font-weight: 700;
    letter-spacing: -0.02em;
    line-height: 1.2;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .topbar__context {
    margin: 0;
    overflow: hidden;
    color: var(--ms-muted);
    font-size: 0.75rem;
    line-height: 1.3;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .topbar__trailing {
    display: flex;
    margin-left: auto;
    flex: none;
    align-items: center;
  }
  .topbar__avatar img {
    width: 1.875rem;
    height: 1.875rem;
    border-radius: 999px;
    object-fit: cover;
    transition: box-shadow 150ms ease;
  }
  .topbar__avatar--active img,
  .topbar__avatar:active img {
    box-shadow: 0 0 0 2px var(--ms-accent);
  }
  .topbar-spacer {
    height: calc(3.25rem + env(safe-area-inset-top, 0px));
  }
  @media (prefers-reduced-motion: reduce) {
    .topbar,
    .topbar__avatar img {
      transition: none;
    }
  }
</style>
