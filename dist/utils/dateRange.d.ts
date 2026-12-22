/** Utilitaires purs du DateRangePicker (aucune dépendance Svelte ni DOM). Jours en heure locale. */
export interface DateRange {
    from: Date | null;
    to: Date | null;
}
export interface RangePreset {
    label: string;
    range: () => {
        from: Date;
        to: Date;
    };
}
export type WeekStart = 0 | 1;
export declare const startOfDay: (d: Date) => Date;
export declare const addDays: (d: Date, n: number) => Date;
export declare const isSameDay: (a: Date | null | undefined, b: Date | null | undefined) => boolean;
/** Jours entiers entre deux dates (insensible aux changements d'heure). */
export declare function dayDiff(a: Date, b: Date): number;
/** Nombre de jours d'une plage, bornes comprises. */
export declare const rangeDayCount: (from: Date, to: Date) => number;
/** Remet deux jours dans l'ordre chronologique (inversion automatique). */
export declare function orderRange(a: Date, b: Date): {
    from: Date;
    to: Date;
};
export declare function clampDate(d: Date, min?: Date, max?: Date): Date;
export declare const isOutOfBounds: (d: Date, min?: Date, max?: Date) => boolean;
/** Cases d'un mois : `null` pour les vides de tête (selon le premier jour de la semaine), puis chaque jour. */
export declare function monthCells(year: number, month: number, weekStartsOn?: WeekStart): (Date | null)[];
/** Page de 12 années contenant `year`. */
export declare function yearsPage(year: number): number[];
export type CellState = 'start' | 'end' | 'single' | 'mid' | null;
/**
 * État d'un jour vis-à-vis de la plage affichée. Entre deux clics (`from` posé, `to` absent),
 * `hover` sert d'extrémité provisoire pour l'aperçu.
 */
export declare function cellState(day: Date, from: Date | null, to: Date | null, hover?: Date | null): CellState;
/** Raccourcis par défaut ; les libellés viennent de l'i18n. */
export declare function defaultPresets(labels: {
    today: string;
    yesterday: string;
    last7: string;
    last30: string;
    thisMonth: string;
    lastMonth: string;
}, now?: () => Date): RangePreset[];
