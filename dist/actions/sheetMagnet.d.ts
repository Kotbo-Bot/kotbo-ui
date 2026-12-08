/** Crans d'une fiche aimantée sur téléphone. Hauteurs en pixels, vitesse en px/ms (positive vers le bas). */
export type Detent = 'full' | 'half' | 'closed';
/** Cran le plus proche de là où le geste aurait emmené la feuille. */
export declare function nextDetent(height: number, velocity: number, full: number, half: number): Detent;
/** Un geste vertical déplace la feuille, ou reste au défilement du contenu. */
export declare function sheetClaims(detent: Detent, dx: number, dy: number, fromHandle: boolean, scrolled: boolean): boolean;
/** Hauteur de la feuille : à son cran, ou sous le doigt. */
export declare function sheetStyle(detent: Detent, dragHeight: number | null): string;
type Magnet = {
    detent: () => Detent;
    drag: (height: number | null) => void;
    release: (next: Detent) => void;
};
/** La feuille suit le doigt (ou la souris) puis s'aimante au cran le plus proche. */
export declare function magnet(node: HTMLElement, sheet: Magnet): {
    destroy(): void;
};
export {};
