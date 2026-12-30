import { defineComponent, h, ref } from 'vue';
import { GhostDrawerTitle as GhostUnstyledDrawerTitle, } from '@ghostvue/vue';
const GhostDrawerTitleComponent = defineComponent({
    name: 'GhostDrawerTitle',
    inheritAttrs: false,
    props: {
        as: {
            type: [String, Object, Function],
            default: 'h2',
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
        return () => h(GhostUnstyledDrawerTitle, {
            ...attrs,
            ref: inner,
            as: props.as,
        }, slots);
    },
});
/** Themed {@link GhostDrawerTitle} wrapper. */
export const GhostDrawerTitle = GhostDrawerTitleComponent;
