<script lang="ts">
  import { getMessages } from '../config.svelte.js';
  import Papicon from '../icons/Papicon.svelte';
  import { hexToHsv, hsvToHex, normalizeHex, type Hsv } from '../utils/color.js';
  import Modal from './Modal.svelte';
  import Button from './Button.svelte';

  let {
    value = $bindable('#5865F2'),
    presets = [
      '#5865F2',
      '#57F287',
      '#FEE75C',
      '#EB459E',
      '#ED4245',
      '#1ABC9C',
      '#3498DB',
      '#9B59B6',
      '#E67E22',
      '#95A5A6',
      '#2C3E50',
      '#FFFFFF',
    ],
    onchange,
    compact = false,
    disabled = false,
    id,
    ariaLabel,
  }: {
    value?: string;
    presets?: string[];
    onchange?: (color: string) => void;
    /** Pastille seule (sans code ni chevron), à placer à côté d'un champ texte. */
    compact?: boolean;
    disabled?: boolean;
    id?: string;
    ariaLabel?: string;
  } = $props();

  const msgs = $derived(getMessages());

  let showModal = $state(false);
  let tempValue = $state('#5865F2');
  let hsv = $state<Hsv>({ h: 235, s: 0.64, v: 0.95 });
  let pad = $state<HTMLDivElement>();
  const canPickScreen = typeof window !== 'undefined' && 'EyeDropper' in window;

  function setFromHex(hex: string) {
    tempValue = hex;
    const n = normalizeHex(hex);
    if (!n) return;
    const next = hexToHsv(n);
    // Un gris n'a pas de teinte : on garde celle du curseur plutôt que de la remettre à 0.
    hsv = next.s === 0 || next.v === 0 ? { ...next, h: hsv.h } : next;
  }

  function setFromHsv(next: Hsv) {
    hsv = next;
    tempValue = hsvToHex(next);
  }

  function openPicker() {
    if (disabled) return;
    setFromHex(normalizeHex(value) ?? '#5865F2');
    showModal = true;
  }

  function saveColor() {
    const n = normalizeHex(tempValue);
    if (!n) return;
    value = n;
    onchange?.(n);
    showModal = false;
  }

  function getPreviewColor(color: string) {
    return normalizeHex(color) ?? 'transparent';
  }

  function movePad(e: PointerEvent) {
    if (!pad) return;
    const r = pad.getBoundingClientRect();
    const s = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const v = 1 - Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    setFromHsv({ ...hsv, s, v });
  }

  function padDown(e: PointerEvent) {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    movePad(e);
  }

  function padKey(e: KeyboardEvent) {
    const step = e.shiftKey ? 0.1 : 0.02;
    const d: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    };
    const delta = d[e.key];
    if (!delta) return;
    e.preventDefault();
    setFromHsv({
      ...hsv,
      s: Math.min(1, Math.max(0, hsv.s + delta[0])),
      v: Math.min(1, Math.max(0, hsv.v + delta[1])),
    });
  }

  async function pickFromScreen() {
    try {
      // @ts-expect-error EyeDropper n'est pas encore dans lib.dom
      const { sRGBHex } = await new window.EyeDropper().open();
      setFromHex(sRGBHex);
    } catch {
      // annulé par l'utilisateur
    }
  }

  const hueColor = $derived(hsvToHex({ h: hsv.h, s: 1, v: 1 }));
  const valid = $derived(normalizeHex(tempValue) !== null);
</script>

<button
  type="button"
  {id}
  {disabled}
  aria-label={ariaLabel}
  onclick={openPicker}
  class="kotbo-color-trigger {compact ? 'kotbo-color-trigger--compact' : ''}"
