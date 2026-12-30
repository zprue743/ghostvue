import { defineComponent, shallowRef, } from 'vue';
import { GhostStepper as GhostUnstyledStepper, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const propOptions = {
    steps: {
        type: Array,
        required: true,
    },
    modelValue: {
        type: String,
        default: undefined,
    },
    defaultValue: {
        type: String,
        default: undefined,
    },
    navigation: {
        type: String,
        default: 'linear',
    },
    orientation: {
        type: String,
        default: 'horizontal',
    },
    disabled: Boolean,
    // Unset must reach the headless root, so a config provider can apply.
    messages: {
        type: Object,
        default: undefined,
    },
    ariaLabel: {
        type: String,
        default: undefined,
    },
    getPositionLabel: {
        type: Function,
        default: undefined,
    },
    completeLabel: {
        type: String,
        default: undefined,
    },
    invalidLabel: {
        type: String,
        default: undefined,
    },
    size: { type: String, default: 'md' },
};
const emits = {
    'update:modelValue': (value) => typeof value === 'string',
};
// Vue infers the step type from setup. Attach runtime prop/emit options
// separately so constructors do not collapse TStep to GhostStepperStep.
const Stepper = Object.assign(defineComponent((
// Host attributes are type-only: the runtime props option lists the
// declared props, so these stay fallthrough attributes.
props, { emit, expose, slots }) => {
    const themedScope = useThemedScopeWrapper('contents');
    const inner = shallowRef(null);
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
    return () => themedScope(GhostUnstyledStepper, {
        ref: inner,
        steps: props.steps,
        ...(props.modelValue === undefined
            ? {}
            : { modelValue: props.modelValue }),
        ...(props.defaultValue === undefined
            ? {}
            : { defaultValue: props.defaultValue }),
        navigation: props.navigation,
        orientation: props.orientation,
        disabled: props.disabled,
        messages: props.messages,
        ariaLabel: props.ariaLabel,
        getPositionLabel: props.getPositionLabel,
        completeLabel: props.completeLabel,
        invalidLabel: props.invalidLabel,
        'data-size': props.size === 'md' ? undefined : props.size,
        'onUpdate:modelValue': (value) => {
            emit('update:modelValue', value);
        },
    }, slots);
}, { name: 'GhostStepper', inheritAttrs: false }), { props: propOptions, emits });
/**
 * Themed stepper: indicator circles, connector lines, focus ring and
 * `size` on top of the headless `GhostStepper`. Behavior, slots and the
 * accessibility contract stay on the headless component.
 */
export const GhostStepper = Stepper;
