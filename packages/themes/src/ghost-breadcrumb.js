import { defineComponent, h } from 'vue';
import { GhostBreadcrumb as GhostUnstyledBreadcrumb, } from '@ghostvue/vue';
const GhostBreadcrumbComponent = defineComponent({
    name: 'GhostBreadcrumb',
    inheritAttrs: false,
    props: {
        as: {
            type: [String, Object],
            default: 'nav',
        },
        // Unset must reach the headless root, so a config provider can apply.
        ariaLabel: {
            type: String,
            default: undefined,
        },
        messages: {
            type: Object,
            default: undefined,
        },
    },
    setup(props, { attrs, slots }) {
        return () => h(GhostUnstyledBreadcrumb, {
            ...attrs,
            as: props.as,
            ariaLabel: props.ariaLabel,
            messages: props.messages,
        }, slots);
    },
});
/** Themed {@link GhostBreadcrumb} root wrapper. */
export const GhostBreadcrumb = GhostBreadcrumbComponent;
export { GhostBreadcrumbList } from './ghost-breadcrumb-list';
export { GhostBreadcrumbItem } from './ghost-breadcrumb-item';
export { GhostBreadcrumbLink } from './ghost-breadcrumb-link';
export { GhostBreadcrumbPage } from './ghost-breadcrumb-page';
export { GhostBreadcrumbSeparator } from './ghost-breadcrumb-separator';
export { GhostBreadcrumbEllipsis } from './ghost-breadcrumb-ellipsis';
