<!--
  Popover adaptatif : un bouton et son panneau. Sur téléphone (store `isPhone`) le panneau devient
  une BottomSheet ; ailleurs, un popover ancré au bouton (sorti dans <body>, replacé seul).
  Il se ferme à Échap, au clic dehors ou via `close()` fourni aux enfants ; le focus revient au bouton.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { floatingPanel } from '../actions/floatingPanel.js';
  import { isPhone } from '../stores/media.js';
  import BottomSheet from './BottomSheet.svelte';
  import Papicon from '../icons/Papicon.svelte';

  type Props = {
    /** Texte du bouton ; sert aussi de titre à la feuille sur téléphone si `title` manque. */
    label: string;
    /** Titre de la feuille sur téléphone. */
    title?: string;
    triggerClass?: string;
    align?: 'start' | 'end';
    /** Cran d'ouverture de la feuille sur téléphone. */
    sheetStart?: 'full' | 'half';
    /** Feuille plein écran sans en-tête (recherche). */
    immersive?: boolean;
    /** Ouvert ou non ; liable pour piloter le popover de l'extérieur. */
    open?: boolean;
    /** Bouton inactif ; un panneau ouvert se ferme. */
    disabled?: boolean;
    /** Infobulle du bouton (`title` est déjà le titre de la feuille). */
    hint?: string;
    /** Remplace le contenu du bouton (le chevron reste). */
    trigger?: Snippet<[{ open: boolean }]>;
    children: Snippet<[() => void]>;
  };

  let {
    label,
    title,
    triggerClass = 'btn btn-tonal',
    align = 'end',
    sheetStart = 'full',
    immersive = false,
    open = $bindable(false),
    disabled = false,
    hint,
    trigger,
    children,
  }: Props = $props();

  const id = `adaptive-popover-${Math.random().toString(36).slice(2, 9)}`;
  let button = $state<HTMLButtonElement | null>(null);
  let panel = $state<HTMLDivElement | null>(null);

  function close() {
    if (!open) return;
    open = false;
    button?.focus();
  }

  $effect(() => {
    if (disabled) open = false;
  });

  $effect(() => {
    if (!open || $isPhone) return;
    // composedPath et non contains : un choix peut retirer son bouton du DOM avant que l'on regarde.
    const onDown = (event: Event) => {
      const path = event.composedPath();
      if (panel && button && !path.includes(panel) && !path.includes(button)) open = false;
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  });
</script>

<div class="adaptive-popover">
  <button
    bind:this={button}
    type="button"
    class={triggerClass}
    title={hint}
    {disabled}
    aria-haspopup="dialog"
    aria-expanded={open}
    aria-controls={open && !$isPhone ? id : undefined}
    onclick={() => (open = !open)}
  >
    {#if trigger}
      {@render trigger({ open })}
    {:else}
      <span class="truncate">{label}</span>
    {/if}
    <span class="adaptive-popover__chevron" class:adaptive-popover__chevron--open={open} aria-hidden="true">
      <Papicon icon="chevron-down" size={14} />
    </span>
  </button>
</div>

{#if $isPhone}
  <BottomSheet {open} title={title ?? label} start={sheetStart} {immersive} onclose={close}>
    {@render children(close)}
  </BottomSheet>
{:else if open}
  <div
    bind:this={panel}
    {id}
    role="dialog"
    aria-label={title ?? label}
    class="adaptive-popover__panel"
    use:floatingPanel={{ anchor: button, align }}
  >
    {@render children(close)}
  </div>
{/if}

<style>
  .adaptive-popover {
    display: flex;
    min-width: 0;
  }

  .adaptive-popover > button {
    width: 100%;
    min-width: 0;
  }

  .adaptive-popover__chevron {
    display: inline-flex;
    flex-shrink: 0;
    transition: transform 220ms cubic-bezier(0.34, 1.4, 0.64, 1);
  }

  .adaptive-popover__chevron--open {
    transform: rotate(180deg);
  }

  .adaptive-popover__panel {
    z-index: var(--layer-popover, 15000);
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    width: max-content;
    min-width: 13rem;
    max-width: min(22rem, calc(100vw - 2rem));
    padding: 0.625rem;
    overflow-y: auto;
    border-radius: 1.25rem;
    border: 1px solid var(--color-outline-variant, var(--outline-variant));
    background: var(--color-surface-container-lowest, var(--surface-container-lowest));
    box-shadow: 0 18px 40px -16px rgba(0, 0, 0, 0.45);
    animation: adaptive-popover-in 240ms cubic-bezier(0.34, 1.45, 0.5, 1);
  }

  /* Le calendrier à deux colonnes dépasse le plafond des menus. */
  .adaptive-popover__panel:has(:global(.drp)) {
    max-width: calc(100vw - 2rem);
  }

  @keyframes adaptive-popover-in {
    from {
      opacity: 0;
      transform: translateY(-0.5rem) scale(0.96);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .adaptive-popover__chevron {
      transition: none;
    }
    .adaptive-popover__panel {
      animation: none;
    }
  }
</style>
