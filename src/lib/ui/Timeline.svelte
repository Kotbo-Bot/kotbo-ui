<!--
  Frise verticale : une pastille par étape, reliée à la suivante, avec à côté un
  titre, une date, un paragraphe, une image ou un contenu libre.
  La pastille est un point, ou porte un court texte (numéro, initiales).
-->
<script lang="ts" module>
  export interface TimelineItem {
    id?: string;
    /** Texte dans la pastille. Sans lui, c'est un simple point. */
    marker?: string;
    tone?: 'neutral' | 'primary' | 'warning' | 'error';
    /** La pastille pulse : étape en cours. */
    live?: boolean;
    title?: string;
    /** Petite ligne grise sous le titre, en général la date. */
    meta?: string;
    /** Date lisible par la machine qui accompagne `meta`. */
    datetime?: string;
    text?: string;
    image?: { src: string; alt: string };
  }
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';

  const {
    items,
    label,
    children,
  }: {
    items: TimelineItem[];
    label?: string;
    /** Contenu ajouté sous le texte de chaque étape. */
    children?: Snippet<[TimelineItem, number]>;
  } = $props();
</script>

<ol class="kt-timeline" aria-label={label}>
  {#each items as item, index (item.id ?? index)}
    <li class="kt-timeline__step">
      <span
        class="kt-timeline__dot kt-timeline__dot--{item.tone ?? 'neutral'}"
        class:kt-timeline__dot--text={item.marker}
        class:kt-timeline__dot--live={item.live}
        aria-hidden={item.marker ? undefined : 'true'}
      >
        {item.marker ?? ''}
      </span>
      <div class="kt-timeline__body">
        {#if item.title}<p class="kt-timeline__title">{item.title}</p>{/if}
        {#if item.meta}
          <p class="kt-timeline__meta">
            {#if item.datetime}<time datetime={item.datetime}>{item.meta}</time>{:else}{item.meta}{/if}
          </p>
        {/if}
        {#if item.text}<p class="kt-timeline__text">{item.text}</p>{/if}
        {#if item.image}<img class="kt-timeline__image" src={item.image.src} alt={item.image.alt} loading="lazy" />{/if}
        {@render children?.(item, index)}
      </div>
    </li>
  {/each}
</ol>

<style>
  /* La colonne des pastilles prend la largeur de la plus large : tout reste aligné. */
  .kt-timeline {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    column-gap: 0.875rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .kt-timeline__step {
    display: grid;
    grid-column: 1 / -1;
    grid-template-columns: subgrid;
    position: relative;
  }

  .kt-timeline__dot {
    position: relative;
    z-index: 1;
    justify-self: center;
    align-self: start;
    width: 0.75rem;
    height: 0.75rem;
    margin-top: 0.25rem;
    border-radius: 9999px;
    background: var(--surface-container-highest);
    color: var(--on-surface);
  }

  .kt-timeline__dot--text {
    display: inline-flex;
    box-sizing: border-box;
    align-items: center;
    justify-content: center;
    width: auto;
    min-width: 1.75rem;
    height: 1.75rem;
    margin-top: 0;
    padding: 0 0.5rem;
    font-size: 0.75rem;
    font-weight: 700;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }

  .kt-timeline__dot--primary { background: var(--primary-color); color: var(--on-primary-color); }
  .kt-timeline__dot--warning { background: var(--warning-color); color: #1a1a1a; }
  .kt-timeline__dot--error { background: var(--error-color); color: var(--on-error-color); }
  .kt-timeline__dot--live { animation: kt-timeline-pulse 1.6s ease-in-out infinite; }

  /* Le trait part sous la pastille et rejoint l'étape suivante. */
  .kt-timeline__step:not(:last-child)::before {
    content: '';
    grid-column: 1;
    grid-row: 1;
    justify-self: center;
    width: 1px;
    margin: 1.25rem 0 0.125rem;
    background: var(--outline-variant);
  }

  .kt-timeline__step:not(:last-child):has(.kt-timeline__dot--text)::before {
    margin-top: 2rem;
  }

  .kt-timeline__dot,
  .kt-timeline__body {
    grid-row: 1;
  }

  .kt-timeline__dot { grid-column: 1; }

  .kt-timeline__body {
    grid-column: 2;
    min-width: 0;
    padding-bottom: 1.25rem;
  }

  .kt-timeline__step:last-child .kt-timeline__body { padding-bottom: 0; }

  .kt-timeline__body p { margin: 0; }
  .kt-timeline__title { font-size: 0.9375rem; font-weight: 600; line-height: 1.35; }
  .kt-timeline__meta { font-size: 0.8125rem; color: var(--on-surface-variant); }
  .kt-timeline__body .kt-timeline__text {
    margin-top: 0.25rem;
    font-size: 0.9375rem;
    line-height: 1.55;
    white-space: pre-line;
    overflow-wrap: anywhere;
  }
  .kt-timeline__image {
    display: block;
    max-width: 100%;
    height: auto;
    margin-top: 0.5rem;
    border-radius: 0.75rem;
  }

  @keyframes kt-timeline-pulse { 50% { opacity: 0.45; } }

  @media (prefers-reduced-motion: reduce) {
    .kt-timeline__dot--live { animation: none; }
  }
</style>
