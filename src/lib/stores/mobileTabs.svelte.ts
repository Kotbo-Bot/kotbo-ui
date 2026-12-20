import {
  DEFAULT_TAB_SLOTS,
  resolveTabs,
  sanitizeTabIds,
  type MobileTabsStorage,
} from '../utils/mobileTabs.js';

/**
 * Raccourcis de la barre mobile. Le choix est lu et écrit via l'adaptateur
 * injecté : sans adaptateur, il reste en mémoire.
 */
export class MobileTabsStore {
  readonly slots: number;
  #defaultIds: string[];
  #storage?: MobileTabsStorage;
  #chosen = $state<string[] | null>(null);

  constructor(opts: { slots?: number; defaultIds?: string[]; storage?: MobileTabsStorage } = {}) {
    this.slots = opts.slots ?? DEFAULT_TAB_SLOTS;
    this.#defaultIds = opts.defaultIds ?? [];
    this.#storage = opts.storage;
    const stored = this.#storage?.load();
    this.#chosen = stored ? sanitizeTabIds(stored, this.slots) : null;
  }

  get isCustomized(): boolean {
    return this.#chosen !== null;
  }

  resolve<T extends { id: string }>(available: T[]): T[] {
    return resolveTabs(available, this.#chosen, this.#defaultIds, this.slots);
  }

  set(ids: string[]): void {
    const next = sanitizeTabIds(ids, this.slots);
    if (next.length === 0) return;
    this.#chosen = next;
    this.#storage?.save(next);
  }

  reset(): void {
    this.#chosen = null;
    this.#storage?.save(null);
  }
}
