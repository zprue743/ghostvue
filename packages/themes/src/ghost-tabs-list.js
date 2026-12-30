import { defineComponent, h, ref } from 'vue';
import { GhostTabsList as GhostUnstyledTabsList, } from '@ghostvue/vue';
const GhostTabsListComponent = defineComponent({
    name: 'GhostTabsList',
    inheritAttrs: false,
    props: {
        as: {
            type: [String, Object, Function],
            default: 'div',
        },
        size: {
            type: String,
            default: 'md',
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
        return () => h(GhostUnstyledTabsList, {
            ...attrs,
            ref: inner,
            as: props.as,
            'data-themed': '',
            // GhostTabs is renderless, so the list carries the size hook for
            // its triggers. A missing attribute means `md`.
            'data-size': props.size === 'md' ? undefined : props.size,
        }, slots);
    },
});
/** Themed {@link GhostTabsList} wrapper. */
export const GhostTabsList = GhostTabsListComponent;
