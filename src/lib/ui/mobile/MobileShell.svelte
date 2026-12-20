<script lang="ts">
  import type { Snippet } from 'svelte';
  import { getMessages } from '../../config.svelte.js';
  import { MobileTabsStore } from '../../stores/mobileTabs.svelte.js';
  import type { ShellThemeMode, ShellUserMenuLink } from '../DashboardShell.svelte';
  import MobileTabBar from './MobileTabBar.svelte';
  import MobileTopBar from './MobileTopBar.svelte';
  import MobileNavSheet from './MobileNavSheet.svelte';
  import MobileAccountSheet from './MobileAccountSheet.svelte';
  import MobileTabEditor from './MobileTabEditor.svelte';
  import {
    MOBILE_VARS,
    type MobileNavItem,
    type MobileSheetName,
    type MobileShellConfig,
  } from './types.js';

  let {
    config,
    title,
    username,
    roleLabel = '',
    avatarUrl,
    userMenuLinks = [],
    themeMode,
    onThemeChange,
    onNavigate,
    onLogout,
    userMenuExtra,
    children,
  }: {
    config: MobileShellConfig;
    title: string;
    username: string;
    roleLabel?: string;
    avatarUrl: string;
    userMenuLinks?: ShellUserMenuLink[];
    themeMode?: ShellThemeMode;
    onThemeChange?: (mode: ShellThemeMode) => void;
    onNavigate?: (path: string) => void;
    onLogout?: () => void;
    userMenuExtra?: Snippet;
    children: Snippet;
  } = $props();

  const msgs = $derived(getMessages());

  // Un seul panneau à la fois.
  let sheet = $state<MobileSheetName | null>(null);

  const canEditTabs = $derived(config.tabs !== false);
  // Les options de barre sont lues une fois : l'adaptateur de stockage n'est pas réactif.
  // svelte-ignore state_referenced_locally
  const tabOptions = config.tabs === false ? {} : (config.tabs ?? {});
  const store = new MobileTabsStore(tabOptions);

  const available = $derived(config.groups.flatMap((g) => g.items).filter((i) => !i.hidden));
  const tabs = $derived(store.resolve(available));

  async function select(item: MobileNavItem) {
    sheet = null;
    if (item.id === config.activeId) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    await config.onSelect(item);
  }

  function selectLink(link: ShellUserMenuLink) {
    sheet = null;
    if (link.onSelect) link.onSelect();
    else onNavigate?.(link.href);
  }
</script>

<div class="mshell" style={MOBILE_VARS}>
  <MobileTopBar
    {title}
    context={config.titleContext}
    back={config.back}
    {avatarUrl}
    accountOpen={sheet === 'account'}
    lead={config.topbarLead}
    actions={config.topbarActions}
    onaccount={() => (sheet = sheet === 'account' ? null : 'account')}
  />

  <main id="main-content" tabindex="-1" class="mshell__main">
    {@render children()}
  </main>

  <MobileTabBar
    {tabs}
    activeId={config.activeId}
    moreOpen={sheet === 'nav'}
    navLabel={msgs.shell_mobile_nav()}
    editable={canEditTabs}
    onselect={select}
    onmore={() => (sheet = sheet === 'nav' ? null : 'nav')}
    onedit={() => (sheet = 'tabs')}
  />
</div>

<MobileNavSheet
  open={sheet === 'nav'}
  groups={config.groups}
  activeId={config.activeId}
  pinnedIds={config.pinnedIds}
  {canEditTabs}
  top={config.navTop}
  onselect={select}
  ontogglepin={config.onTogglePin}
  onedittabs={() => (sheet = 'tabs')}
  onclose={() => (sheet = null)}
/>

<MobileAccountSheet
  open={sheet === 'account'}
  {username}
  {roleLabel}
  {avatarUrl}
  links={userMenuLinks}
  {themeMode}
  {canEditTabs}
  top={config.accountTop}
  extra={userMenuExtra}
  onthemechange={onThemeChange}
  onlink={selectLink}
  onedittabs={() => (sheet = 'tabs')}
  onlogout={onLogout
    ? () => {
        sheet = null;
        onLogout();
      }
    : undefined}
  onclose={() => (sheet = null)}
/>

{#if canEditTabs}
  <MobileTabEditor open={sheet === 'tabs'} groups={config.groups} {store} onclose={() => (sheet = null)} />
{/if}

<style>
  .mshell {
    min-height: 100dvh;
    background: var(--bg, var(--color-background, var(--ms-surface)));
    color: var(--ms-ink);
  }
  .mshell__main {
    min-width: 0;
    padding-bottom: calc(3.25rem + env(safe-area-inset-bottom, 0px));
    outline: none;
  }
</style>
