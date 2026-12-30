import { defineComponent, ref } from 'vue';
import { GhostField as GhostUnstyledField, } from '@ghostvue/vue';
const GhostFieldComponent = defineComponent({
    name: 'GhostField',
    inheritAttrs: false,
    props: {
        id: {
            type: String,
            default: undefined,
        },
        name: {
            type: String,
            default: undefined,
        },
        label: {
            type: String,
            default: undefined,
        },
        description: {
            type: String,
            default: undefined,
        },
        error: {
            type: String,
            default: undefined,
        },
        disabled: {
            type: Boolean,
            default: false,
        },
        invalid: {
            type: Boolean,
            default: undefined,
        },
        required: {
            type: Boolean,
            default: false,
        },
    },
    setup(props, { slots, expose }) {
        const themedScope = useThemedScopeWrapper('contents');
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
        });
        return () => themedScope(GhostUnstyledField, {
            ref: inner,
            id: props.id,
            name: props.name,
            label: props.label,
            description: props.description,
            error: props.error,
            disabled: props.disabled,
            invalid: props.invalid,
            required: props.required,
        }, slots);
    },
});
/** Themed {@link GhostField} wrapper. Behavior stays on the unstyled primitive. */
export const GhostField = GhostFieldComponent;
export { GhostFieldControl, GhostFieldDescription, GhostFieldError, GhostFieldLabel, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
