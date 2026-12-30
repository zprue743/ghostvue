import { defineComponent, h } from 'vue';
import { GhostSubmenuContent as UnstyledSubmenuContent, } from '@ghostvue/vue';
const GhostSubmenuContentComponent = defineComponent({
    name: 'GhostSubmenuContent',
    inheritAttrs: false,
    props: {
        portal: Boolean,
        portalTo: {
            // Unset must reach the headless part, so a config provider can apply.
            type: [String, Object, null],
            default: undefined,
        },
    },
    setup(props, { attrs, slots }) {
        return () => h(UnstyledSubmenuContent, { ...attrs, ...props, 'data-themed': '' }, slots);
    },
});
/** Themed child menu surface, including when portaled. */
export const GhostSubmenuContent = GhostSubmenuContentComponent;
