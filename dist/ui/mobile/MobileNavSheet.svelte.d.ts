import { type MobileNavGroup, type MobileNavItem } from './types.js';
import type { Snippet } from 'svelte';
type $$ComponentProps = {
    open: boolean;
    groups: MobileNavGroup[];
    activeId?: string | null;
    pinnedIds?: string[];
    canEditTabs: boolean;
    top?: Snippet;
    onselect: (item: MobileNavItem) => void;
    ontogglepin?: (item: MobileNavItem) => void;
    onedittabs: () => void;
    onclose: () => void;
};
declare const MobileNavSheet: import("svelte").Component<$$ComponentProps, {}, "">;
type MobileNavSheet = ReturnType<typeof MobileNavSheet>;
export default MobileNavSheet;
