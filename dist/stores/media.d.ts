export declare const windowSize: {
    subscribe: (this: void, run: import("svelte/store").Subscriber<{
        width: number;
        height: number;
    }>, invalidate?: () => void) => import("svelte/store").Unsubscriber;
    refresh: () => void | null;
    stop: () => void;
};
/** Phones: the mobile shell (tab bar, sheets, single column) is active. */
export declare const isPhone: import("svelte/store").Readable<boolean>;
/** Tablets: drawer navigation, but roomy enough for desktop-density content. */
export declare const isTablet: import("svelte/store").Readable<boolean>;
/** Anything without a persistent sidebar. */
export declare const isMobile: import("svelte/store").Readable<boolean>;
/** True on devices whose primary input cannot hover, i.e. touch. */
export declare const isTouch: import("svelte/store").Readable<boolean>;
export declare const prefersReducedMotion: import("svelte/store").Readable<boolean>;
