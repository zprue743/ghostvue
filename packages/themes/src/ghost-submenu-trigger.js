import { defineComponent, h } from 'vue';
import { GhostSubmenuTrigger as UnstyledSubmenuTrigger } from '@ghostvue/vue';
const GhostSubmenuTriggerComponent = defineComponent({
    name: 'GhostSubmenuTrigger',
    inheritAttrs: false,
    props: { disabled: Boolean },
    setup(props, { attrs, slots }) {
        return () => h(UnstyledSubmenuTrigger, { ...attrs, ...props, 'data-themed': '' }, slots);
    },
});
/** Themed menu item that opens a submenu. */
export const GhostSubmenuTrigger = GhostSubmenuTriggerComponent;
