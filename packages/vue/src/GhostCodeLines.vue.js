import { computed, inject, watch } from 'vue';
import { logGhostCode } from './dev-codes';
import { ghostCodeBlockContextKey, } from './ghost-code-block';
import { visuallyHiddenStyle } from './use-ghost-visually-hidden';
const { defineProps, defineSlots, withDefaults, defineOptions, } = {};
/*
 * Line numbers and highlighted lines for the default slot of GhostCodeBlock
 * (docs/components/code-block-spec.md#code-lines). The text comes from the
 * block, so the lines on screen are the lines Copy writes. The template has
 * no white space between tags, because every space inside `<pre>` shows. The
 * line break is inside its line: a theme that makes each line a box drops text
 * between them, and with it the blank lines of a manual selection.
 */
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), {
    startLine: 1,
    numbers: true,
    highlightedLines: () => [],
});
const __VLS_slots = defineSlots();
void __VLS_slots;
const block = inject(ghostCodeBlockContextKey, null);
const validStart = computed(() => Number.isInteger(props.startLine) && props.startLine >= 0);
if (process.env.NODE_ENV !== 'production') {
    if (!block)
        logGhostCode('GHOST265');
    watch(() => props.startLine, (value) => {
        if (!validStart.value)
            logGhostCode('GHOST266', { value: String(value) });
    }, { immediate: true });
}
const lines = computed(() => {
    // The same rule as countCodeLines: one line break at the end starts no line.
    const code = block?.code().replace(/\r?\n$/, '');
    if (!code)
        return [];
    const first = validStart.value ? props.startLine : 1;
    return code
        .split(/\r?\n/)
        .map((text, index) => ({ number: first + index, index, text }));
});
const marked = computed(() => new Set(props.highlightedLines));
// Inline, so numbers line up and stay out of a selection without a theme too.
// `relative` keeps the hidden texts inside the scrolling, clipped code.
const linesStyle = computed(() => {
    // The largest number, and the space that keeps it off the code.
    const digits = String(lines.value.at(-1)?.number ?? 0).length + 1;
    return {
        position: 'relative',
        '--ghost-code-block-number-size': props.numbers
            ? `${String(digits)}ch`
            : undefined,
    };
});
const UNSELECTABLE = { userSelect: 'none', WebkitUserSelect: 'none' };
const NUMBER_STYLE = {
    ...UNSELECTABLE,
    display: 'inline-block',
    minInlineSize: 'var(--ghost-code-block-number-size)',
    textAlign: 'end',
};
const __VLS_defaults = {
    startLine: 1,
    numbers: true,
    highlightedLines: () => [],
};
void __VLS_defaults;
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(block, {});
    __VLS_withDotValue(marked, {});
    __VLS_withDotValue(lines, {});
    if (block.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            'data-part': "lines",
            ...{ style: (__VLS_unwrap(linesStyle, {})) },
        });
        const __VLS_0 = __VLS_tryAsConstant((lines.value));
        for (const [line] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                key: (line.index),
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                'data-part': "line",
                'data-highlighted': (marked.value.has(line.number) ? '' : undefined),
            });
            if (marked.value.has(line.number)) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ style: ([__VLS_unwrap(visuallyHiddenStyle, {}), __VLS_unwrap(UNSELECTABLE, {})]) },
                });
                (block.value.messages().highlighted + ' ');
            }
            if (__VLS_ctx.numbers) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    'data-part': "line-number",
                    ...{ style: (__VLS_unwrap(NUMBER_STYLE, {})) },
                });
                (`${String(line.number)} `);
            }
            const __VLS_2 = __VLS_asFunctionalSlot(__VLS_slots.line);
            __VLS_2({
                line: (line),
            });
            (line.text);
            (line.index < lines.value.length - 1 ? '\n' : '');
            // @ts-ignore
            [block, block, linesStyle, lines, lines, marked, marked, visuallyHiddenStyle, UNSELECTABLE, numbers, NUMBER_STYLE,];
        }
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
