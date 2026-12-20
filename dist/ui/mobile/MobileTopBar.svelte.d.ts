import type { Snippet } from 'svelte';
import type { MobileShellBack } from './types.js';
type $$ComponentProps = {
    title: string;
    context?: string;
    back?: MobileShellBack | null;
    avatarUrl: string;
    accountOpen: boolean;
    lead?: Snippet;
    actions?: Snippet;
    onaccount: () => void;
};
declare const MobileTopBar: import("svelte").Component<$$ComponentProps, {}, "">;
type MobileTopBar = ReturnType<typeof MobileTopBar>;
export default MobileTopBar;
