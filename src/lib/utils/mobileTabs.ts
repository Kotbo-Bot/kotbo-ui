/** Logique pure de la barre d'onglets mobile : choix, ordre, recherche et persistance injectable. */

/** Adaptateur de persistance : l'appelant décide où vivent les onglets choisis. */
export interface MobileTabsStorage {
  /** Identifiants choisis, ou `null` si l'utilisateur n'a rien choisi. */
  load(): string[] | null;
  /** Enregistre le choix ; `null` efface (retour aux onglets par défaut). */
  save(ids: string[] | null): void;
}

export const DEFAULT_TAB_SLOTS = 4;

/** Garde les identifiants non vides, uniques, dans la limite des emplacements. */
export function sanitizeTabIds(entries: unknown, slots = DEFAULT_TAB_SLOTS): string[] {
  if (!Array.isArray(entries)) return [];
  const ids = entries
    .filter((entry): entry is string => typeof entry === 'string')
    .map((entry) => entry.trim())
    .filter(Boolean);
  return [...new Set(ids)].slice(0, Math.max(0, slots));
}

/**
 * Onglets à afficher. Un identifiant choisi mais devenu inaccessible est écarté ;
 * si rien ne survit, on retombe sur les défauts puis sur les premières entrées
 * disponibles, pour que la barre ne se réduise jamais au seul bouton « Plus ».
 */
export function resolveTabs<T extends { id: string }>(
  available: T[],
  chosen: string[] | null,
  defaultIds: string[] = [],
  slots = DEFAULT_TAB_SLOTS,
): T[] {
  const byId = new Map(available.map((item) => [item.id, item]));
  if (chosen) {
    const picked = chosen.map((id) => byId.get(id)).filter((item): item is T => !!item);
    if (picked.length > 0) return picked.slice(0, slots);
  }
  const preferred = defaultIds.map((id) => byId.get(id)).filter((item): item is T => !!item);
  const extras = available.filter((item) => !defaultIds.includes(item.id));
  return [...preferred, ...extras].slice(0, slots);
}

export function moveTab(ids: string[], index: number, direction: -1 | 1): string[] {
  const target = index + direction;
  if (index < 0 || index >= ids.length || target < 0 || target >= ids.length) return ids;
  const next = [...ids];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

/** Retire un onglet, mais jamais le dernier. */
export function removeTab(ids: string[], id: string): string[] {
  return ids.length <= 1 ? ids : ids.filter((entry) => entry !== id);
}

export function addTab(ids: string[], id: string, slots = DEFAULT_TAB_SLOTS): string[] {
  return ids.length >= slots || ids.includes(id) ? ids : [...ids, id];
}

function normalize(value: string): string {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

/** Recherche insensible à la casse et aux accents sur le libellé et les mots-clés. */
export function filterNavItems<T extends { label: string; keywords?: string[] }>(
  items: T[],
  query: string,
): T[] {
  const needle = normalize(query.trim());
  if (!needle) return [];
  return items.filter((item) =>
    [item.label, ...(item.keywords ?? [])].some((text) => normalize(text).includes(needle)),
  );
}

/** Adaptateur `localStorage` prêt à l'emploi ; ne plante jamais si le stockage est indisponible. */
export function localStorageTabsStorage(key: string, slots = DEFAULT_TAB_SLOTS): MobileTabsStorage {
  return {
    load() {
      try {
        const raw = localStorage.getItem(key);
        if (!raw) return null;
        const ids = sanitizeTabIds(JSON.parse(raw), slots);
        return ids.length > 0 ? ids : null;
      } catch {
        return null;
      }
    },
    save(ids) {
      try {
        if (ids === null) localStorage.removeItem(key);
        else localStorage.setItem(key, JSON.stringify(ids));
      } catch {
        /* stockage indisponible : le choix reste en mémoire pour la session */
      }
    },
  };
}
