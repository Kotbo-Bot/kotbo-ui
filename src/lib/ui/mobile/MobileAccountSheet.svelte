<script lang="ts">
  import type { Snippet } from 'svelte';
  import Papicon from '../../icons/Papicon.svelte';
  import BottomSheet from '../BottomSheet.svelte';
  import { getMessages } from '../../config.svelte.js';
  import type { ShellThemeMode, ShellUserMenuLink } from '../DashboardShell.svelte';
  import { MOBILE_VARS } from './types.js';

  let {
    open,
    username,
    roleLabel = '',
    avatarUrl,
    links = [],
    themeMode,
    canEditTabs,
    top,
    extra,
    onthemechange,
    onlink,
    onedittabs,
    onlogout,
    onclose,
  }: {
    open: boolean;
    username: string;
    roleLabel?: string;
    avatarUrl: string;
    links?: ShellUserMenuLink[];
    themeMode?: ShellThemeMode;
    canEditTabs: boolean;
    top?: Snippet;
    extra?: Snippet;
    onthemechange?: (mode: ShellThemeMode) => void;
    onlink: (link: ShellUserMenuLink) => void;
    onedittabs: () => void;
    onlogout?: () => void;
    onclose: () => void;
  } = $props();

  const msgs = $derived(getMessages());
  const themes = $derived<{ value: ShellThemeMode; label: string }[]>([
    { value: 'auto', label: msgs.shell_theme_auto() },
    { value: 'light', label: msgs.shell_theme_light() },
    { value: 'dark', label: msgs.shell_theme_dark() },
  ]);
  const isExternal = (l: ShellUserMenuLink) => Boolean(l.external || l.href.startsWith('http'));
</script>

<BottomSheet {open} title={msgs.mshell_account()} {onclose}>
  {#snippet footer()}
    {#if onlogout}
      <button type="button" class="ac__logout" style={MOBILE_VARS} onclick={onlogout}>
        <Papicon icon="log-out" size={16} />
        <span>{msgs.shell_logout()}</span>
      </button>
    {/if}
  {/snippet}

  <div class="ac" style={MOBILE_VARS}>
    <div class="ac__identity">
      <img src={avatarUrl} alt="" referrerpolicy="no-referrer" width="40" height="40" />
      <span class="ac__identity-text">
        <span class="ac__name">{username}</span>
        {#if roleLabel}<span class="ac__hint">{roleLabel}</span>{/if}
      </span>
    </div>

    {#if top}{@render top()}{/if}

    {#if themeMode !== undefined && onthemechange}
      <h3 class="ac__label">{msgs.mshell_appearance()}</h3>
      <div class="ac__setting">
        <span>{msgs.shell_theme()}</span>
        <div class="ac__segmented" role="group" aria-label={msgs.shell_theme_group()}>
          {#each themes as opt (opt.value)}
            <button
              type="button"
              class:ac__segment--on={themeMode === opt.value}
              aria-pressed={themeMode === opt.value}
              onclick={() => onthemechange(opt.value)}
            >
              {opt.label}
            </button>
          {/each}
        </div>
      </div>
    {/if}

    {#if extra}{@render extra()}{/if}

    {#if links.length > 0 || canEditTabs}
      <ul class="ac__list">
        {#if canEditTabs}
          <li>
            <button type="button" class="ac__row" aria-haspopup="dialog" onclick={onedittabs}>
              <span class="ac__icon"><Papicon icon="tune" size={20} /></span>
              <span class="ac__row-label">{msgs.mshell_tabs_title()}</span>
            </button>
          </li>
        {/if}
        {#each links as link (link.id)}
          <li>
            <a
              class="ac__row"
              href={link.href}
              target={isExternal(link) ? '_blank' : undefined}
              rel={isExternal(link) ? 'noopener noreferrer' : undefined}
              onclick={(e) => {
                if (isExternal(link)) return;
                e.preventDefault();
                onlink(link);
              }}
            >
              <span class="ac__icon"><Papicon icon={link.icon} size={20} /></span>
              <span class="ac__row-label">{link.label}</span>
              {#if isExternal(link)}<Papicon icon="external-link" size={16} class="ac__chevron" />{/if}
            </a>
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</BottomSheet>

<style>
  .ac {
    color: var(--ms-ink);
    padding-bottom: 0.5rem;
  }
  .ac__identity {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    min-height: 3.5rem;
    padding: 0.25rem 0.5rem;
  }
  .ac__identity img {
    width: 2.5rem;
    height: 2.5rem;
    border-radius: 999px;
    object-fit: cover;
  }
  .ac__identity-text {
    display: flex;
    min-width: 0;
    flex-direction: column;
  }
  .ac__name {
    overflow: hidden;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ac__hint {
    color: var(--ms-muted);
    font-size: 0.75rem;
  }
  .ac__label {
    margin: 1rem 0 0.25rem;
    padding: 0 0.5rem;
    color: var(--ms-muted);
    font-size: 0.75rem;
    font-weight: 600;
  }
  .ac__setting {
    display: flex;
    min-height: 2.75rem;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.25rem 0.5rem;
  }
  .ac__segmented {
    display: flex;
    padding: 0.125rem;
    border: 1px solid var(--ms-border);
    border-radius: 999px;
    background: var(--ms-surface-2);
  }
  .ac__segmented button {
    min-width: 3.5rem;
    min-height: 2.75rem;
    padding: 0 0.75rem;
    border: 0;
    border-radius: 999px;
    background: none;
    color: var(--ms-muted);
    font: inherit;
    font-size: 0.8125rem;
    font-weight: 500;
  }
  .ac__segmented button.ac__segment--on {
    background: var(--ms-accent);
    color: var(--ms-accent-ink);
  }
  .ac__list {
    margin: 0.75rem 0 0;
    padding: 0;
    list-style: none;
  }
  .ac__row {
    display: flex;
    width: 100%;
    min-height: 2.75rem;
    align-items: center;
    gap: 0.75rem;
    padding: 0.375rem 0.5rem;
    border: 0;
    border-radius: 0.75rem;
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    text-decoration: none;
    -webkit-tap-highlight-color: transparent;
  }
  .ac__row:active {
    background: var(--ms-surface-2);
  }
  .ac__icon {
    display: grid;
    width: 1.5rem;
    place-items: center;
    color: var(--ms-muted);
  }
  .ac__row-label {
    min-width: 0;
    flex: 1;
  }
  .ac :global(.ac__chevron) {
    color: var(--ms-muted);
  }
  .ac__row:focus-visible,
  .ac__segmented button:focus-visible,
  .ac__logout:focus-visible {
    outline: 2px solid var(--ms-accent);
    outline-offset: -2px;
  }
  .ac__logout {
    display: flex;
    width: 100%;
    min-height: 2.75rem;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    border: 1px solid var(--ms-border);
    border-radius: 0.75rem;
    background: none;
    color: var(--ms-ink);
    font: inherit;
    font-weight: 600;
  }
</style>
