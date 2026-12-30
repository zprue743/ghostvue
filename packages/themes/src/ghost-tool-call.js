import { defineComponent, shallowRef } from 'vue';
import { GhostToolCall as GhostUnstyledToolCall, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
/** A prop that takes any value, so Vue has no type to check. */
const payload = { type: null, default: undefined };
const GhostToolCallComponent = defineComponent({
    name: 'GhostToolCall',
    inheritAttrs: false,
    props: {
        callId: { type: String, required: true },
        name: { type: String, required: true },
        status: {
            type: String,
            default: 'pending',
        },
        input: payload,
        output: payload,
        open: {
            type: Boolean,
            default: undefined,
        },
        defaultOpen: {
            type: Boolean,
            default: undefined,
        },
        messages: {
            type: Object,
            default: () => ({}),
        },
    },
    emits: {
        decide: (event) => typeof event === 'object',
        'update:open': (open) => typeof open === 'boolean',
    },
    slots: Object,
    setup(props, { emit, expose, slots }) {
        const themedScope = useThemedScopeWrapper('code-block');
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
        return () => themedScope(GhostUnstyledToolCall, {
            ...props,
            ref: inner,
            'data-themed': '',
            onDecide: (event) => {
                emit('decide', event);
            },
            'onUpdate:open': (open) => {
                emit('update:open', open);
            },
        }, slots);
    },
});
/**
 * Themed tool call: one bordered surface with the status as a soft badge, a
 * solid Approve and an outline Reject. Same API as the headless component.
 *
 * Wrapped in a block `div.ghost-themed-scope` like `GhostCodeBlock`, so its
 * code blocks and buttons get their recipes; `class` and other attributes land
 * on the tool call's root.
 */
export const GhostToolCall = GhostToolCallComponent;
