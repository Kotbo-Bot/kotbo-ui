import { type MobileTabsStorage } from '../utils/mobileTabs.js';
/**
 * Raccourcis de la barre mobile. Le choix est lu et écrit via l'adaptateur
 * injecté : sans adaptateur, il reste en mémoire.
 */
export declare class MobileTabsStore {
    #private;
    readonly slots: number;
    constructor(opts?: {
        slots?: number;
        defaultIds?: string[];
        storage?: MobileTabsStorage;
    });
    get isCustomized(): boolean;
    resolve<T extends {
        id: string;
    }>(available: T[]): T[];
    set(ids: string[]): void;
    reset(): void;
}
