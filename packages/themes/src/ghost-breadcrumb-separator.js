import { defineComponent, h } from 'vue';
import { GhostBreadcrumbSeparator as GhostUnstyledBreadcrumbSeparator, } from '@ghostvue/vue';
const GhostBreadcrumbSeparatorComponent = defineComponent({
    name: 'GhostBreadcrumbSeparator',
    inheritAttrs: false,
    props: {
        as: {
            type: [String, Object],
            default: 'span',
        },
    },
    setup(props, { attrs, slots }) {
        return () => h(GhostUnstyledBreadcrumbSeparator, {
            ...attrs,
            as: props.as,
            'data-themed': '',
        }, slots);
    },
});
/** Themed {@link GhostBreadcrumbSeparator} wrapper. */
export const GhostBreadcrumbSeparator = GhostBreadcrumbSeparatorComponent;
