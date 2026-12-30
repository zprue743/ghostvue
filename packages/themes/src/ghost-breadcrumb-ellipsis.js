import { defineComponent, h } from 'vue';
import { GhostBreadcrumbEllipsis as GhostUnstyledBreadcrumbEllipsis } from '@ghostvue/vue';
const GhostBreadcrumbEllipsisComponent = defineComponent({
    name: 'GhostBreadcrumbEllipsis',
    inheritAttrs: false,
    props: {
        // Unset must reach the headless part, so the root's `messages` can apply.
        label: {
            type: String,
            default: undefined,
        },
    },
    setup(props, { attrs, slots }) {
        return () => h(GhostUnstyledBreadcrumbEllipsis, {
            ...attrs,
            label: props.label,
            'data-themed': '',
        }, slots);
    },
});
/** Themed {@link GhostBreadcrumbEllipsis} wrapper. */
export const GhostBreadcrumbEllipsis = GhostBreadcrumbEllipsisComponent;
