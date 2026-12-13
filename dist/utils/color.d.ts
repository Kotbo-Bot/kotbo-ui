export type Hsv = {
    h: number;
    s: number;
    v: number;
};
/** Normalise `#abc`, `abc`, `#aabbcc` en `#aabbcc` (minuscules) ; `null` si invalide. */
export declare function normalizeHex(input: string | null | undefined): string | null;
/** h en degrés [0,360), s et v dans [0,1]. */
export declare function hexToHsv(hex: string): Hsv;
export declare function hsvToHex({ h, s, v }: Hsv): string;
