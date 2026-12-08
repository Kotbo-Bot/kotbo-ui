/**
 * Suit un pointeur jusqu'au relâchement. `move` ne part qu'au-delà du seuil ;
 * `end` reçoit null si le geste est annulé (défilement tactile, Échap).
 */
export declare function trackPointer(event: PointerEvent, handlers: {
    move?: (e: PointerEvent) => void;
    end: (e: PointerEvent | null, moved: boolean) => void;
}, threshold?: number): void;
