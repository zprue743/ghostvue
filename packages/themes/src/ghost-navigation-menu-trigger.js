import { defineComponent, h, ref } from 'vue';
import { GhostNavigationMenuTrigger as GhostUnstyledNavigationMenuTrigger, } from '@ghostvue/vue';
const GhostNavigationMenuTriggerComponent = defineComponent({
    name: 'GhostNavigationMenuTrigger',
    inheritAttrs: false,
    setup(_props, { attrs, slots, expose }) {
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
        });
        return () => h(GhostUnstyledNavigationMenuTrigger, { ...attrs, ref: inner }, slots);
    },
});
/** Themed {@link GhostNavigationMenuTrigger} wrapper. */
export const GhostNavigationMenuTrigger = GhostNavigationMenuTriggerComponent;
