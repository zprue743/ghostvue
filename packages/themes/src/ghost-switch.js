import { defineComponent, ref } from 'vue';
import { GhostSwitch as GhostUnstyledSwitch, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostSwitchComponent = defineComponent({
    name: 'GhostSwitch',
    inheritAttrs: false,
    props: {
        modelValue: {
            type: Boolean,
            default: undefined,
        },
        defaultValue: { type: Boolean, default: false },
        disabled: { type: Boolean, default: false },
        readonly: { type: Boolean, default: false },
        name: { type: String, default: undefined },
        value: { type: String, default: 'on' },
        form: { type: String, default: undefined },
        size: { type: String, default: 'md' },
        tone: { type: String, default: 'accent' },
    },
    emits: {
        'update:modelValue': (checked) => typeof checked === 'boolean',
    },
    setup(props, { emit, slots, expose }) {
        const themedScope = useThemedScopeWrapper('contents');
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
            get checked() {
                return inner.value?.checked ?? false;
            },
            toggle() {
                inner.value?.toggle();
            },
            focus(options) {
                inner.value?.focus(options);
            },
            blur() {
                inner.value?.blur();
            },
        });
        return () => themedScope(GhostUnstyledSwitch, {
            ref: inner,
            ...(props.modelValue === undefined
                ? {}
                : { modelValue: props.modelValue }),
            defaultValue: props.defaultValue,
            disabled: props.disabled,
            readonly: props.readonly,
            ...(props.name ? { name: props.name } : {}),
            value: props.value,
            ...(props.form ? { form: props.form } : {}),
            // CSS treats missing attributes as the defaults (md / accent).
            'data-size': props.size === 'md' ? undefined : props.size,
            'data-tone': props.tone === 'accent' ? undefined : props.tone,
            'onUpdate:modelValue': (next) => {
                emit('update:modelValue', next);
            },
        }, slots);
    },
});
/**
 * Themed wrapper: visual props as `data-*`, instance-scoped CSS. Behavior stays
 * on the unstyled primitive; native attrs fall through.
 */
export const GhostSwitch = GhostSwitchComponent;
