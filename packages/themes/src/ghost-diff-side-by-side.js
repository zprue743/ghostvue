import { defineComponent, shallowRef } from 'vue';
import { GhostDiffSideBySide as GhostUnstyledDiffSideBySide, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostDiffSideBySideComponent = defineComponent({
    name: 'GhostDiffSideBySide',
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
        minWidth: { type: Number, default: 720 },
        messages: {
            type: Object,
            default: () => ({}),
        },
    },
    slots: Object,
    setup(props, { expose, slots }) {
        // No box of its own, unlike around GhostDiff: the root measures itself, and
        // fills a flex or grid parent only as a direct item of it.
        const themedScope = useThemedScopeWrapper('contents');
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
        return () => themedScope(GhostUnstyledDiffSideBySide, {
            ref: inner,
            before: props.before,
            after: props.after,
            hunks: props.hunks,
            afterLineCount: props.afterLineCount,
            title: props.title,
            contextLines: props.contextLines,
            minWidth: props.minWidth,
            messages: props.messages,
        }, slots);
    },
});
/**
 * Themed side-by-side diff: the recipe of the themed `GhostDiff`, with the tint
 * and the edge on each side of a row and a line between the sides. Same props,
 * slots and exposed members as the headless component; behavior and
 * accessibility stay there.
 *
 * The scope wrapper is a `display: contents` span, so the diff root is the
 * element that a flex or grid parent lays out. `class` and other attributes
 * land on it.
 */
export const GhostDiffSideBySide = GhostDiffSideBySideComponent;
