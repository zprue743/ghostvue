import { defineComponent, h, ref } from 'vue';
import { GhostListboxLabel as GhostUnstyledListboxLabel, } from '@ghostvue/vue';
const GhostListboxLabelComponent = defineComponent({
    name: 'GhostListboxLabel',
    inheritAttrs: false,
    props: {
        as: {
            type: [String, Object, Function],
            default: 'div',
        },
    },
    setup(props, { attrs, slots, expose }) {
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
        });
        return () => h(GhostUnstyledListboxLabel, { ...attrs, ref: inner, as: props.as, 'data-themed': '' }, slots);
    },
});
/** Themed {@link GhostListboxLabel} wrapper. */
export const GhostListboxLabel = GhostListboxLabelComponent;
