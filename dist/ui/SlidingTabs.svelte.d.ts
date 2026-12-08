declare function $$render<T extends string>(): {
    props: {
        /** `now` colore le choix (aujourd'hui), `dot` signale qu'il contient quelque chose. */
        options: ReadonlyArray<{
            value: T;
            label: string;
            icon?: string;
            sub?: string;
            title?: string;
            now?: boolean;
            dot?: boolean;
        }>;
        value: T;
        onchange: (value: T) => void;
        label: string;
        stretch?: boolean;
        /** Icône, libellé et sous-titre les uns sous les autres. */
        stacked?: boolean;
    };
    exports: {};
    bindings: "";
    slots: {};
    events: {};
};
declare class __sveltets_Render<T extends string> {
    props(): ReturnType<typeof $$render<T>>['props'];
    events(): ReturnType<typeof $$render<T>>['events'];
    slots(): ReturnType<typeof $$render<T>>['slots'];
    bindings(): "";
    exports(): {};
}
interface $$IsomorphicComponent {
    new <T extends string>(options: import('svelte').ComponentConstructorOptions<ReturnType<__sveltets_Render<T>['props']>>): import('svelte').SvelteComponent<ReturnType<__sveltets_Render<T>['props']>, ReturnType<__sveltets_Render<T>['events']>, ReturnType<__sveltets_Render<T>['slots']>> & {
        $$bindings?: ReturnType<__sveltets_Render<T>['bindings']>;
    } & ReturnType<__sveltets_Render<T>['exports']>;
    <T extends string>(internal: unknown, props: ReturnType<__sveltets_Render<T>['props']> & {}): ReturnType<__sveltets_Render<T>['exports']>;
    z_$$bindings?: ReturnType<__sveltets_Render<any>['bindings']>;
}
declare const SlidingTabs: $$IsomorphicComponent;
type SlidingTabs<T extends string> = InstanceType<typeof SlidingTabs<T>>;
export default SlidingTabs;
