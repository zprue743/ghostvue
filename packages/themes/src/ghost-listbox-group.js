import { defineComponent, h, ref } from 'vue';
import { GhostListboxGroup as GhostUnstyledListboxGroup, } from '@ghostvue/vue';
const GhostListboxGroupComponent = defineComponent({
    name: 'GhostListboxGroup',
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
        return () => h(GhostUnstyledListboxGroup, { ...attrs, ref: inner, as: props.as, 'data-themed': '' }, slots);
    },
});
/** Themed {@link GhostListboxGroup} wrapper. */
export const GhostListboxGroup = GhostListboxGroupComponent;
