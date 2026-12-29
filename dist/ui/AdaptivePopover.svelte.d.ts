import type { Snippet } from 'svelte';
type Props = {
    /** Texte du bouton ; sert aussi de titre à la feuille sur téléphone si `title` manque. */
    label: string;
    /** Titre de la feuille sur téléphone. */
    title?: string;
    triggerClass?: string;
    align?: 'start' | 'end';
    /** Cran d'ouverture de la feuille sur téléphone. */
    sheetStart?: 'full' | 'half';
    /** Feuille plein écran sans en-tête (recherche). */
    immersive?: boolean;
    /** Ouvert ou non ; liable pour piloter le popover de l'extérieur. */
    open?: boolean;
    /** Bouton inactif ; un panneau ouvert se ferme. */
    disabled?: boolean;
    /** Infobulle du bouton (`title` est déjà le titre de la feuille). */
    hint?: string;
    /** Remplace le contenu du bouton (le chevron reste). */
    trigger?: Snippet<[{
        open: boolean;
    }]>;
    children: Snippet<[() => void]>;
};
declare const AdaptivePopover: import("svelte").Component<Props, {}, "open">;
type AdaptivePopover = ReturnType<typeof AdaptivePopover>;
export default AdaptivePopover;
