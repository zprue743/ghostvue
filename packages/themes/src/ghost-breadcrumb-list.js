import { defineComponent, h, ref } from 'vue';
import { GhostBreadcrumbList as GhostUnstyledBreadcrumbList, } from '@ghostvue/vue';
const GhostBreadcrumbListComponent = defineComponent({
    name: 'GhostBreadcrumbList',
    inheritAttrs: false,
    props: {
        as: {
            type: [String, Object],
            default: 'ol',
        },
    },
    setup(props, { attrs, slots, expose }) {
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
        });
        return () => h(GhostUnstyledBreadcrumbList, {
            ...attrs,
            ref: inner,
            as: props.as,
            'data-themed': '',
        }, slots);
    },
});
/** Themed {@link GhostBreadcrumbList} wrapper. */
export const GhostBreadcrumbList = GhostBreadcrumbListComponent;
