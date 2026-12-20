/** Logique pure de la barre d'onglets mobile : choix, ordre, recherche et persistance injectable. */
/** Adaptateur de persistance : l'appelant décide où vivent les onglets choisis. */
export interface MobileTabsStorage {
    /** Identifiants choisis, ou `null` si l'utilisateur n'a rien choisi. */
    load(): string[] | null;
    /** Enregistre le choix ; `null` efface (retour aux onglets par défaut). */
    save(ids: string[] | null): void;
}
export declare const DEFAULT_TAB_SLOTS = 4;
/** Garde les identifiants non vides, uniques, dans la limite des emplacements. */
export declare function sanitizeTabIds(entries: unknown, slots?: number): string[];
/**
 * Onglets à afficher. Un identifiant choisi mais devenu inaccessible est écarté ;
 * si rien ne survit, on retombe sur les défauts puis sur les premières entrées
 * disponibles, pour que la barre ne se réduise jamais au seul bouton « Plus ».
 */
export declare function resolveTabs<T extends {
    id: string;
}>(available: T[], chosen: string[] | null, defaultIds?: string[], slots?: number): T[];
export declare function moveTab(ids: string[], index: number, direction: -1 | 1): string[];
/** Retire un onglet, mais jamais le dernier. */
export declare function removeTab(ids: string[], id: string): string[];
export declare function addTab(ids: string[], id: string, slots?: number): string[];
/** Recherche insensible à la casse et aux accents sur le libellé et les mots-clés. */
export declare function filterNavItems<T extends {
    label: string;
    keywords?: string[];
}>(items: T[], query: string): T[];
/** Adaptateur `localStorage` prêt à l'emploi ; ne plante jamais si le stockage est indisponible. */
export declare function localStorageTabsStorage(key: string, slots?: number): MobileTabsStorage;
