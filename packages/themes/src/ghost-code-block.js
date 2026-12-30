import { defineComponent, shallowRef } from 'vue';
import { GhostCodeBlock as GhostUnstyledCodeBlock, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostCodeBlockComponent = defineComponent({
    name: 'GhostCodeBlock',
    inheritAttrs: false,
    props: {
        code: { type: String, required: true },
        copyText: {
            type: String,
            default: undefined,
        },
        title: { type: String, default: undefined },
        language: {
            type: String,
            default: undefined,
        },
        copyable: { type: Boolean, default: true },
        foldLines: {
            type: Number,
            default: undefined,
        },
        wrap: { type: Boolean, default: false },
        expanded: {
            type: Boolean,
            default: undefined,
        },
        defaultExpanded: { type: Boolean, default: false },
        copiedDuration: { type: Number, default: 2000 },
        messages: {
            type: Object,
            default: () => ({}),
        },
    },
    emits: {
        'update:expanded': (expanded) => typeof expanded === 'boolean',
        copySettled: (event) => typeof event === 'object',
    },
    slots: Object,
    setup(props, { emit, expose, slots }) {
        const themedScope = useThemedScopeWrapper('code-block');
        const inner = shallowRef(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
            copy() {
                return inner.value ? inner.value.copy() : Promise.resolve(false);
            },
        });
        return () => themedScope(GhostUnstyledCodeBlock, {
            ref: inner,
            code: props.code,
            copyText: props.copyText,
            title: props.title,
            language: props.language,
            copyable: props.copyable,
            foldLines: props.foldLines,
            wrap: props.wrap,
            // Forward only when bound, so the headless component stays
            // uncontrolled and reads defaultExpanded.
            ...(props.expanded === undefined ? {} : { expanded: props.expanded }),
            defaultExpanded: props.defaultExpanded,
            copiedDuration: props.copiedDuration,
            messages: props.messages,
            'onUpdate:expanded': (expanded) => {
                emit('update:expanded', expanded);
            },
            onCopySettled: (event) => {
                emit('copySettled', event);
            },
        }, slots);
    },
});
/**
 * Themed code block: surface, border, header, quiet Copy and fold buttons,
 * the copied check, the failure text and the collapsed fade, on top of the
 * headless `GhostCodeBlock`. Same props, events, slots and exposed members;
 * behavior and accessibility stay on the headless component.
 *
 * Wrapped in a block `div.ghost-themed-scope` (like `GhostTable`); `class`
 * and other attributes land on the code block root, which also gets the
 * parent's `<style scoped>` id so scoped rules on `class` match.
 */
export const GhostCodeBlock = GhostCodeBlockComponent;
