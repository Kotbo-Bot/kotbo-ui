<script lang="ts">
  import Papicon from '../../icons/Papicon.svelte';
  import BottomSheet from '../BottomSheet.svelte';
  import { getMessages } from '../../config.svelte.js';
  import { filterNavItems } from '../../utils/mobileTabs.js';
  import { MOBILE_VARS, type MobileNavGroup, type MobileNavItem } from './types.js';
  import type { Snippet } from 'svelte';

  let {
    open,
    groups,
    activeId = null,
    pinnedIds = [],
    canEditTabs,
    top,
    onselect,
    ontogglepin,
    onedittabs,
    onclose,
  }: {
    open: boolean;
    groups: MobileNavGroup[];
    activeId?: string | null;
    pinnedIds?: string[];
    canEditTabs: boolean;
    top?: Snippet;
    onselect: (item: MobileNavItem) => void;
    ontogglepin?: (item: MobileNavItem) => void;
    onedittabs: () => void;
    onclose: () => void;
  } = $props();

  const msgs = $derived(getMessages());

  const visible = $derived(
    groups
      .map((g) => ({ ...g, items: g.items.filter((i) => !i.hidden) }))
      .filter((g) => g.items.length > 0),
  );
  const flatGroups = $derived(visible.filter((g) => g.flat));
  const spaces = $derived(visible.filter((g) => !g.flat));
  const allItems = $derived(visible.flatMap((g) => g.items));
  const pinned = $derived(
    pinnedIds.map((id) => allItems.find((i) => i.id === id)).filter((i): i is MobileNavItem => !!i),
  );
  const spaceOf = $derived(
    new Map(spaces.flatMap((g) => g.items.map((i) => [i.id, g.label] as const))),
  );
  const activeSpaceId = $derived(
    spaces.find((g) => g.items.some((i) => i.id === activeId))?.id ?? null,
  );

  let openSpace = $state<string | null>(null);
  $effect(() => {
    if (open) openSpace = activeSpaceId;
  });

  // Le mode recherche ne se quitte que par « Annuler » ou en fermant la feuille : une perte de
  // focus changerait la liste sous le doigt avant que le toucher sur un résultat n'arrive.
  let query = $state('');
  let searching = $state(false);
  let input = $state<HTMLInputElement | null>(null);

  const trimmed = $derived(query.trim());
  const results = $derived(filterNavItems(allItems, trimmed));
  const suggestions = $derived(
    pinned.length > 0
      ? { label: msgs.mshell_pinned(), items: pinned }
      : { label: msgs.mshell_suggestions(), items: flatGroups.flatMap((g) => g.items) },
  );

  $effect(() => {
    if (open) return;
    query = '';
    searching = false;
  });

  function cancelSearch() {
    query = '';
    searching = false;
    input?.blur();
  }
</script>

