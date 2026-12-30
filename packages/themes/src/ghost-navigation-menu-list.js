import { defineComponent, h, ref } from 'vue';
import { GhostNavigationMenuList as GhostUnstyledNavigationMenuList, } from '@ghostvue/vue';
const GhostNavigationMenuListComponent = defineComponent({
    name: 'GhostNavigationMenuList',
    inheritAttrs: false,
    setup(_props, { attrs, slots, expose }) {
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
        });
        return () => h(GhostUnstyledNavigationMenuList, { ...attrs, ref: inner }, slots);
    },
});
/** Themed {@link GhostNavigationMenuList} wrapper. */
export const GhostNavigationMenuList = GhostNavigationMenuListComponent;
