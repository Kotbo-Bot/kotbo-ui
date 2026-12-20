import type { MobileNavItem } from './types.js';
type $$ComponentProps = {
    tabs: MobileNavItem[];
    activeId?: string | null;
    moreOpen: boolean;
    navLabel: string;
    editable: boolean;
    onselect: (item: MobileNavItem) => void;
    onmore: () => void;
    onedit: () => void;
};
declare const MobileTabBar: import("svelte").Component<$$ComponentProps, {}, "">;
type MobileTabBar = ReturnType<typeof MobileTabBar>;
export default MobileTabBar;
