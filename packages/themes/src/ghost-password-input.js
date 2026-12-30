import { defineComponent, h, ref } from 'vue';
import { GhostPasswordInput as GhostUnstyledPasswordInput, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const EYE = 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z';
/** An eye, struck through while the password is hidden. */
function renderEye({ revealed }) {
    return h('svg', {
        'aria-hidden': 'true',
        focusable: 'false',
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': 2,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
    }, [
        h('path', { d: EYE }),
        h('circle', { cx: 12, cy: 12, r: 2.75 }),
        revealed ? null : h('path', { d: 'M4 20 20 4' }),
    ]);
}
const GhostPasswordInputComponent = defineComponent({
    name: 'GhostPasswordInput',
    inheritAttrs: false,
    props: {
        modelValue: {
            type: String,
            default: undefined,
        },
        defaultValue: { type: String, default: '' },
        revealed: {
            type: Boolean,
            default: undefined,
        },
        defaultRevealed: { type: Boolean, default: false },
        disabled: { type: Boolean, default: false },
        readonly: { type: Boolean, default: false },
        invalid: { type: Boolean, default: false },
        required: { type: Boolean, default: false },
        messages: {
            type: Object,
            default: undefined,
        },
        size: { type: String, default: 'md' },
        block: { type: Boolean, default: false },
    },
    emits: {
        'update:modelValue': (value) => typeof value === 'string',
        'update:revealed': (revealed) => typeof revealed === 'boolean',
    },
    slots: Object,
    setup(props, { emit, expose, slots }) {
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
        return () => themedScope(GhostUnstyledPasswordInput, {
            ref: inner,
            // Omit the two models when unset so uncontrolled mode stays intact.
            ...(props.modelValue !== undefined
                ? { modelValue: props.modelValue }
                : {}),
            ...(props.revealed !== undefined ? { revealed: props.revealed } : {}),
            defaultValue: props.defaultValue,
            defaultRevealed: props.defaultRevealed,
            disabled: props.disabled,
            readonly: props.readonly,
            invalid: props.invalid,
            required: props.required,
            messages: props.messages,
            'onUpdate:modelValue': (value) => {
                emit('update:modelValue', value);
            },
            'onUpdate:revealed': (revealed) => {
                emit('update:revealed', revealed);
            },
            // CSS treats missing attributes as the defaults (md).
            'data-size': props.size === 'md' ? undefined : props.size,
            'data-block': props.block ? '' : undefined,
        }, { toggle: slots.toggle ?? renderEye });
    },
});
/** Themed wrapper: one frame around the input and an eye button. */
export const GhostPasswordInput = GhostPasswordInputComponent;
