<!--
  Barre de navigation à deux niveaux : les catégories, et sous « Plus » celles
  qui ne tiennent pas dans la largeur.
  Une catégorie à plusieurs vues les affiche à la place des catégories ; quand
  elles ne tiennent pas sur une ligne (téléphone compris), le nom de la vue
  ouverte en devient le menu. La largeur disponible est celle du parent.
-->
<script lang="ts" module>
  export interface DrillNavCategory {
    id: string;
    label: string;
    /** Toujours rangée sous « Plus » ; sans elle, seulement quand la place manque. */
    more?: boolean;
    locked?: boolean;
    /** Nombre de vues ouvertes : à plusieurs, elles prennent la barre. */
    views?: number;
  }
</script>

<script lang="ts">
  import { tick, type Snippet } from 'svelte';
  import { MediaQuery } from 'svelte/reactivity';
  import { prefersReducedMotion } from 'svelte/motion';
  import AdaptivePopover from './AdaptivePopover.svelte';
  import Tabs from './Tabs.svelte';
  import Papicon from '../icons/Papicon.svelte';
  import { fitCount } from '../utils/fitCount.js';

  const {
    categories,
    active,
    onselect,
    views = [],
    view = '',
    onview = () => {},
    label,
    moreLabel,
    backLabel,
    lockedLabel,
    footer,
  }: {
    categories: DrillNavCategory[];
    active: string;
    onselect: (id: string) => void;
    /** Les vues ouvertes de la catégorie affichée. */
    views?: { id: string; label: string }[];
    view?: string;
    onview?: (id: string) => void;
    label: string;
    moreLabel: string;
    backLabel: (section: string) => string;
    lockedLabel?: string;
    /** Contenu ajouté en bas du menu « Plus ». */
    footer?: Snippet<[() => void]>;
  } = $props();

  const phone = new MediaQuery('max-width: 639px');
  let barWidth = $state(0);
  /** Largeur que réclament les vues en onglets, gardée pour la catégorie mesurée. */
  let need = $state({ id: '', width: 0 });
  const compact = $derived(phone.current || (need.id === active && need.width > barWidth));
  const inline = $derived(categories.filter((c) => !c.more));
  /** Largeurs lues sur la rangée témoin : les onglets, puis « Plus » et son nom de remplacement. */
  let widths = $state<number[]>([]);
  const count = $derived.by(() => {
    if (!barWidth || widths.length !== inline.length + 2) return inline.length;
    const items = widths.slice(0, -2);
    const [plain, named] = widths.slice(-2);
    const keep = !!footer || inline.length < categories.length;
    // 10 px : marge intérieure et bordure de la barre.
    const fit = fitCount(items, barWidth - 10, plain, keep);
    const covered = inline.findIndex((c) => c.id === active) >= fit;
    return covered ? fitCount(items, barWidth - 10, named, keep) : fit;
  });
  const tabs = $derived(inline.slice(0, count));
  const more = $derived(categories.filter((c) => !tabs.includes(c)));
  /** La catégorie ouverte quand elle est rangée sous « Plus », qui prend alors son nom. */
  const hidden = $derived(more.find((c) => c.id === active));

  /** « Retour » montre les catégories sans quitter la vue ; changer de vue les referme. */
  let browsing = $derived.by(() => {
    void view;
    return false;
  });
  const merged = $derived(views.length > 1 && !browsing);
  const activeLabel = $derived(categories.find((c) => c.id === active)?.label ?? '');

  const EASE = 'cubic-bezier(0.3, 1, 0.4, 1)';
  let nav = $state<HTMLElement>();
  /** La catégorie cliquée, le temps qu'elle rejoigne la gauche de la barre. */
  let leaving = $state('');

  /** La barre passe d'une largeur à l'autre sans saut. */
  async function resize(from: number) {
    await tick();
    if (!nav || prefersReducedMotion.current) return;
    nav.animate(
      [{ width: `${from}px`, overflow: 'hidden' }, { width: `${nav.offsetWidth}px`, overflow: 'hidden' }],
      { duration: 340, easing: EASE },
    );
  }

  async function select(id: string) {
    if (!nav || leaving) return;
    const tab = nav.querySelector<HTMLElement>(`.kdn__tabs [data-tab="${id}"]`);
    const slides = tab && !prefersReducedMotion.current && (categories.find((c) => c.id === id)?.views ?? 0) > 1;
    let slide: Animation | undefined;
    if (slides) {
      leaving = id;
      const shift = tab.getBoundingClientRect().left - nav.getBoundingClientRect().left - 5;
      slide = tab.animate([{ transform: 'none' }, { transform: `translateX(${-shift}px)` }], { duration: 340, easing: EASE, fill: 'forwards' });
      await slide.finished;
    }
    const from = nav.offsetWidth;
    browsing = false;
    if (id !== active) onselect(id);
    await resize(from);
    slide?.cancel();
    leaving = '';
  }

  function back() {
    const from = nav?.offsetWidth ?? 0;
    browsing = true;
    void resize(from);
  }

  /** Sans barre de défilement visible, la molette fait défiler les onglets qui dépassent. */
  function wheel(event: WheelEvent) {
    const list = (event.target as HTMLElement).closest<HTMLElement>('[role="tablist"]');
    if (!list || list.scrollWidth <= list.clientWidth || !event.deltaY) return;
    event.preventDefault();
    list.scrollLeft += event.deltaY;
  }

  /** La pastille de la vue active glisse de l’une à l’autre ; en défilement, elle reste centrée. */
  function pill(node: HTMLElement) {
    const list = node.querySelector<HTMLElement>('[role="tablist"]');
    if (!list) return;
    let ready = 0;
    const place = () => {
      const tab = list.querySelector<HTMLElement>('.tab-button.active');
      if (!tab) return;
      const back = node.previousElementSibling as HTMLElement | null;
      need = { id: active, width: list.scrollWidth + (back?.offsetWidth ?? 0) + 16 };
      list.style.setProperty('--pill-x', `${tab.offsetLeft}px`);
      list.style.setProperty('--pill-y', `${tab.offsetTop}px`);
      list.style.setProperty('--pill-w', `${tab.offsetWidth}px`);
      list.style.setProperty('--pill-h', `${tab.offsetHeight}px`);
      list.scrollLeft = tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2;
      // Pas de glissade depuis le coin à la première pose.
      ready ||= requestAnimationFrame(() => (list.dataset.pill = 'ready'));
    };
    const changes = new MutationObserver(place);
    changes.observe(list, { subtree: true, childList: true, attributeFilter: ['class'] });
    const sizes = new ResizeObserver(place);
    sizes.observe(list);
    return {
      destroy() {
        cancelAnimationFrame(ready);
        changes.disconnect();
        sizes.disconnect();
      },
    };
  }

  /** La largeur du parent et celles de la rangée témoin, relues à chaque changement. */
  function measure(node: HTMLElement) {
    const row = node.firstElementChild as HTMLElement;
    const parent = node.parentElement!;
    const sizes = new ResizeObserver(() => {
      barWidth = parent.clientWidth;
      // 4 px : écart entre onglets et graisse de l'onglet actif.
      widths = [...row.children].map((child) => (child as HTMLElement).offsetWidth + 4);
    });
    sizes.observe(parent);
    sizes.observe(row);
    return { destroy: () => sizes.disconnect() };
  }
