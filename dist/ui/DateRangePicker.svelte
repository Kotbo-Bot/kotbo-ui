<!--
  Contenu de bulle pour choisir une plage de dates : raccourcis à gauche (au-dessus sur petit écran),
  un mois à droite (jours, puis mois, puis années), pied « début → fin » avec Annuler et Appliquer.
  Le parent place la bulle (AdaptivePopover, Modal…). Deux clics : début, puis fin (inversée si besoin).
  Clavier : flèches, Début/Fin, PageUp/PageDown (Maj : année), Entrée/Espace, Échap pour annuler.
-->
<script lang="ts">
  import { tick, untrack } from 'svelte';
  import { fly } from 'svelte/transition';
  import { getLocale, getMessages } from '../config.svelte.js';
  import { prefersReducedMotion } from '../stores/media.js';
  import Button from './Button.svelte';
  import Papicon from '../icons/Papicon.svelte';
  import {
    addDays,
    cellState,
    defaultPresets,
    isOutOfBounds,
    isSameDay,
    monthCells,
    orderRange,
    rangeDayCount,
    startOfDay,
    yearsPage,
    clampDate,
    type DateRange,
    type RangePreset,
    type WeekStart,
  } from '../utils/dateRange.js';

  type Props = {
    value?: DateRange;
    min?: Date;
    max?: Date;
    presets?: RangePreset[];
    weekStartsOn?: WeekStart;
    onapply?: (range: { from: Date; to: Date }) => void;
    oncancel?: () => void;
  };

  let { value = $bindable({ from: null, to: null }), min, max, presets, weekStartsOn = 1, onapply, oncancel }: Props = $props();

  const t = $derived(getMessages());
  const locale = $derived(getLocale());
  const today = startOfDay(new Date());

  type Level = 'days' | 'months' | 'years';
  let level = $state<Level>('days');
  let from = $state<Date | null>(untrack(() => value.from));
  let to = $state<Date | null>(untrack(() => value.to));
  let hover = $state<Date | null>(null);
  let focusDay = $state<Date>(untrack(() => clampDate(value.to ?? value.from ?? today, min, max)));
  let year = $state(untrack(() => focusDay.getFullYear()));
  let month = $state(untrack(() => focusDay.getMonth()));
  let slideDir = $state(0);
  let navTick = $state(0);
  let root = $state<HTMLDivElement>();

  const list = $derived(
    presets ??
      defaultPresets({
        today: t.drp_today(),
        yesterday: t.drp_yesterday(),
        last7: t.drp_last_7(),
        last30: t.drp_last_30(),
        thisMonth: t.drp_this_month(),
        lastMonth: t.drp_last_month(),
      }),
  );

  const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString(locale, o);
  const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const key = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

  const years = $derived(yearsPage(year));
  const title = $derived(
    level === 'days' ? capital(fmt(new Date(year, month, 1), { month: 'long', year: 'numeric' })) : level === 'months' ? String(year) : `${years[0]} – ${years[11]}`,
  );
  const weekdays = $derived(
    // 4 janvier 2026 : un dimanche.
    Array.from({ length: 7 }, (_, i) => new Date(2026, 0, 4 + ((i + weekStartsOn) % 7))).map((d) => ({
      short: fmt(d, { weekday: 'narrow' }),
      long: fmt(d, { weekday: 'long' }),
    })),
  );
  const weeks = $derived.by(() => {
    const cells = monthCells(year, month, weekStartsOn);
    while (cells.length % 7) cells.push(null);
    return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
  });

  const picking = $derived(from !== null && to === null);
  const ready = $derived(from !== null && to !== null);
  const prevLabel = $derived(level === 'days' ? t.drp_prev_month() : level === 'months' ? t.drp_prev_year() : t.drp_prev_years());
  const nextLabel = $derived(level === 'days' ? t.drp_next_month() : level === 'months' ? t.drp_next_year() : t.drp_next_years());

  function move(step: number) {
    slideDir = step;
    navTick += 1;
    if (level !== 'days') {
      year += step * (level === 'months' ? 1 : 12);
      return;
    }
    const next = new Date(year, month + step, 1);
    year = next.getFullYear();
    month = next.getMonth();
  }

  function pick(day: Date) {
    if (isOutOfBounds(day, min, max)) return;
    focusDay = day;
    if (!from || to) {
      from = day;
      to = null;
    } else {
      ({ from, to } = orderRange(from, day));
    }
    hover = null;
  }

  function usePreset(p: RangePreset) {
    const r = p.range();
    const a = clampDate(r.from, min, max);
    const b = clampDate(r.to, min, max);
    ({ from, to } = orderRange(a, b));
    focusDay = b;
    year = b.getFullYear();
    month = b.getMonth();
    level = 'days';
    hover = null;
  }

  function apply() {
    if (!from || !to) return;
    value = { from, to };
    onapply?.({ from, to });
  }

  async function focusCell(d: Date) {
    await tick();
    root?.querySelector<HTMLElement>(`[data-day="${key(d)}"]`)?.focus();
  }

  /** Le focus suit le niveau : la case sélectionnée, sinon la première. */
  async function show(next: Level) {
    level = next;
    await tick();
    (root?.querySelector<HTMLElement>('.drp-grid [aria-pressed="true"]') ?? root?.querySelector<HTMLElement>('.drp-grid button'))?.focus();
  }

  function onDayKey(e: KeyboardEvent, day: Date) {
    let target: Date;
    const col = (day.getDay() - weekStartsOn + 7) % 7;
    switch (e.key) {
      case 'ArrowLeft': target = addDays(day, -1); break;
      case 'ArrowRight': target = addDays(day, 1); break;
      case 'ArrowUp': target = addDays(day, -7); break;
      case 'ArrowDown': target = addDays(day, 7); break;
      case 'Home': target = addDays(day, -col); break;
      case 'End': target = addDays(day, 6 - col); break;
      case 'PageUp': target = new Date(day.getFullYear() + (e.shiftKey ? -1 : 0), day.getMonth() - (e.shiftKey ? 0 : 1), day.getDate()); break;
      case 'PageDown': target = new Date(day.getFullYear() + (e.shiftKey ? 1 : 0), day.getMonth() + (e.shiftKey ? 0 : 1), day.getDate()); break;
      default: return;
    }
    e.preventDefault();
    // Un 31 qui tombe dans un mois plus court déborde : on le ramène au dernier jour du mois visé.
    if ((e.key === 'PageUp' || e.key === 'PageDown') && target.getDate() !== day.getDate()) target = new Date(target.getFullYear(), target.getMonth(), 0);
    target = clampDate(target, min, max);
    focusDay = target;
    if (target.getFullYear() !== year || target.getMonth() !== month) {
      slideDir = target > new Date(year, month, 1) ? 1 : -1;
      navTick += 1;
      year = target.getFullYear();
      month = target.getMonth();
    }
    if (picking) hover = target;
    void focusCell(target);
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key !== 'Escape') return;
    e.stopPropagation();
    oncancel?.();
  }

  const summary = (d: Date | null, fallback: string) => (d ? fmt(d, { day: 'numeric', month: 'short', year: 'numeric' }) : fallback);
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div bind:this={root} class="drp" role="group" aria-label={t.drp_title()} {onkeydown}>
  <div class="drp-presets" role="group" aria-label={t.drp_presets()}>
    {#each list as p (p.label)}
      <button type="button" class="drp-preset" onclick={() => usePreset(p)}>{p.label}</button>
    {/each}
  </div>

  <div class="drp-main">
    <div class="drp-head">
      <button
        type="button"
        class="drp-title"
        disabled={level === 'years'}
        aria-label={level === 'days' ? `${title}. ${t.drp_choose_month()}` : level === 'months' ? `${title}. ${t.drp_choose_year()}` : undefined}
        onclick={() => show(level === 'days' ? 'months' : 'years')}
      >
        <span aria-live="polite">{title}</span>
      </button>
      <button type="button" class="drp-nav" aria-label={prevLabel} onclick={() => move(-1)}><Papicon icon="chevron-left" size={15} /></button>
      <button type="button" class="drp-nav" aria-label={nextLabel} onclick={() => move(1)}><Papicon icon="chevron-right" size={15} /></button>
    </div>

    <div class="drp-body" onmouseleave={() => (hover = null)} role="presentation">
      {#key `${level}-${navTick}`}
        <div in:fly={{ x: $prefersReducedMotion || !slideDir ? 0 : slideDir * 32, duration: $prefersReducedMotion ? 0 : 180 }}>
          {#if level === 'days'}
            <div class="drp-grid" role="grid" aria-label={title}>
              <div class="drp-row drp-weekdays" role="row">
                {#each weekdays as w (w.long)}
                  <span role="columnheader" aria-label={w.long}>{w.short}</span>
                {/each}
              </div>
              {#each weeks as row, r (r)}
                <div class="drp-row" role="row">
                  {#each row as day, c (c)}
                    {#if day}
                      {@const state = cellState(day, from, to, picking ? hover : null)}
                      {@const off = isOutOfBounds(day, min, max)}
                      {@const edge = state === 'start' || state === 'end' || state === 'single'}
                      <div
                        role="gridcell"
                        class="drp-cell {state ?? ''}"
                        class:first={c === 0}
                        class:last={c === 6}
                        aria-selected={state !== null}
                      >
                        <button
                          type="button"
                          class="drp-day"
                          class:edge
                          class:now={isSameDay(day, today)}
                          data-day={key(day)}
                          tabindex={isSameDay(day, focusDay) ? 0 : -1}
                          aria-pressed={edge}
                          aria-disabled={off || undefined}
                          aria-current={isSameDay(day, today) ? 'date' : undefined}
                          aria-label={fmt(day, { day: 'numeric', month: 'long', year: 'numeric' })}
                          onclick={() => pick(day)}
                          onmouseenter={() => (hover = off ? null : day)}
                          onfocus={() => (focusDay = day)}
                          onkeydown={(e) => onDayKey(e, day)}
                        >{day.getDate()}</button>
                      </div>
                    {:else}
                      <div role="gridcell" aria-hidden="true"></div>
                    {/if}
                  {/each}
                </div>
              {/each}
            </div>
          {:else if level === 'months'}
            <div class="drp-grid drp-track">
              {#each { length: 12 } as _, i (i)}
                {@const first = new Date(year, i, 1)}
                <button
                  type="button"
                  class="drp-big"
                  class:now={year === today.getFullYear() && i === today.getMonth()}
                  aria-pressed={year === focusDay.getFullYear() && i === focusDay.getMonth()}
                  aria-label={fmt(first, { month: 'long', year: 'numeric' })}
                  onclick={() => { month = i; slideDir = 0; void show('days'); }}
                >{capital(fmt(first, { month: 'short' }))}</button>
              {/each}
            </div>
          {:else}
            <div class="drp-grid drp-track">
              {#each years as y (y)}
                <button
                  type="button"
                  class="drp-big"
                  class:now={y === today.getFullYear()}
                  aria-pressed={y === focusDay.getFullYear()}
                  onclick={() => { year = y; slideDir = 0; void show('months'); }}
                >{y}</button>
              {/each}
            </div>
          {/if}
        </div>
      {/key}
    </div>

    <div class="drp-foot">
      <div class="drp-summary" aria-live="polite">
        <span class="drp-range">{summary(from, t.drp_start())} <span aria-hidden="true">→</span><span class="drp-sr"> – </span> {summary(to, t.drp_end())}</span>
        <span class="drp-count">{from && to ? t.drp_days({ count: rangeDayCount(from, to) }) : t.drp_pick_range()}</span>
      </div>
      <div class="drp-actions">
        <Button variant="ghost" size="sm" onclick={() => oncancel?.()}>{t.common_cancel()}</Button>
        <Button variant="primary" size="sm" disabled={!ready} onclick={apply}>{t.common_apply()}</Button>
      </div>
    </div>
  </div>
</div>

<style>
  .drp {
    --drp-cell: 2.125rem;
    --drp-tint: color-mix(in srgb, var(--color-primary) 14%, transparent);
    display: flex;
    gap: 0.75rem;
    /* Largeur ferme : en pourcentage, une bulle en max-content tasserait les jours. */
    width: 35rem;
    max-width: 100%;
    padding: 0.75rem;
    box-sizing: border-box;
    color: var(--color-on-surface, var(--on-surface));
  }

  .drp-presets {
    display: flex;
    flex: 0 0 9.375rem;
    flex-direction: column;
    gap: 0.125rem;
  }

  .drp-preset {
    padding: 0.4375rem 0.625rem;
    border-radius: 0.625rem;
    font: inherit;
    font-size: 0.8125rem;
    text-align: left;
    color: inherit;
    background: none;
    border: 0;
    cursor: pointer;
  }

  .drp-preset:hover {
    background: var(--color-surface-container, var(--surface-container));
  }

  .drp-main {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
    gap: 0.5rem;
  }

  .drp-head {
    display: flex;
    align-items: center;
    gap: 0.25rem;
  }

  .drp-title {
    margin-right: auto;
    padding: 0.375rem 0.6875rem;
    border-radius: 999px;
    font: inherit;
    font-size: 0.9375rem;
    font-weight: 700;
    color: inherit;
    background: none;
    border: 0;
    cursor: pointer;
  }

  .drp-title:hover:not(:disabled) {
    background: var(--color-surface-container, var(--surface-container));
  }

  .drp-title:disabled {
    cursor: default;
  }

  .drp-nav {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.875rem;
    height: 1.875rem;
    padding: 0;
    border-radius: 999px;
    color: inherit;
    background: none;
    border: 0;
    cursor: pointer;
  }

  .drp-nav:hover {
    background: var(--color-surface-container, var(--surface-container));
  }

  .drp-body {
    overflow: hidden;
    min-height: calc(var(--drp-cell) * 7);
    user-select: none;
  }

  .drp-row {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
  }

  .drp-weekdays {
    padding-bottom: 0.1875rem;
    font-size: 0.75rem;
    text-align: center;
    color: var(--color-on-surface-variant, var(--on-surface-variant));
  }

  .drp-cell {
    position: relative;
    display: flex;
    justify-content: center;
    height: var(--drp-cell);
  }

  /* Bandeau continu : demi-cellule aux extrémités, cellule entière au milieu. */
  .drp-cell.mid::before,
  .drp-cell.start::before,
  .drp-cell.end::before {
    content: '';
    position: absolute;
    inset-block: 0;
    background: var(--drp-tint);
  }

  .drp-cell.mid::before {
    inset-inline: 0;
  }

  .drp-cell.start::before {
    inset-inline: 50% 0;
    border-radius: 999px 0 0 999px;
  }

  .drp-cell.end::before {
    inset-inline: 0 50%;
    border-radius: 0 999px 999px 0;
  }

  .drp-cell.mid.first::before {
    border-radius: 999px 0 0 999px;
  }

  .drp-cell.mid.last::before {
    border-radius: 0 999px 999px 0;
  }

  .drp-cell.mid.first.last::before {
    border-radius: 999px;
  }

  .drp-day {
    position: relative;
    width: var(--drp-cell);
    height: var(--drp-cell);
    padding: 0;
    border-radius: 50%;
    font: inherit;
    font-size: 0.8125rem;
    color: inherit;
    background: none;
    border: 0;
    cursor: pointer;
    transition: background-color 120ms ease, color 120ms ease;
  }

  .drp-day:hover:not(.edge) {
    background: var(--color-surface-container-high, var(--surface-container-high));
  }

  .drp-day.now:not(.edge) {
    box-shadow: inset 0 0 0 1.5px var(--color-primary);
  }

  .drp-day.edge {
    font-weight: 600;
    color: var(--color-on-primary);
    background: var(--color-primary);
  }

  .drp-day[aria-disabled='true'] {
    opacity: 0.35;
    cursor: not-allowed;
  }

  .drp-day:focus-visible,
  .drp-big:focus-visible,
  .drp-preset:focus-visible,
  .drp-title:focus-visible,
  .drp-nav:focus-visible {
    outline: 2px solid var(--color-primary);
    outline-offset: 2px;
  }

  .drp-track {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0.1875rem;
    padding: 0.3125rem;
    border-radius: 1.25rem;
    background: var(--color-surface-container, var(--surface-container));
  }

  .drp-big {
    height: 2.75rem;
    border-radius: 999px;
    font: inherit;
    font-size: 0.8125rem;
    color: inherit;
    background: none;
    border: 0;
    cursor: pointer;
  }

  .drp-big:hover {
    background: var(--color-surface-container-high, var(--surface-container-high));
  }

  .drp-big.now {
    box-shadow: inset 0 0 0 1.5px var(--color-primary);
  }

  .drp-big[aria-pressed='true'] {
    font-weight: 600;
    color: var(--color-on-primary);
    background: var(--color-primary);
  }

  .drp-foot {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding-top: 0.5rem;
    border-top: 1px solid var(--color-outline-variant, var(--outline-variant));
  }

  .drp-summary {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .drp-range {
    font-size: 0.8125rem;
    font-weight: 600;
  }

  .drp-count {
    font-size: 0.75rem;
    color: var(--color-on-surface-variant, var(--on-surface-variant));
  }

  .drp-actions {
    display: flex;
    gap: 0.375rem;
  }

  .drp-sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (max-width: 560px) {
    .drp {
      flex-direction: column;
      padding: 0.25rem 0;
    }

    .drp-presets {
      flex: none;
      flex-direction: row;
      overflow-x: auto;
      padding-bottom: 0.25rem;
    }

    .drp-preset {
      flex: none;
      white-space: nowrap;
      border: 1px solid var(--color-outline-variant, var(--outline-variant));
      border-radius: 999px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .drp-day {
      transition: none;
    }
  }
</style>
