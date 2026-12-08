/**
 * Balayage horizontal au doigt, façon pages iOS : le contenu suit le doigt, la
 * voisine arrive collée à côté, et les deux glissent ensemble au lâcher. Le
 * défilement vertical reste au navigateur ; la souris n'est pas concernée.
 */
/** Direction d'un geste naissant : null tant qu'il est trop court pour trancher. */
export declare function swipeAxis(dx: number, dy: number): 'x' | 'y' | null;
/** Rang atteint au lâcher : un quart de largeur, ou un coup sec ; sinon on reste. */
export declare function swipeTarget(dx: number, ms: number, width: number, index: number, count: number): number | null;
export interface SwipeOptions {
    index: number;
    count: number;
    onselect: (index: number) => void;
    /** Nom affiché sur la voisine pendant le geste. */
    label?: (index: number) => string;
    /** Fourni : la voisine est rendue par l'appelant (`null` quand le geste retombe), sans fantôme. */
    peek?: (side: 1 | -1 | null) => void;
}
export declare function swipeable(node: HTMLElement, options: SwipeOptions): {
    update(next: SwipeOptions): void;
    destroy(): void;
};
