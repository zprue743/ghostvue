import { defineComponent, ref } from 'vue';
import { GhostNavigationMenu as GhostUnstyledNavigationMenu, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostNavigationMenuComponent = defineComponent({
    name: 'GhostNavigationMenu',
    inheritAttrs: false,
    setup(_props, { slots, expose }) {
        // No box of its own, so the menu is laid out by the app's header.
        const themedScope = useThemedScopeWrapper('contents');
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
        });
        return () => themedScope(GhostUnstyledNavigationMenu, { ref: inner }, slots);
    },
});
/** Themed {@link GhostNavigationMenu}: site links, some of which open a panel. */
export const GhostNavigationMenu = GhostNavigationMenuComponent;
