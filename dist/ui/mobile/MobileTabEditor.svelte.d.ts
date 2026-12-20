import type { MobileTabsStore } from '../../stores/mobileTabs.svelte.js';
import { type MobileNavGroup } from './types.js';
type $$ComponentProps = {
    open: boolean;
    groups: MobileNavGroup[];
    store: MobileTabsStore;
    onclose: () => void;
};
declare const MobileTabEditor: import("svelte").Component<$$ComponentProps, {}, "">;
type MobileTabEditor = ReturnType<typeof MobileTabEditor>;
export default MobileTabEditor;
