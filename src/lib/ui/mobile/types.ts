import type { Snippet } from 'svelte';
import type { MobileTabsStorage } from '../../utils/mobileTabs.js';

export interface MobileNavItem {
  id: string;
  label: string;
  /** Libellé court pour la barre du bas (repli : `label`). */
  shortLabel?: string;
  icon?: string;
  href?: string;
  badge?: number;
  /** Mots supplémentaires pris en compte par la recherche. */
  keywords?: string[];
  /** Page inactive : affichée estompée, avec une mention pour les lecteurs d'écran. */
  off?: boolean;
  /** Absente du menu, de la recherche et du choix des onglets. */
  hidden?: boolean;
}

export interface MobileNavGroup {
  id: string;
  label: string;
  icon?: string;
  /** Rendu à plat en tête de liste plutôt qu'en accordéon. */
  flat?: boolean;
  items: MobileNavItem[];
}

export interface MobileTabsOptions {
  /** Nombre d'emplacements, hors bouton « Plus » (défaut : 4). */
  slots?: number;
  /** Identifiants préférés tant que l'utilisateur n'a rien choisi. */
  defaultIds?: string[];
  /** Persistance du choix. Sans adaptateur, le choix ne vit que le temps de la session. */
  storage?: MobileTabsStorage;
}

export interface MobileShellBack {
  label: string;
  href?: string;
  onSelect: () => void | Promise<void>;
}

/**
 * Données de la coque téléphone. Passée à `DashboardShell` via `mobile`,
 * elle remplace sidebar, barre du haut et barre d'onglets quand `isPhone`.
 */
export interface MobileShellConfig {
  groups: MobileNavGroup[];
  activeId?: string | null;
  pinnedIds?: string[];
  onTogglePin?: (item: MobileNavItem) => void;
  /** Navigation vers une page ; l'appelant gère garde-fous et routeur. */
  onSelect: (item: MobileNavItem) => void | Promise<void>;
  /** `false` : barre figée, sans éditeur d'onglets. */
  tabs?: MobileTabsOptions | false;
  /** Flèche de retour à la place du bloc titre. */
  back?: MobileShellBack | null;
  /** Ligne secondaire sous le titre (ex. nom du serveur). */
  titleContext?: string;
  /** Remplace le bloc titre de la barre du haut. */
  topbarLead?: Snippet;
  /** Actions de la barre du haut, avant l'avatar (ex. cloche). */
  topbarActions?: Snippet;
  /** En tête de la feuille de navigation (ex. bannière). */
  navTop?: Snippet;
  /** En tête de la feuille de compte (ex. changement de serveur). */
  accountTop?: Snippet;
}

export type MobileSheetName = 'nav' | 'account' | 'tabs';

/** Les feuilles sont portées dans <body> : elles portent leurs propres variables. */
export const MOBILE_VARS = [
  '--ms-surface: var(--color-surface-container-lowest, var(--surface-container-lowest, var(--surface, #fff)))',
  '--ms-surface-2: var(--color-surface-container, var(--surface-container, var(--surface-muted, #f1f1f4)))',
  '--ms-border: var(--color-outline-variant, var(--outline-variant, var(--border, #d9d9e0)))',
  '--ms-ink: var(--color-on-surface, var(--on-surface, var(--ink, #14141a)))',
  '--ms-muted: var(--color-on-surface-variant, var(--on-surface-variant, var(--ink-muted, #62626e)))',
  '--ms-accent: var(--accent, var(--color-primary, var(--primary-color, #5865f2)))',
  '--ms-accent-ink: var(--accent-ink, var(--color-on-primary, var(--on-primary-color, #fff)))',
].join(';');
