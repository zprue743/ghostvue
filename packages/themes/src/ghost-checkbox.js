import { defineComponent, ref } from 'vue';
import { GhostCheckbox as GhostUnstyledCheckbox, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostCheckboxComponent = defineComponent({
    name: 'GhostCheckbox',
    inheritAttrs: false,
    props: {
        // Same Boolean-coercion trap as the unstyled SFC: omitted must stay
        // undefined so the inner control can be uncontrolled.
        modelValue: {
            type: Boolean,
            default: undefined,
        },
        defaultValue: { type: Boolean, default: false },
        indeterminate: { type: Boolean, default: false },
        disabled: { type: Boolean, default: false },
        size: { type: String, default: 'md' },
        tone: { type: String, default: 'accent' },
    },
    emits: {
        'update:modelValue': (value) => typeof value === 'boolean',
    },
    setup(props, { emit, expose }) {
        const themedScope = useThemedScopeWrapper('contents');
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
        return () => themedScope(GhostUnstyledCheckbox, {
            ref: inner,
            ...(props.modelValue !== undefined
                ? { modelValue: props.modelValue }
                : {}),
            defaultValue: props.defaultValue,
            indeterminate: props.indeterminate,
            disabled: props.disabled,
            // CSS treats missing attributes as the defaults (md / accent).
            'data-size': props.size === 'md' ? undefined : props.size,
            'data-tone': props.tone === 'accent' ? undefined : props.tone,
            'onUpdate:modelValue': (value) => {
                emit('update:modelValue', value);
            },
        });
    },
});
/**
 * Themed wrapper: visual props as `data-*`, instance-scoped CSS. Behavior stays
 * on the unstyled primitive; native attrs fall through. `modelValue` is omitted
 * when unset so the unstyled control stays uncontrolled.
 */
export const GhostCheckbox = GhostCheckboxComponent;
