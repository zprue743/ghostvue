import { defineComponent, h, ref } from 'vue';
import { GhostBreadcrumbLink as GhostUnstyledBreadcrumbLink, } from '@ghostvue/vue';
const GhostBreadcrumbLinkComponent = defineComponent({
    name: 'GhostBreadcrumbLink',
    inheritAttrs: false,
    props: {
        as: {
            type: [String, Object],
            // No default on purpose: a config provider may decide.
            default: undefined,
        },
    },
    setup(props, { attrs, slots, expose }) {
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
            focus(options) {
                inner.value?.focus(options);
            },
            blur() {
                inner.value?.blur();
            },
        });
        return () => h(GhostUnstyledBreadcrumbLink, {
            ...attrs,
            ref: inner,
            as: props.as,
            'data-themed': '',
        }, slots);
    },
});
/** Themed {@link GhostBreadcrumbLink} wrapper. */
export const GhostBreadcrumbLink = GhostBreadcrumbLinkComponent;
