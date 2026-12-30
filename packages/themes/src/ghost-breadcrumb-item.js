import { defineComponent, h } from 'vue';
import { GhostBreadcrumbItem as GhostUnstyledBreadcrumbItem, } from '@ghostvue/vue';
const GhostBreadcrumbItemComponent = defineComponent({
    name: 'GhostBreadcrumbItem',
    inheritAttrs: false,
    props: {
        as: {
            type: [String, Object],
            default: 'li',
        },
    },
    setup(props, { attrs, slots }) {
        return () => h(GhostUnstyledBreadcrumbItem, {
            ...attrs,
            as: props.as,
            'data-themed': '',
        }, slots);
    },
});
/** Themed {@link GhostBreadcrumbItem} wrapper. */
export const GhostBreadcrumbItem = GhostBreadcrumbItemComponent;
