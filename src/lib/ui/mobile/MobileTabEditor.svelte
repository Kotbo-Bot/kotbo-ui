<script lang="ts">
  import Papicon from '../../icons/Papicon.svelte';
  import BottomSheet from '../BottomSheet.svelte';
  import { getMessages } from '../../config.svelte.js';
  import { addTab, filterNavItems, moveTab, removeTab } from '../../utils/mobileTabs.js';
  import type { MobileTabsStore } from '../../stores/mobileTabs.svelte.js';
  import { MOBILE_VARS, type MobileNavGroup, type MobileNavItem } from './types.js';

  let {
    open,
    groups,
    store,
    onclose,
  }: {
    open: boolean;
    groups: MobileNavGroup[];
    store: MobileTabsStore;
    onclose: () => void;
  } = $props();

  const msgs = $derived(getMessages());

  const available = $derived(groups.flatMap((g) => g.items).filter((i) => !i.hidden));
  /** Lu directement dans le store à chaque changement : pas de brouillon à valider. */
  const chosen = $derived(store.resolve(available));
  const chosenIds = $derived(chosen.map((i) => i.id));
  const isFull = $derived(chosen.length >= store.slots);

  let query = $state('');
  $effect(() => {
    if (!open) query = '';
  });

  const addable = $derived(
    groups
      .map((g) => ({
        id: g.id,
        label: g.label,
        items: g.items.filter((i) => !i.hidden && !chosenIds.includes(i.id)),
      }))
      .filter((g) => g.items.length > 0),
  );
  const results = $derived(
    filterNavItems(
      available.filter((i) => !chosenIds.includes(i.id)),
      query,
    ),
  );

  /** Raccourci qui vient de bouger, marqué un instant dans l'aperçu. */
  let flashed = $state<string | null>(null);
  let flashTimer: ReturnType<typeof setTimeout> | null = null;
  function commit(ids: string[], focus: string) {
    store.set(ids);
    flashed = focus;
    if (flashTimer) clearTimeout(flashTimer);
    flashTimer = setTimeout(() => (flashed = null), 600);
  }
  function move(index: number, dir: -1 | 1) {
    const next = moveTab(chosenIds, index, dir);
    if (next !== chosenIds) commit(next, chosenIds[index]);
  }
  function remove(id: string) {
    const next = removeTab(chosenIds, id);
    if (next !== chosenIds) commit(next, id);
  }
  function add(id: string) {
    const next = addTab(chosenIds, id, store.slots);
    if (next === chosenIds) return;
    commit(next, id);
    query = '';
  }
</script>

<BottomSheet
  {open}
  title={msgs.mshell_tabs_title()}
  subtitle={msgs.mshell_tabs_subtitle({ count: store.slots })}
  {onclose}
