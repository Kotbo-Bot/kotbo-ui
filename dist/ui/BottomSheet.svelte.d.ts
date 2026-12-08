import type { Snippet } from 'svelte';
type Props = {
    open: boolean;
    title: string;
    /** Rendered under the title in smaller, quieter type. */
    subtitle?: string;
    /** Cran à l'ouverture : « half » pour les listes courtes. */
    start?: 'full' | 'half';
    /** Plein écran sans en-tête, calé au-dessus du clavier : le temps d'une recherche. */
    immersive?: boolean;
    onclose: () => void;
    header?: Snippet;
    children: Snippet;
    footer?: Snippet;
};
declare const BottomSheet: import("svelte").Component<Props, {}, "">;
type BottomSheet = ReturnType<typeof BottomSheet>;
export default BottomSheet;
