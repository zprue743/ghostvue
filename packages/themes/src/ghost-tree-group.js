import { defineComponent, h, ref } from 'vue';
import { GhostTreeGroup as GhostUnstyledTreeGroup, } from '@ghostvue/vue';
const GhostTreeGroupComponent = defineComponent({
    name: 'GhostTreeGroup',
    inheritAttrs: false,
    props: {
        as: {
            type: [String, Object, Function],
            default: 'ul',
        },
        disableAnimation: { type: Boolean, default: false },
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
        return () => h(GhostUnstyledTreeGroup, {
            ...attrs,
            ref: inner,
            as: props.as,
            disableAnimation: props.disableAnimation,
            'data-themed': '',
        }, slots);
    },
});
/**
 * Themed {@link GhostTreeGroup} wrapper. `data-themed` opts the group into the
 * deferred-`hidden` close transition; the component name stays
 * `GhostTreeGroup` so the item's server-render slot scan recognizes it.
 */
export const GhostTreeGroup = GhostTreeGroupComponent;
