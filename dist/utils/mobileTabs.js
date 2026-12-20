/** Logique pure de la barre d'onglets mobile : choix, ordre, recherche et persistance injectable. */
export const DEFAULT_TAB_SLOTS = 4;
/** Garde les identifiants non vides, uniques, dans la limite des emplacements. */
export function sanitizeTabIds(entries, slots = DEFAULT_TAB_SLOTS) {
    if (!Array.isArray(entries))
        return [];
    const ids = entries
        .filter((entry) => typeof entry === 'string')
        .map((entry) => entry.trim())
        .filter(Boolean);
    return [...new Set(ids)].slice(0, Math.max(0, slots));
}
/**
 * Onglets à afficher. Un identifiant choisi mais devenu inaccessible est écarté ;
 * si rien ne survit, on retombe sur les défauts puis sur les premières entrées
 * disponibles, pour que la barre ne se réduise jamais au seul bouton « Plus ».
 */
export function resolveTabs(available, chosen, defaultIds = [], slots = DEFAULT_TAB_SLOTS) {
    const byId = new Map(available.map((item) => [item.id, item]));
    if (chosen) {
        const picked = chosen.map((id) => byId.get(id)).filter((item) => !!item);
        if (picked.length > 0)
            return picked.slice(0, slots);
    }
    const preferred = defaultIds.map((id) => byId.get(id)).filter((item) => !!item);
    const extras = available.filter((item) => !defaultIds.includes(item.id));
    return [...preferred, ...extras].slice(0, slots);
}
export function moveTab(ids, index, direction) {
    const target = index + direction;
    if (index < 0 || index >= ids.length || target < 0 || target >= ids.length)
        return ids;
    const next = [...ids];
    [next[index], next[target]] = [next[target], next[index]];
    return next;
}
/** Retire un onglet, mais jamais le dernier. */
export function removeTab(ids, id) {
    return ids.length <= 1 ? ids : ids.filter((entry) => entry !== id);
}
export function addTab(ids, id, slots = DEFAULT_TAB_SLOTS) {
    return ids.length >= slots || ids.includes(id) ? ids : [...ids, id];
}
function normalize(value) {
    return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}
/** Recherche insensible à la casse et aux accents sur le libellé et les mots-clés. */
export function filterNavItems(items, query) {
    const needle = normalize(query.trim());
    if (!needle)
        return [];
    return items.filter((item) => [item.label, ...(item.keywords ?? [])].some((text) => normalize(text).includes(needle)));
}
/** Adaptateur `localStorage` prêt à l'emploi ; ne plante jamais si le stockage est indisponible. */
export function localStorageTabsStorage(key, slots = DEFAULT_TAB_SLOTS) {
    return {
        load() {
            try {
                const raw = localStorage.getItem(key);
                if (!raw)
                    return null;
                const ids = sanitizeTabIds(JSON.parse(raw), slots);
                return ids.length > 0 ? ids : null;
            }
            catch {
                return null;
            }
        },
        save(ids) {
            try {
                if (ids === null)
                    localStorage.removeItem(key);
                else
                    localStorage.setItem(key, JSON.stringify(ids));
            }
            catch {
                /* stockage indisponible : le choix reste en mémoire pour la session */
            }
        },
    };
}