>
  <span class="kotbo-color-trigger__left">
    <span class="kotbo-color-trigger__swatch" style="background-color: {getPreviewColor(value)};"></span>
    {#if !compact}<span class="kotbo-color-trigger__val">{value || msgs.color_none()}</span>{/if}
  </span>
  {#if !compact}<span class="kotbo-color-trigger__chev"><Papicon icon="chevron-down" size={16} /></span>{/if}
</button>

<Modal bind:open={showModal} title={msgs.color_title()} size="sm">
  <div class="kotbo-color-body">
    <div class="kotbo-color-preview" style="background-color: {getPreviewColor(tempValue)};">
      <div class="kotbo-color-preview__scrim"></div>
      <span class="kotbo-color-preview__hex">{tempValue}</span>
      <span class="kotbo-color-preview__label">{msgs.color_preview()}</span>
    </div>

    <div
      bind:this={pad}
      class="kotbo-color-pad"
      style="background-color: {hueColor};"
      role="slider"
      tabindex="0"
      aria-label={msgs.color_pad()}
      aria-valuemin="0"
      aria-valuemax="100"
      aria-valuenow={Math.round(hsv.s * 100)}
      aria-valuetext="{Math.round(hsv.s * 100)} % / {Math.round(hsv.v * 100)} %"
      onpointerdown={padDown}
      onpointermove={(e) => e.buttons === 1 && movePad(e)}
      onkeydown={padKey}
    >
      <span
        class="kotbo-color-pad__thumb"
        style="left: {hsv.s * 100}%; top: {(1 - hsv.v) * 100}%; background-color: {getPreviewColor(tempValue)};"
      ></span>
    </div>

    <input
      type="range"
      min="0"
      max="359"
      step="1"
      value={Math.round(hsv.h)}
      class="kotbo-color-hue"
      aria-label={msgs.color_hue()}
      oninput={(e) => setFromHsv({ ...hsv, h: Number(e.currentTarget.value) })}
    />

    <div class="kotbo-color-hexrow">
      <label class="field kotbo-color-hexfield">
        <span class="field-label">{msgs.color_hex()}</span>
        <input
          type="text"
          value={tempValue}
          oninput={(e) => setFromHex(e.currentTarget.value)}
          class="input kotbo-color-hex-input"
          placeholder="#FFFFFF"
          maxlength="7"
          aria-invalid={!valid}
        />
      </label>
      {#if canPickScreen}
        <button type="button" class="kotbo-color-eyedropper" onclick={pickFromScreen} aria-label={msgs.color_eyedropper()} title={msgs.color_eyedropper()}>
          <Papicon icon="pipette" size={18} />
        </button>
      {/if}
    </div>

    <div>
      <span class="field-label">{msgs.color_presets()}</span>
      <div class="kotbo-color-palette">
        {#each presets as pc (pc)}
          <button
            type="button"
            onclick={() => setFromHex(pc)}
            class="kotbo-color-swatch {tempValue?.toLowerCase() === pc.toLowerCase() ? 'kotbo-color-swatch--active' : ''}"
            style="background-color: {pc};"
            title={pc}
            aria-label={pc}
          ></button>
        {/each}
      </div>
    </div>
  </div>

  {#snippet footer()}
    <div class="kotbo-color-footer">
      <Button variant="ghost" onclick={() => (showModal = false)}>{msgs.common_cancel()}</Button>
      <Button variant="primary" onclick={saveColor} disabled={!valid}>{msgs.common_apply()}</Button>
    </div>
  {/snippet}
</Modal>

<style>
  .kotbo-color-trigger {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: color-mix(in srgb, var(--color-surface-container-high, var(--surface-container-high)) 45%, transparent);
    border: 1px solid var(--color-field-border, var(--field-border-color));
    border-radius: 0.5rem;
    padding: 0.625rem 0.875rem;
    font-family: inherit;
    font-size: 0.875rem;
    color: var(--color-on-surface, var(--on-surface));
    cursor: pointer;
    transition: background-color 150ms ease;
  }

  .kotbo-color-trigger:hover {
    background: color-mix(in srgb, var(--color-surface-container-high, var(--surface-container-high)) 70%, transparent);
  }

  .kotbo-color-trigger__left {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }

  .kotbo-color-trigger__swatch {
    width: 1.5rem;
    height: 1.5rem;
    border-radius: 9999px;
    border: 1px solid rgba(128, 128, 128, 0.35);
    flex-shrink: 0;
  }

  .kotbo-color-trigger__val {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-weight: 700;
  }

  .kotbo-color-trigger__chev {
    display: inline-flex;
    color: var(--color-on-surface-variant, var(--on-surface-variant));
  }

  .kotbo-color-body {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
  }

  .kotbo-color-preview {
    width: 100%;
    height: 6rem;
    border-radius: 0.625rem;
    border: 1px solid var(--color-outline-variant, var(--outline-variant));
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    position: relative;
    overflow: hidden;
  }

  .kotbo-color-preview__scrim {
    position: absolute;
    inset: 0;
    background: linear-gradient(to top, rgba(0, 0, 0, 0.5), transparent);
  }

  .kotbo-color-preview__hex,
  .kotbo-color-preview__label {
    position: relative;
    z-index: 1;
    color: #ffffff;
    text-shadow: 0 1px 3px rgba(0, 0, 0, 0.45);
  }

  .kotbo-color-preview__hex {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-weight: 600;
    font-size: 1.125rem;
  }

  .kotbo-color-preview__label {
    font-size: 0.75rem;
    font-weight: 600;
    opacity: 0.85;
  }

  .kotbo-color-hex-input {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    text-transform: uppercase;
  }

  .kotbo-color-palette {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 0.625rem;
  }

  .kotbo-color-swatch {
    width: 2.25rem;
    height: 2.25rem;
    justify-self: center;
    border-radius: 9999px;
    border: 2px solid var(--color-outline-variant, var(--outline-variant));
    cursor: pointer;
    transition: transform 120ms ease, box-shadow 120ms ease;
  }

  .kotbo-color-swatch:active {
    transform: scale(0.95);
  }

  .kotbo-color-swatch--active {
    border-color: var(--color-primary, var(--primary-color));
    box-shadow: 0 0 0 2px var(--color-surface-container-lowest, var(--surface-container-lowest)), 0 0 0 4px var(--color-primary, var(--primary-color));
  }

  .kotbo-color-footer {
    display: flex;
    justify-content: flex-end;
    gap: 0.5rem;
  }


  .kotbo-color-trigger:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .kotbo-color-trigger--compact {
    width: auto;
    padding: 0.3125rem;
    flex-shrink: 0;
  }

  .kotbo-color-trigger--compact .kotbo-color-trigger__swatch {
    width: 1.75rem;
    height: 1.75rem;
    border-radius: 0.375rem;
  }

  .kotbo-color-pad {
    position: relative;
    width: 100%;
    height: 10rem;
    border-radius: 0.625rem;
    cursor: crosshair;
    touch-action: none;
    background-image: linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent);
    border: 1px solid var(--color-outline-variant, var(--outline-variant));
  }

  .kotbo-color-pad:focus-visible {
    outline: 2px solid var(--color-primary, var(--primary-color));
    outline-offset: 2px;
  }

  .kotbo-color-pad__thumb {
    position: absolute;
    width: 1.125rem;
    height: 1.125rem;
    margin: -0.5625rem 0 0 -0.5625rem;
    border-radius: 9999px;
    border: 2px solid #fff;
    box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.5), 0 1px 4px rgba(0, 0, 0, 0.4);
    pointer-events: none;
  }

  .kotbo-color-hue {
    appearance: none;
    -webkit-appearance: none;
    width: 100%;
    height: 0.75rem;
    border-radius: 9999px;
    background: linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00);
    cursor: pointer;
    margin: 0;
  }

  .kotbo-color-hue::-webkit-slider-thumb {
    -webkit-appearance: none;
    width: 1.125rem;
    height: 1.125rem;
    border-radius: 9999px;
    background: #fff;
    border: 2px solid rgba(0, 0, 0, 0.45);
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.4);
  }

  .kotbo-color-hue::-moz-range-thumb {
    width: 1rem;
    height: 1rem;
    border-radius: 9999px;
    background: #fff;
    border: 2px solid rgba(0, 0, 0, 0.45);
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.4);
  }

  .kotbo-color-hue:focus-visible {
    outline: 2px solid var(--color-primary, var(--primary-color));
    outline-offset: 3px;
  }

  .kotbo-color-hexrow {
    display: flex;
    align-items: flex-end;
    gap: 0.5rem;
  }

  .kotbo-color-hexfield {
    flex: 1;
    min-width: 0;
  }

  .kotbo-color-eyedropper {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2.5rem;
    height: 2.5rem;
    flex-shrink: 0;
    border-radius: 0.5rem;
    border: 1px solid var(--color-field-border, var(--field-border-color));
    background: transparent;
    color: var(--color-on-surface, var(--on-surface));
    cursor: pointer;
  }

  .kotbo-color-eyedropper:hover {
    background: color-mix(in srgb, var(--color-surface-container-high, var(--surface-container-high)) 70%, transparent);
  }

  @media (max-width: 767px) {
    .kotbo-color-palette {
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 0.5rem;
    }
  }
</style>
