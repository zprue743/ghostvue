import { defineComponent, h, ref } from 'vue';
import { GhostNavigationMenuItem as GhostUnstyledNavigationMenuItem, } from '@ghostvue/vue';
const GhostNavigationMenuItemComponent = defineComponent({
    name: 'GhostNavigationMenuItem',
    inheritAttrs: false,
    setup(_props, { attrs, slots, expose }) {
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
        });
        return () => h(GhostUnstyledNavigationMenuItem, { ...attrs, ref: inner }, slots);
    },
});
/** Themed {@link GhostNavigationMenuItem} wrapper. */
export const GhostNavigationMenuItem = GhostNavigationMenuItemComponent;
