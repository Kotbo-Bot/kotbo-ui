export interface FloatingPanelOptions {
    /** Élément dont le panneau suit la position. */
    anchor: HTMLElement | null;
    /** Côté privilégié ; l'autre est pris quand la place manque. */
    placement?: 'top' | 'bottom';
    /** Bord de l'ancre sur lequel le panneau s'aligne horizontalement. */
    align?: 'start' | 'end';
    gap?: number;
    margin?: number;
}
/**
 * Sort un panneau flottant dans <body> et le place à la main sous (ou sur) son
 * ancre. Laissé dans le flux, il se faisait rogner par le moindre parent en
 * `overflow-hidden` et sortait de l'écran dès que l'ancre était près d'un bord ;
 * un simple `position: fixed` ne suffit pas non plus, une ancêtre animée en
 * `transform` redevenant son bloc conteneur.
 */
export declare function floatingPanel(node: HTMLElement, options: FloatingPanelOptions): {
    update(next: FloatingPanelOptions): void;
    destroy(): void;
};
