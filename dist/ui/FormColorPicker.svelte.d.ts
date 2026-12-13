type $$ComponentProps = {
    value?: string;
    presets?: string[];
    onchange?: (color: string) => void;
    /** Pastille seule (sans code ni chevron), à placer à côté d'un champ texte. */
    compact?: boolean;
    disabled?: boolean;
    id?: string;
    ariaLabel?: string;
};
declare const FormColorPicker: import("svelte").Component<$$ComponentProps, {}, "value">;
type FormColorPicker = ReturnType<typeof FormColorPicker>;
export default FormColorPicker;
