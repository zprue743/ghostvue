import { defineComponent, ref } from 'vue';
import { GhostFieldset as GhostUnstyledFieldset, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostFieldsetComponent = defineComponent({
    name: 'GhostFieldset',
    inheritAttrs: false,
    props: {
        id: { type: String, default: undefined },
        name: { type: String, default: undefined },
        disabled: { type: Boolean, default: false },
        invalid: {
            type: Boolean,
            default: undefined,
        },
    },
    slots: Object,
    setup(props, { slots, expose }) {
        const themedScope = useThemedScopeWrapper('contents');
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
        });
        return () => themedScope(GhostUnstyledFieldset, {
            ref: inner,
            id: props.id,
            name: props.name,
            disabled: props.disabled,
            invalid: props.invalid,
        }, slots);
    },
});
/** Themed wrapper: a stacked group without the browser's frame. */
export const GhostFieldset = GhostFieldsetComponent;
