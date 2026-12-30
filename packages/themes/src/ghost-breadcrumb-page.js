import { defineComponent, h } from 'vue';
import { GhostBreadcrumbPage as GhostUnstyledBreadcrumbPage, } from '@ghostvue/vue';
const GhostBreadcrumbPageComponent = defineComponent({
    name: 'GhostBreadcrumbPage',
    inheritAttrs: false,
    props: {
        as: {
            type: [String, Object],
            default: 'span',
        },
    },
    setup(props, { attrs, slots }) {
        return () => h(GhostUnstyledBreadcrumbPage, {
            ...attrs,
            as: props.as,
            'data-themed': '',
        }, slots);
    },
});
/** Themed {@link GhostBreadcrumbPage} wrapper. */
export const GhostBreadcrumbPage = GhostBreadcrumbPageComponent;