<BottomSheet {open} immersive={searching} title={msgs.mshell_browse()} {onclose}>
  {#snippet header()}
    {#if canEditTabs}
      <button type="button" class="ns__shortcuts" style={MOBILE_VARS} aria-haspopup="dialog" onclick={onedittabs}>
        <Papicon icon="tune" size={16} />
        <span>{msgs.mshell_shortcuts()}</span>
      </button>
    {/if}
  {/snippet}

  <div class="ns" style={MOBILE_VARS}>
    <div class="ns__search">
      <div class="ns__field">
        <Papicon icon="search" size={16} class="ns__field-icon" />
        <input
          bind:this={input}
          bind:value={query}
          type="search"
          inputmode="search"
          enterkeyhint="go"
          autocomplete="off"
          autocorrect="off"
          spellcheck={false}
          placeholder={msgs.mshell_search_pages()}
          aria-label={msgs.mshell_search_pages()}
          onfocus={() => (searching = true)}
          onkeydown={(e) => {
            if (e.key === 'Enter' && results[0]) onselect(results[0]);
          }}
        />
        {#if query}
          <button
            type="button"
            class="ns__clear"
            aria-label={msgs.common_clear()}
            onclick={() => {
              query = '';
              input?.focus();
            }}
          >
            <Papicon icon="x" size={16} />
          </button>
        {/if}
      </div>
      {#if searching}
        <button type="button" class="ns__cancel" onclick={cancelSearch}>{msgs.common_cancel()}</button>
      {/if}
    </div>

    {#if searching}
      {#if trimmed && results.length > 0}
        <ul class="ns__list" aria-label={msgs.mshell_search_results()}>
          {#each results as item (item.id)}
            {@render row(item, true, spaceOf.get(item.id))}
          {/each}
        </ul>
      {:else}
        {#if trimmed}
          <p class="ns__empty" role="status">{msgs.mshell_no_results({ query: trimmed })}</p>
        {/if}
        {#if suggestions.items.length > 0}
          {@render section(suggestions.label, suggestions.items)}
        {/if}
      {/if}
    {:else}
      {#if top}{@render top()}{/if}

      {#if pinned.length > 0}
        {@render section(msgs.mshell_pinned(), pinned)}
      {/if}

      {#each flatGroups as group (group.id)}
        <ul class="ns__list" aria-label={group.label}>
          {#each group.items as item (item.id)}
            {@render row(item, true)}
          {/each}
        </ul>
      {/each}

      {#if spaces.length > 0}
        <div class="ns__spaces">
          {#each spaces as space (space.id)}
            {@const expanded = openSpace === space.id}
            <button
              type="button"
              class="ns__space"
              class:ns__space--current={activeSpaceId === space.id}
              aria-expanded={expanded}
              aria-controls="ns-space-{space.id}"
              onclick={() => (openSpace = expanded ? null : space.id)}
            >
              {#if space.icon}<span class="ns__icon"><Papicon icon={space.icon} size={20} /></span>{/if}
              <span class="ns__label">{space.label}</span>
              <span class="ns__chevron" class:ns__chevron--open={expanded} aria-hidden="true">
                <Papicon icon="chevron-down" size={16} />
              </span>
            </button>
            {#if expanded}
              <ul id="ns-space-{space.id}" class="ns__list ns__thread">
                {#each space.items as item (item.id)}
                  {@render row(item, false)}
                {/each}
              </ul>
            {/if}
          {/each}
        </div>
      {/if}
    {/if}
  </div>
</BottomSheet>

{#snippet section(label: string, items: MobileNavItem[])}
  <section class="ns__group">
    <h3 class="ns__group-title">{label}</h3>
    <ul class="ns__list">
      {#each items as item (item.id)}
        {@render row(item, true)}
      {/each}
    </ul>
  </section>
{/snippet}

{#snippet row(item: MobileNavItem, withIcon: boolean, context?: string)}
  {@const active = activeId === item.id}
  {@const isPinned = pinnedIds.includes(item.id)}
  <li class="ns__item" class:ns__item--active={active}>
    <button
      type="button"
      class="ns__row"
      class:ns__row--off={item.off}
      aria-current={active ? 'page' : undefined}
      onclick={() => onselect(item)}
    >
      {#if withIcon}
        <span class="ns__icon"><Papicon icon={item.icon ?? 'circle'} size={20} /></span>
      {/if}
      <span class="ns__label">{item.label}</span>
      {#if item.off}<span class="ns__sr">{msgs.mshell_module_off()}</span>{/if}
      {#if context}<span class="ns__context">{context}</span>{/if}
      {#if item.badge && item.badge > 0}
        <span class="ns__count">{item.badge > 99 ? '99+' : item.badge}</span>
      {/if}
    </button>
    <!-- Sœur du bouton principal, pas enfant : un bouton dans un bouton est invalide. -->
    {#if ontogglepin}
      <button
        type="button"
        class="ns__pin"
        class:ns__pin--on={isPinned}
        aria-pressed={isPinned}
        aria-label={isPinned ? msgs.mshell_unpin({ name: item.label }) : msgs.mshell_pin({ name: item.label })}
        onclick={() => ontogglepin(item)}
      >
        <Papicon icon="star" size={16} />
      </button>
    {/if}
  </li>
{/snippet}

<style>
  .ns {
    padding-bottom: 0.5rem;
    color: var(--ms-ink);
  }
  .ns__shortcuts {
    display: inline-flex;
    min-height: 2.75rem;
    align-items: center;
    gap: 0.375rem;
    padding: 0 0.75rem;
    border: 1px solid var(--ms-border);
    border-radius: 999px;
    background: none;
    color: inherit;
    font: inherit;
    font-size: 0.8125rem;
    font-weight: 500;
  }
  .ns__search {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-bottom: 0.75rem;
  }
  .ns__field {
    position: relative;
    display: flex;
    min-width: 0;
    flex: 1;
    align-items: center;
  }
  .ns__field :global(.ns__field-icon) {
    position: absolute;
    left: 0.875rem;
    color: var(--ms-muted);
    pointer-events: none;
  }
  .ns__field input {
    width: 100%;
    height: 2.75rem;
    padding: 0 2.75rem 0 2.5rem;
    border: 1px solid var(--ms-border);
    border-radius: 999px;
    background: var(--ms-surface-2);
    color: inherit;
    /* 16px : en dessous, iOS zoome la page au focus. */
    font: inherit;
    font-size: 1rem;
  }
  .ns__field input:focus-visible {
    outline: 2px solid var(--ms-accent);
    outline-offset: 1px;
  }
  .ns__clear,
  .ns__pin {
    display: grid;
    width: 2.75rem;
    height: 2.75rem;
    flex: none;
    place-items: center;
    border: 0;
    border-radius: 999px;
    background: none;
    color: var(--ms-muted);
  }
  .ns__clear {
    position: absolute;
    right: 0;
  }
  .ns__pin--on {
    color: var(--ms-accent);
  }
  .ns__cancel {
    min-height: 2.75rem;
    padding: 0 0.5rem;
    border: 0;
    background: none;
    color: var(--ms-accent);
    font: inherit;
    font-weight: 600;
  }
  .ns__group-title {
    margin: 0.75rem 0 0.25rem;
    padding: 0 0.5rem;
    color: var(--ms-muted);
    font-size: 0.75rem;
    font-weight: 600;
  }
  .ns__list {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .ns__item {
    display: flex;
    align-items: center;
    border-radius: 0.75rem;
  }
  .ns__item--active {
    background: color-mix(in srgb, var(--ms-accent) 12%, transparent);
  }
  .ns__row,
  .ns__space {
    display: flex;
    min-width: 0;
    min-height: 2.75rem;
    flex: 1;
    align-items: center;
    gap: 0.75rem;
    padding: 0.375rem 0.5rem;
    border: 0;
    border-radius: 0.75rem;
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    -webkit-tap-highlight-color: transparent;
  }
  .ns__space {
    width: 100%;
  }
  .ns__row:active,
  .ns__space:active {
    background: var(--ms-surface-2);
  }
  .ns__row:focus-visible,
  .ns__space:focus-visible,
  .ns__pin:focus-visible,
  .ns__shortcuts:focus-visible,
  .ns__cancel:focus-visible,
  .ns__clear:focus-visible {
    outline: 2px solid var(--ms-accent);
    outline-offset: -2px;
  }
  .ns__row--off {
    opacity: 0.5;
  }
  .ns__space--current .ns__label {
    font-weight: 600;
  }
  .ns__icon {
    display: grid;
    width: 1.5rem;
    flex: none;
    place-items: center;
    color: var(--ms-muted);
  }
  .ns__item--active .ns__icon {
    color: var(--ms-accent);
  }
  .ns__label {
    min-width: 0;
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ns__context {
    flex: none;
    color: var(--ms-muted);
    font-size: 0.75rem;
  }
  .ns__count {
    flex: none;
    min-width: 1.25rem;
    padding: 0 0.375rem;
    border-radius: 999px;
    background: var(--ms-accent);
    color: var(--ms-accent-ink);
    font-size: 0.6875rem;
    font-weight: 600;
    line-height: 1.25rem;
    text-align: center;
  }
  .ns__chevron {
    display: grid;
    color: var(--ms-muted);
    transition: transform 150ms ease;
  }
  .ns__chevron--open {
    transform: rotate(180deg);
  }
  .ns__thread {
    margin-left: 1.25rem;
    padding-left: 0.5rem;
    border-left: 1px solid var(--ms-border);
  }
  .ns__spaces {
    margin-top: 0.75rem;
  }
  .ns__empty {
    padding: 1rem 0.5rem;
    color: var(--ms-muted);
  }
  .ns__sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  @media (prefers-reduced-motion: reduce) {
    .ns__chevron {
      transition: none;
    }
  }
</style>
