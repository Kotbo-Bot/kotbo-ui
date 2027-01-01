/**
 * Bulles d'aide aux couleurs du thème, à la place des `title` natifs.
 * Posée sur un conteneur : couvre ses `[title]` et ses boutons à icône seule.
 * `delay` : attente avant l'apparition, en millisecondes.
 */
export declare function tooltips(root: HTMLElement, { delay }?: {
    delay?: number;
}): {
    destroy(): void;
};
