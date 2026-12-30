import { defineComponent, ref } from 'vue';
import { GhostInputGroup as GhostUnstyledInputGroup, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostInputGroupComponent = defineComponent({
    name: 'GhostInputGroup',
    inheritAttrs: false,
    props: {
        id: { type: String, default: undefined },
        disabled: { type: Boolean, default: false },
        invalid: { type: Boolean, default: false },
        required: { type: Boolean, default: false },
        size: { type: String, default: 'md' },
        block: { type: Boolean, default: false },
    },
    setup(props, { slots, expose }) {
        const themedScope = useThemedScopeWrapper('contents');
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
            focus(options) {
                inner.value?.focus(options);
            },
        });
        return () => themedScope(GhostUnstyledInputGroup, {
            ref: inner,
            id: props.id,
            disabled: props.disabled,
            invalid: props.invalid,
            required: props.required,
            // CSS treats missing attributes as the defaults (md).
            'data-size': props.size === 'md' ? undefined : props.size,
            'data-block': props.block ? '' : undefined,
        }, slots);
    },
});
/** Themed wrapper: one frame around the input and the parts beside it. */
export const GhostInputGroup = GhostInputGroupComponent;
