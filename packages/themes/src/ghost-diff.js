import { defineComponent, shallowRef } from 'vue';
import { GhostDiff as GhostUnstyledDiff, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostDiffComponent = defineComponent({
    name: 'GhostDiff',
    inheritAttrs: false,
    // Either both texts or `hunks`: the public type below asks for one of them.
    props: {
        before: {
            type: String,
            default: undefined,
        },
        after: { type: String, default: undefined },
        hunks: {
            type: Array,
            default: undefined,
        },
        afterLineCount: {
            type: Number,
            default: undefined,
        },
        title: { type: String, default: undefined },
        contextLines: { type: Number, default: 3 },
        wrap: { type: Boolean, default: false },
        messages: {
            type: Object,
            default: () => ({}),
        },
    },
    slots: Object,
    setup(props, { expose, slots }) {
        const themedScope = useThemedScopeWrapper('code-block');
        const inner = shallowRef(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
            get added() {
                return inner.value?.added ?? 0;
            },
            get removed() {
                return inner.value?.removed ?? 0;
            },
        });
        return () => themedScope(GhostUnstyledDiff, {
            ref: inner,
            before: props.before,
            after: props.after,
            hunks: props.hunks,
            afterLineCount: props.afterLineCount,
            title: props.title,
            contextLines: props.contextLines,
            wrap: props.wrap,
            messages: props.messages,
        }, slots);
    },
});
/**
 * Themed diff: frame, header, row tints with a solid edge, muted line numbers
 * and skipped-line markers on top of the headless `GhostDiff`. It also styles
 * the words that `GhostDiffWords` marks. Same props,
 * slots and exposed members; behavior and accessibility stay on the headless
 * component.
 *
 * Wrapped in a block `div.ghost-themed-scope` like `GhostCodeBlock`; `class`
 * and other attributes land on the diff root.
 */
export const GhostDiff = GhostDiffComponent;