</script>

<div class="kdn__ghost" aria-hidden="true" use:measure>
  <div class="kdn__ghost-row">
    {#each inline as category (category.id)}
      <span class="tab-button">{category.label}</span>
    {/each}
    {#each [moreLabel, activeLabel] as text, i (i)}
      <span class="kdn__more-trigger">{text}<Papicon icon="chevron-down" size={14} /></span>
    {/each}
  </div>
</div>

<nav bind:this={nav} onwheel={wheel} class="kdn__nav" class:kdn__nav--leaving={leaving} aria-label={label}>
  {#if merged}
    <button
      type="button"
      class="kdn__back"
      aria-label={backLabel(activeLabel)}
      onclick={back}
    >
      <Papicon icon="chevron-left" size={14} />
      {activeLabel}
    </button>
    {#if compact}
      <div class="kdn__slider">
        <div class="kdn__views">
          <AdaptivePopover label={views.find((v) => v.id === view)?.label ?? activeLabel} title={activeLabel} triggerClass="kdn__pick" sheetStart="half">
            {#snippet children(close)}
              {#each views as item (item.id)}
                <button
                  type="button"
                  class="kdn__item"
                  aria-current={item.id === view ? 'page' : undefined}
                  onclick={() => {
                    close();
                    onview(item.id);
                  }}
                >
                  <span class="truncate">{item.label}</span>
                  {#if item.id === view}<Papicon icon="check" size={14} />{/if}
                </button>
              {/each}
            {/snippet}
          </AdaptivePopover>
        </div>
      </div>
    {:else}
      <div class="kdn__slider" use:pill>
        <Tabs label={activeLabel} tabs={views} active={view} onchange={onview} class="kdn__views" />
      </div>
    {/if}
  {:else}
  <Tabs
    {label}
    tabs={tabs.map((c) => ({ id: c.id, label: c.label }))}
    active={leaving || (browsing ? '' : active)}
    onchange={select}
    class="kdn__tabs"
  />
  {#if more.length || footer}
  <div class="kdn__more">
    <AdaptivePopover label={hidden?.label ?? moreLabel} triggerClass={hidden ? 'kdn__more-trigger kdn__more-trigger--on' : 'kdn__more-trigger'}>
      {#snippet children(close)}
        {#each more as category (category.id)}
          <button
            type="button"
            class="kdn__item"
            aria-current={category.id === active ? 'page' : undefined}
            onclick={() => {
              close();
              select(category.id);
            }}
          >
            <span class="truncate">{category.label}</span>
            {#if category.locked}<span title={lockedLabel}><Papicon icon="Lock" size={14} /></span>{/if}
          </button>
        {/each}
        {@render footer?.(close)}
      {/snippet}
    </AdaptivePopover>
  </div>
  {/if}
  {/if}
</nav>

<style>
  /* Les onglets et « Plus » forment un seul groupe : c’est lui qui porte le fond. */
  .kdn__nav {
    display: flex;
    align-items: center;
    gap: 0.125rem;
    min-width: 0;
    max-width: 100%;
    padding: 0.25rem;
    border-radius: 1.25rem;
    border: 1px solid var(--color-outline-variant);
    background: var(--surface-container);
  }

  .kdn__nav :global(.kdn__tabs),
  .kdn__nav :global(.kdn__views) {
    padding: 0;
    border: 0;
    background: transparent;
    /* Une seule ligne à toutes les largeurs : ce qui dépasse défile. */
    min-width: 0;
    flex-wrap: nowrap;
    overflow-x: auto;
    scrollbar-width: none;
  }

  .kdn__nav :global(.tab-button) {
    flex-shrink: 0;
  }

  .kdn__back {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    gap: 0.375rem;
    align-self: stretch;
    margin-right: 0.25rem;
    padding: 0.375rem 0.75rem;
    border-right: 1px solid var(--color-outline-variant);
    border-radius: 999px 0 0 999px;
    font-size: 0.8125rem;
    font-weight: 700;
    white-space: nowrap;
    color: var(--on-surface);
  }

  .kdn__back:hover {
    background: var(--surface-hover);
  }

  .kdn__back :global(svg) {
    transition: transform 160ms ease;
  }

  .kdn__back:hover :global(svg) {
    transform: translateX(-3px);
  }

  /* Les vues sortent de derrière le bouton de la catégorie. */
  .kdn__slider {
    min-width: 0;
    overflow: hidden;
  }

  .kdn__nav :global(.kdn__views) {
    animation: kdn-views-out 380ms cubic-bezier(0.3, 1, 0.4, 1) backwards;
  }

  .kdn__nav :global(.kdn__tabs) {
    animation: kdn-back-in 260ms cubic-bezier(0.2, 0.8, 0.2, 1) backwards;
  }

  /* Pendant que la catégorie choisie glisse, le reste s'efface. */
  .kdn__nav :global(.kdn__tabs .tab-button),
  .kdn__more {
    transition: opacity 200ms ease;
  }

  .kdn__nav--leaving :global(.kdn__tabs .tab-button:not(.active)),
  .kdn__nav--leaving .kdn__more {
    opacity: 0;
  }

  .kdn__nav--leaving :global(.kdn__tabs .tab-button.active) {
    z-index: 1;
  }

  @keyframes -global-kdn-views-out {
    from { transform: translateX(-100%); }
  }

  @keyframes -global-kdn-back-in {
    from { opacity: 0; transform: translateX(-12px); }
  }

  .kdn__nav :global(.kdn__views) {
    position: relative;
  }

  .kdn__nav :global(.kdn__views)::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    width: var(--pill-w, 0);
    height: var(--pill-h, 0);
    border-radius: 999px;
    background: var(--color-primary-container);
    transform: translate(var(--pill-x, 0), var(--pill-y, 0));
  }

  .kdn__nav :global(.kdn__views[data-pill='ready'])::before {
    transition:
      transform 360ms cubic-bezier(0.3, 1.3, 0.5, 1),
      width 360ms cubic-bezier(0.3, 1.3, 0.5, 1);
  }

  .kdn__nav :global(.kdn__views .tab-button.active) {
    background: transparent;
    box-shadow: none;
    color: var(--color-on-primary-container, var(--on-primary-container-color));
  }

  /* Rangée témoin, hors flux et invisible : elle ne sert qu'à mesurer. */
  .kdn__ghost {
    position: absolute;
    width: 0;
    height: 0;
    overflow: hidden;
    visibility: hidden;
  }

  .kdn__ghost-row {
    display: flex;
    width: max-content;
  }

  .kdn__ghost .kdn__more-trigger,
  .kdn__nav :global(.kdn__more-trigger) {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    padding: 0.375rem 0.875rem;
    border-radius: 999px;
    font-size: 0.8125rem;
    font-weight: 500;
    white-space: nowrap;
    color: var(--on-surface-variant);
  }

  .kdn__nav :global(.kdn__more-trigger:hover) {
    background: var(--surface-hover);
    color: var(--on-surface);
  }

  .kdn__nav :global(.kdn__more-trigger--on) {
    background: var(--surface-container-lowest);
    font-weight: 600;
    color: var(--on-surface);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
  }

  .kdn__views :global(.adaptive-popover),
  .kdn__views :global(.kdn__pick) {
    width: 100%;
  }

  /* La vue ouverte : toute la largeur restante, à portée de pouce. */
  .kdn__views :global(.kdn__pick) {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-width: 14rem;
    gap: 0.5rem;
    min-height: 2.5rem;
    padding: 0 0.875rem;
    border-radius: 999px;
    background: var(--color-primary-container);
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--color-on-primary-container, var(--on-primary-container-color));
  }

  .kdn__item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    width: 100%;
    min-height: 2.5rem;
    flex-shrink: 0;
    padding: 0 0.75rem;
    border-radius: 0.75rem;
    font-size: 0.875rem;
    font-weight: 500;
    text-align: left;
    color: var(--color-on-surface);
  }

  .kdn__item:hover,
  .kdn__item[aria-current='page'] {
    background: var(--color-surface-container);
  }

  @media (prefers-reduced-motion: reduce) {
    .kdn__back :global(svg),
    .kdn__nav :global(.kdn__tabs),
    .kdn__nav :global(.kdn__views),
    .kdn__nav :global(.kdn__views)::before {
      animation: none;
      transition: none;
    }
  }

  @media (max-width: 639px) {
    .kdn__nav {
      width: 100%;
    }

    .kdn__slider {
      flex: 1;
    }

    .kdn__back {
      padding-inline: 0.5rem;
    }

    /* Onglets resserrés : il en tient davantage avant « Plus ». */
    .kdn__nav :global(.kdn__tabs) {
      flex: 1;
    }

    .kdn__nav :global(.kdn__tabs .tab-button) {
      flex: 1 1 auto;
      justify-content: center;
      padding-inline: 0.25rem;
    }

    .kdn__ghost .tab-button {
      padding-inline: 0.25rem;
    }

    .kdn__ghost .kdn__more-trigger,
    .kdn__nav :global(.kdn__more-trigger) {
      padding-inline: 0.5rem;
    }
  }
</style>
