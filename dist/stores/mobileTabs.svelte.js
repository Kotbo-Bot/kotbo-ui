import { DEFAULT_TAB_SLOTS, resolveTabs, sanitizeTabIds, } from '../utils/mobileTabs.js';
/**
 * Raccourcis de la barre mobile. Le choix est lu et écrit via l'adaptateur
 * injecté : sans adaptateur, il reste en mémoire.
 */
export class MobileTabsStore {
    slots;
    #defaultIds;
    #storage;
    #chosen = $state(null);
    constructor(opts = {}) {
        this.slots = opts.slots ?? DEFAULT_TAB_SLOTS;
        this.#defaultIds = opts.defaultIds ?? [];
        this.#storage = opts.storage;
        const stored = this.#storage?.load();
        this.#chosen = stored ? sanitizeTabIds(stored, this.slots) : null;
    }
    get isCustomized() {
        return this.#chosen !== null;
    }
    resolve(available) {
        return resolveTabs(available, this.#chosen, this.#defaultIds, this.slots);
    }
    set(ids) {
        const next = sanitizeTabIds(ids, this.slots);
        if (next.length === 0)
            return;
        this.#chosen = next;
        this.#storage?.save(next);
    }
    reset() {
        this.#chosen = null;
        this.#storage?.save(null);
    }
}