>
  {#snippet footer()}
    <div class="ed__footer" style={MOBILE_VARS}>
      <p class="ed__hint">{msgs.mshell_tabs_hint()}</p>
      {#if store.isCustomized}
        <button type="button" class="ed__reset" onclick={() => store.reset()}>
          <Papicon icon="refresh-cw" size={16} />
          <span>{msgs.mshell_tabs_reset()}</span>
        </button>
      {/if}
    </div>
  {/snippet}

  <div class="ed" style={MOBILE_VARS}>
    <div class="ed__preview" aria-hidden="true">
      {#each chosen as item (item.id)}
        <span class="ed__tab" class:ed__tab--flash={flashed === item.id}>
          <Papicon icon={item.icon ?? 'circle'} size={18} />
          <span class="ed__tab-label">{item.shortLabel ?? item.label}</span>
        </span>
      {/each}
      <span class="ed__tab ed__tab--fixed">
        <Papicon icon="menu" size={18} />
        <span class="ed__tab-label">{msgs.mshell_more()}</span>
      </span>
    </div>

    <div class="ed__heading">
      <h3 class="ed__label">{msgs.mshell_tabs_chosen()}</h3>
      <span class="ed__count" role="status">{chosen.length}/{store.slots}</span>
    </div>

    <ul class="ed__slots">
      {#each chosen as item, index (item.id)}
        <li class="ed__slot">
          <span class="ed__icon"><Papicon icon={item.icon ?? 'circle'} size={20} /></span>
          <span class="ed__slot-label">{item.label}</span>
          <button
            type="button"
            class="ed__ghost"
            disabled={index === 0}
            aria-label={msgs.mshell_tabs_move_left({ page: item.label })}
            onclick={() => move(index, -1)}
          >
            <Papicon icon="arrow-left" size={16} />
          </button>
          <button
            type="button"
            class="ed__ghost"
            disabled={index === chosen.length - 1}
            aria-label={msgs.mshell_tabs_move_right({ page: item.label })}
            onclick={() => move(index, 1)}
          >
            <Papicon icon="arrow-right" size={16} />
          </button>
          <button
            type="button"
            class="ed__ghost"
            disabled={chosen.length <= 1}
            aria-label={msgs.mshell_tabs_remove({ page: item.label })}
            onclick={() => remove(item.id)}
          >
            <Papicon icon="minus" size={16} />
          </button>
        </li>
      {/each}
    </ul>

    <h3 class="ed__label ed__label--spaced">{msgs.mshell_tabs_add()}</h3>

    {#if isFull}
      <p class="ed__notice">{msgs.mshell_tabs_full({ count: store.slots })}</p>
    {:else}
      <div class="ed__search">
        <Papicon icon="search" size={16} class="ed__search-icon" />
        <input
          bind:value={query}
          type="search"
          inputmode="search"
          autocomplete="off"
          autocorrect="off"
          spellcheck={false}
          placeholder={msgs.mshell_search_pages()}
          aria-label={msgs.mshell_search_pages()}
        />
      </div>

      {#if query.trim()}
        {#if results.length > 0}
          <ul class="ed__list">
            {#each results as item (item.id)}{@render candidate(item)}{/each}
          </ul>
        {:else}
          <p class="ed__notice" role="status">{msgs.mshell_no_results({ query: query.trim() })}</p>
        {/if}
      {:else}
        {#each addable as group (group.id)}
          <h4 class="ed__group">{group.label}</h4>
          <ul class="ed__list">
            {#each group.items as item (item.id)}{@render candidate(item)}{/each}
          </ul>
        {/each}
      {/if}
    {/if}
  </div>
</BottomSheet>

{#snippet candidate(item: MobileNavItem)}
  <li>
    <button
      type="button"
      class="ed__candidate"
      aria-label={msgs.mshell_tabs_add_one({ page: item.label })}
      onclick={() => add(item.id)}
    >
      <span class="ed__icon"><Papicon icon={item.icon ?? 'circle'} size={20} /></span>
      <span class="ed__slot-label">{item.label}</span>
      <Papicon icon="plus" size={16} />
    </button>
  </li>
{/snippet}

<style>
  .ed {
    color: var(--ms-ink);
    padding-bottom: 0.5rem;
  }
  .ed__preview {
    display: grid;
    grid-auto-columns: minmax(0, 1fr);
    grid-auto-flow: column;
    padding: 0.25rem;
    border: 1px solid var(--ms-border);
    border-radius: 1rem;
    background: var(--ms-surface-2);
  }
  .ed__tab {
    display: flex;
    min-width: 0;
    flex-direction: column;
    align-items: center;
    gap: 0.25rem;
    padding: 0.375rem 0;
    border-radius: 0.75rem;
    transition: background-color 300ms ease;
  }
  .ed__tab--fixed {
    color: var(--ms-muted);
    opacity: 0.6;
  }
  .ed__tab--flash {
    background: color-mix(in srgb, var(--ms-accent) 18%, transparent);
  }
  .ed__tab-label {
    max-width: 100%;
    overflow: hidden;
    font-size: 0.6875rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ed__heading {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    margin: 1rem 0 0.25rem;
    padding: 0 0.5rem;
  }
  .ed__label,
  .ed__group {
    margin: 0;
    color: var(--ms-muted);
    font-size: 0.75rem;
    font-weight: 600;
  }
  .ed__label--spaced {
    margin: 1rem 0 0.5rem;
    padding: 0 0.5rem;
  }
  .ed__group {
    margin: 0.75rem 0 0.25rem;
    padding: 0 0.5rem;
  }
  .ed__count {
    color: var(--ms-muted);
    font-size: 0.75rem;
  }
  .ed__slots,
  .ed__list {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .ed__slot {
    display: flex;
    min-height: 2.75rem;
    align-items: center;
    gap: 0.25rem;
    padding: 0 0.25rem 0 0.5rem;
  }
  .ed__icon {
    display: grid;
    width: 1.5rem;
    flex: none;
    place-items: center;
    margin-right: 0.5rem;
    color: var(--ms-muted);
  }
  .ed__slot-label {
    min-width: 0;
    flex: 1;
    overflow: hidden;
    text-align: left;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ed__ghost {
    display: grid;
    width: 2.75rem;
    height: 2.75rem;
    flex: none;
    place-items: center;
    border: 0;
    border-radius: 999px;
    background: none;
    color: var(--ms-ink);
  }
  .ed__ghost:disabled {
    opacity: 0.3;
  }
  .ed__ghost:active:not(:disabled) {
    background: var(--ms-surface-2);
  }
  .ed__candidate {
    display: flex;
    width: 100%;
    min-height: 2.75rem;
    align-items: center;
    padding: 0.375rem 0.75rem 0.375rem 0.5rem;
    border: 0;
    border-radius: 0.75rem;
    background: none;
    color: inherit;
    font: inherit;
  }
  .ed__candidate:active {
    background: var(--ms-surface-2);
  }
  .ed__ghost:focus-visible,
  .ed__candidate:focus-visible,
  .ed__reset:focus-visible {
    outline: 2px solid var(--ms-accent);
    outline-offset: -2px;
  }
  .ed__search {
    position: relative;
    display: flex;
    align-items: center;
    margin-bottom: 0.5rem;
  }
  .ed__search :global(.ed__search-icon) {
    position: absolute;
    left: 0.875rem;
    color: var(--ms-muted);
    pointer-events: none;
  }
  .ed__search input {
    width: 100%;
    height: 2.75rem;
    padding: 0 1rem 0 2.5rem;
    border: 1px solid var(--ms-border);
    border-radius: 999px;
    background: var(--ms-surface-2);
    color: inherit;
    font: inherit;
    font-size: 1rem;
  }
  .ed__search input:focus-visible {
    outline: 2px solid var(--ms-accent);
    outline-offset: 1px;
  }
  .ed__notice {
    margin: 0;
    padding: 0.5rem;
    color: var(--ms-muted);
    font-size: 0.875rem;
  }
  .ed__footer {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .ed__hint {
    margin: 0;
    color: var(--ms-muted);
    font-size: 0.75rem;
  }
  .ed__reset {
    display: inline-flex;
    min-height: 2.75rem;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    border: 1px solid var(--ms-border);
    border-radius: 0.75rem;
    background: none;
    color: var(--ms-ink);
    font: inherit;
    font-weight: 500;
  }
  @media (prefers-reduced-motion: reduce) {
    .ed__tab {
      transition: none;
    }
  }
</style>
