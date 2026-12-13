/** Un retour part vers la droite, franchement ; vers la gauche ou à la verticale, le geste est laissé au navigateur. */
export declare function backGesture(dx: number, dy: number): 'back' | 'other' | null;
export interface SwipeBackOptions {
    /** Faux : le geste est ignoré (écran large, ou rien dessous à retrouver). */
    enabled: boolean;
    onback: () => void;
    /** Écran dessous, décalé pendant le geste. */
    under?: () => HTMLElement | null;
}
export declare function swipeBack(node: HTMLElement, options: SwipeBackOptions): {
    update(next: SwipeBackOptions): void;
    destroy(): void;
};
