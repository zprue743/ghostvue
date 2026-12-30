import { defineComponent, h, shallowRef, } from 'vue';
import { GhostTour as GhostUnstyledTour, } from '@ghostvue/vue';
const propOptions = {
    steps: {
        type: Array,
        required: true,
    },
    open: { type: Boolean, default: undefined },
    defaultOpen: { type: Boolean, default: false },
    modelValue: {
        type: String,
        default: undefined,
    },
    defaultValue: {
        type: String,
        default: undefined,
    },
    returnFocus: {
        type: Function,
        default: undefined,
    },
    portalTo: {
        // Unset must reach the headless part, so a config provider can apply.
        type: [String, Object, null],
        default: undefined,
    },
    messages: {
        type: Object,
        default: () => ({}),
    },
};
const emits = {
    'update:open': (open) => typeof open === 'boolean',
    'update:modelValue': (value) => typeof value === 'string',
    finish: () => true,
    dismiss: (payload) => typeof payload.value === 'string',
};
// Vue infers the step type from setup. The runtime options are attached because
// a function component signature carries none.
const Tour = Object.assign(defineComponent((props, { attrs, slots, expose, emit }) => {
    const inner = shallowRef(null);
    expose({
        get element() {
            return inner.value?.element ?? null;
        },
    });
    return () => h(GhostUnstyledTour, {
        ...attrs,
        ref: inner,
        steps: props.steps,
        open: props.open,
        defaultOpen: props.defaultOpen,
        modelValue: props.modelValue,
        defaultValue: props.defaultValue,
        returnFocus: props.returnFocus,
        portalTo: props.portalTo,
        messages: props.messages,
        // The dialog is its own recipe scope, so the buttons in it are
        // themed wherever the portal places them.
        class: ['ghost-themed-scope', attrs.class],
        'data-themed': '',
        'onUpdate:open': (open) => {
            emit('update:open', open);
        },
        'onUpdate:modelValue': (value) => {
            emit('update:modelValue', value);
        },
        onFinish: () => {
            emit('finish');
        },
        onDismiss: (payload) => {
            emit('dismiss', payload);
        },
    }, slots);
}, { name: 'GhostTour', inheritAttrs: false }), { props: propOptions, emits });
/**
 * Themed tour: the headless `GhostTour` on the dialog's surface, with a dimmed
 * page and a ring around the target.
 */
export const GhostTour = Tour;
