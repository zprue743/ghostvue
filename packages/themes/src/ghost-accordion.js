import { defineComponent, h, ref, } from 'vue';
import { GhostAccordion as GhostUnstyledAccordion, } from '@ghostvue/vue';
const propOptions = {
    type: { type: String, default: 'single' },
    collapsible: { type: Boolean, default: false },
    modelValue: {
        type: [String, Array],
        default: undefined,
    },
    defaultValue: {
        type: [String, Array],
        default: undefined,
    },
    headingLevel: {
        type: Number,
        default: 3,
    },
    disabled: { type: Boolean, default: false },
};
const emits = {
    'update:modelValue': (value) => value === undefined || typeof value === 'string' || Array.isArray(value),
};
// A generic setup signature, as on the themed GhostTree, so the
// `update:modelValue` payload follows `type`.
const Accordion = Object.assign(defineComponent((
// Host attributes are type-only, so they stay fallthrough attributes.
props, { attrs, emit, slots, expose }) => {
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
    return () => h(GhostUnstyledAccordion, {
        ...attrs,
        ref: inner,
        type: props.type,
        collapsible: props.collapsible,
        modelValue: props.modelValue,
        defaultValue: props.defaultValue,
        headingLevel: props.headingLevel,
        disabled: props.disabled,
        // Visual opt-in for ghost-accordion.css; behavior hooks stay unstyled.
        'data-themed': '',
        'onUpdate:modelValue': (next) => {
            emit('update:modelValue', next);
        },
    }, slots);
}, { name: 'GhostAccordion', inheritAttrs: false }), { props: propOptions, emits });
/**
 * Themed {@link GhostAccordion} root wrapper.
 * Importing it loads the default stylesheet; behavior stays on the unstyled primitive.
 * The generic construct signature lets the template checker infer the model type.
 */
export const GhostAccordion = Accordion;
export { GhostAccordionItem } from './ghost-accordion-item';
export { GhostAccordionTrigger } from './ghost-accordion-trigger';
export { GhostAccordionContent } from './ghost-accordion-content';
