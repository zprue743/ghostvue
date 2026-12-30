import { defineComponent, shallowRef, useAttrs, } from 'vue';
import { GhostCopyButton as GhostUnstyledCopyButton, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostCopyButtonComponent = defineComponent({
    name: 'GhostCopyButton',
    inheritAttrs: false,
    props: {
        text: {
            type: [String, Function],
            required: true,
        },
        disabled: { type: Boolean, default: false },
        copiedDuration: { type: Number, default: 2000 },
        messages: {
            type: Object,
            default: () => ({}),
        },
        variant: {
            type: String,
            default: 'outline',
        },
        tone: { type: String, default: 'accent' },
        size: { type: String, default: 'md' },
        block: { type: Boolean, default: false },
        iconOnly: { type: Boolean, default: false },
    },
    emits: {
        copySettled: (event) => typeof event === 'object',
    },
    slots: Object,
    setup(props, { emit, expose, slots }) {
        const attrs = useAttrs();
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
            copy() {
                return inner.value ? inner.value.copy() : Promise.resolve(false);
            },
        });
        return () => themedScope(GhostUnstyledCopyButton, {
            ref: inner,
            text: props.text,
            disabled: props.disabled,
            copiedDuration: props.copiedDuration,
            // Without text an icon-only button has no name of its own, so a
            // missing `aria-label` is reported instead of naming every row's
            // button "Copy".
            messages: props.iconOnly
                ? { ...props.messages, copy: '' }
                : props.messages,
            // The button recipe styles this class and the attributes below.
            class: ['ghost-button', attrs.class],
            'data-variant': props.variant === 'solid' ? undefined : props.variant,
            'data-tone': props.tone === 'accent' ? undefined : props.tone,
            'data-size': props.size === 'md' ? undefined : props.size,
            'data-block': props.block ? '' : undefined,
            'data-icon-only': props.iconOnly ? '' : undefined,
            onCopySettled: (event) => {
                emit('copySettled', event);
            },
        }, slots);
    },
});
/**
 * Themed copy button: the headless `GhostCopyButton` with the look and visual
 * props of the themed `GhostButton`, and a mark that shows the result.
 */
export const GhostCopyButton = GhostCopyButtonComponent;
