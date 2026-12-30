import { computed, onBeforeUnmount, onMounted, shallowRef, useAttrs, useTemplateRef, watch, } from 'vue';
import { DiffBelowRow, DiffBelowSides } from './diff-below-row';
import { DIFF_SIDES, selectVariable, sideSelection, toDiffSides, } from './diff-sides';
import { TABLE_STYLE, VIEWPORT_STYLE } from './diff-styles';
import { useDiffMessages } from './use-diff-messages';
import { useDiffRows } from './use-diff-rows';
import { visuallyHiddenStyle } from './use-ghost-visually-hidden';
const { defineProps, defineSlots, defineExpose, defineOptions, } = {};
/*
 * Headless diff with the old text beside the new one (docs/components/diff-spec.md,
 * "Side by side amendment"). A component of its own, so other diffs do not load
 * it. It draws the one column of GhostDiff itself instead of rendering a
 * GhostDiff: the header and its controls then stay in place, with their focus,
 * when the width changes the layout.
 */
defineOptions({ inheritAttrs: false });
const __VLS_props = defineProps();
const { before, after, hunks, afterLineCount, title, contextLines = 3, minWidth = 720, messages = {}, } = __VLS_props;
const slots = defineSlots();
const attrs = useAttrs();
const text = useDiffMessages(() => messages, {
    beforeContentHeader: 'Old text',
    afterContentHeader: 'New text',
});
const label = computed(() => text.value.label(title));
const { diff, rows } = useDiffRows(() => ({ before, after, hunks, afterLineCount }), () => contextLines);
const sides = computed(() => toDiffSides(rows.value, diff.value.hunks));
const root = useTemplateRef('root');
const viewport = useTemplateRef('viewport');
const table = useTemplateRef('table');
/*
 * The server renders two sides. The first measurement runs in `mounted`, before
 * the browser paints, so a narrow screen never shows them.
 */
const hasSides = shallowRef(true);
/*
 * Lines wrap, but an app can put something wide below one, such as an image. The
 * viewport is then a named tab stop, also beside controls in the table: looking
 * for those, as GhostDiff does, would cost a fifth of this component.
 */
const overflows = shallowRef(false);
let resizeObserver;
let mutationObserver;
let frame = 0;
function measure() {
    // 0 while it is hidden, for example in a closed tab.
    const width = root.value?.offsetWidth;
    // The other layout is another table. A field in this one would lose its focus
    // and what was typed, so the change waits until the focus has left.
    if (width && !table.value?.contains(document.activeElement)) {
        hasSides.value = width >= minWidth;
    }
    const box = viewport.value;
    // Both are rounded, so a difference of one pixel is none.
    overflows.value = !!box && box.scrollWidth > box.clientWidth + 1;
}
function scheduleMeasure() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(measure);
}
onMounted(() => {
    measure();
    if (typeof ResizeObserver === 'function' && root.value) {
        resizeObserver = new ResizeObserver(scheduleMeasure);
        resizeObserver.observe(root.value);
    }
    // Content below a line can change without an update or a new size here. No
    // attributes, so what measuring sets does not measure again.
    if (typeof MutationObserver === 'function' && root.value) {
        mutationObserver = new MutationObserver(scheduleMeasure);
        mutationObserver.observe(root.value, {
            characterData: true,
            childList: true,
            subtree: true,
        });
    }
});
onBeforeUnmount(() => {
    cancelAnimationFrame(frame);
    resizeObserver?.disconnect();
    mutationObserver?.disconnect();
});
watch(() => minWidth, measure);
/*
 * The side a selection takes. Browsers select from the first to the last row,
 * whole rows between them, so the other side must not be selectable by the time
 * the selection starts. Two variables on the table switch it without rendering
 * the lines again.
 */
const pressedSide = shallowRef();
function chooseSide(event) {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    pressedSide.value = event.clientX < left + width / 2 ? 'before' : 'after';
}
/*
 * Writes the lines of a selection that spans more than one. Content below a line
 * would otherwise get in between: Chromium also copies the line breaks of a
 * comment on the other side. A selection inside one line or one comment, one made
 * without a press, such as "select all", and one with text from around the table
 * stay the browser's.
 */
function copySide(event) {
    const selection = getSelection();
    if (!selection?.rangeCount || !hasSides.value || !table.value)
        return;
    // Firefox has a range for each selectable part, in order.
    const { startContainer, startOffset } = selection.getRangeAt(0);
    const { endContainer, endOffset } = selection.getRangeAt(selection.rangeCount - 1);
    // Its text counts, not where it ends: a drag past the last line can end at the
    // start of what follows. A range set to end before it starts is empty.
    const around = document.createRange();
    around.setStart(startContainer, startOffset);
    around.setEndBefore(table.value);
    const above = around.toString();
    around.setEnd(endContainer, endOffset);
    around.setStartAfter(table.value);
    if ((above + around.toString()).trim())
        return;
    const lines = [
        ...table.value.querySelectorAll(`[data-side='${String(pressedSide.value)}'] > [data-part='text']`),
    ].filter((line) => selection.containsNode(line, true));
    if (lines.length < 2)
        return;
    const texts = lines.map((line) => {
        const range = document.createRange();
        range.selectNodeContents(line);
        if (line.contains(startContainer))
            range.setStart(startContainer, startOffset);
        if (line.contains(endContainer))
            range.setEnd(endContainer, endOffset);
        return range.toString();
    });
    event.clipboardData?.setData('text/plain', texts.join('\n'));
    event.preventDefault();
}
const sidesStyle = computed(() => ({
    ...TABLE_STYLE,
    tableLayout: 'fixed',
    width: '100%',
    ...Object.fromEntries(DIFF_SIDES.map((side) => [
        selectVariable(side),
        (pressedSide.value ?? side) === side ? 'text' : 'none',
    ])),
}));
// As in GhostDiff. Not a computed: `slots` is not reactive.
const columnStyle = () => slots.belowLine ? { ...TABLE_STYLE, minWidth: '100%' } : TABLE_STYLE;
// The block and the `<br>` in each line are for copying, as in GhostDiff.
const WRAP_STYLE = {
    display: 'block',
    whiteSpace: 'pre-wrap',
    overflowWrap: 'anywhere',
};
const COLUMN_TEXT_STYLE = {
    '-webkit-user-select': 'text',
    userSelect: 'text',
    ...WRAP_STYLE,
};
const SIDE_TEXT_STYLE = {
    before: { ...sideSelection('before'), ...WRAP_STYLE },
    after: { ...sideSelection('after'), ...WRAP_STYLE },
};
// So a long address in a comment wraps like the lines.
const BELOW_STYLE = { overflowWrap: 'anywhere' };
// In front of the text, which is a block.
const SIGN_STYLE = { float: 'left' };
const headers = computed(() => hasSides.value
    ? DIFF_SIDES.flatMap((side) => [`${side}LineHeader`, `${side}ContentHeader`])
    : [
        'beforeLineHeader',
        'afterLineHeader',
        'changeHeader',
        'contentHeader',
    ]);
/*
 * A fixed table takes its widths from the columns, so both sides stay equal.
 * Room for the longest number, and for the padding a theme gives it.
 */
const numberWidth = computed(() => {
    const longest = diff.value.lines.reduce((most, { beforeLine, afterLine }) => Math.max(most, beforeLine ?? 0, afterLine ?? 0), 0);
    return { width: `${String(String(longest).length + 3)}ch` };
});
const rootBindings = computed(() => ({
    ...attrs,
    // Belongs to GhostDiff, and an app can switch between the two.
    wrap: undefined,
    class: ['ghost-diff', attrs.class],
    // Fills its parent. A parent that shrinks to a short diff would otherwise
    // keep it narrow after growing again.
    style: [
        { boxSizing: 'border-box', width: '100%' },
        attrs.style,
    ],
    'data-part': 'root',
    'data-wrap': '',
    'data-layout': hasSides.value ? 'side-by-side' : 'one-column',
}));
let __VLS_exposed;
defineExpose({
    get element() {
        return root.value;
    },
    get added() {
        return diff.value.added;
    },
    get removed() {
        return diff.value.removed;
    },
});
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
    __VLS_withDotValue(diff, {});
    __VLS_withDotValue(text, {});
    __VLS_withDotValue(rows, {});
    __VLS_withDotValue(overflows, {});
    __VLS_withDotValue(hasSides, {});
    __VLS_withDotValue(SIDE_TEXT_STYLE, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ref: "root",
        ...(__VLS_unwrap(rootBindings, {})),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        'data-part': "header",
    });
    if (title || slots.title) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            'data-part': "title",
        });
        const __VLS_1 = __VLS_asFunctionalSlot(slots.title);
        __VLS_1({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.bdi, __VLS_intrinsics.bdi)({});
        (title);
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        'data-part': "summary",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.bdi, __VLS_intrinsics.bdi)({});
    (diff.value.added + diff.value.removed > 0
        ? text.value.summary(diff.value.added, diff.value.removed)
        : text.value.noChanges);
    const __VLS_3 = __VLS_asFunctionalSlot(slots.actions);
    __VLS_3({});
    if (diff.value.lineEndingChanges > 0) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            'data-part': "note",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.bdi, __VLS_intrinsics.bdi)({});
        (text.value.lineEndings(diff.value.lineEndingChanges));
    }
    if (rows.value.length > 0) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ref: "viewport",
            'data-part': "viewport",
            dir: "ltr",
            'data-overflow': (overflows.value ? 'horizontal' : 'none'),
            tabindex: (overflows.value ? 0 : undefined),
            role: (overflows.value ? 'region' : undefined),
            'aria-label': (overflows.value ? __VLS_unwrap(label, {}) : undefined),
            ...{ style: (__VLS_unwrap(VIEWPORT_STYLE, {})) },
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.table, __VLS_intrinsics.table)({
            ...{ onCopy: (copySide) },
            ...{ onFocusout: (scheduleMeasure) },
            ...{ onPointerdown: (chooseSide) },
            ref: "table",
            key: (String(hasSides.value)),
            'data-part': "table",
            'aria-label': (__VLS_unwrap(label, {})),
            ...{ style: (hasSides.value ? __VLS_unwrap(sidesStyle, {}) : __VLS_unwrap(columnStyle, {})()) },
        });
        if (hasSides.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.colgroup, __VLS_intrinsics.colgroup)({});
            const __VLS_4 = __VLS_tryAsConstant((__VLS_unwrap(DIFF_SIDES, {})));
            for (const [side] of __VLS_vFor(__VLS_nonNull(__VLS_4))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                    key: (side),
                });
                __VLS_asFunctionalElement1(__VLS_intrinsics.col)({
                    ...{ style: (__VLS_unwrap(numberWidth, {})) },
                });
                __VLS_asFunctionalElement1(__VLS_intrinsics.col)({});
                // @ts-ignore
                [rootBindings, diff, diff, diff, diff, diff, diff, text, text, text, rows, overflows, overflows, overflows, overflows, label, label, VIEWPORT_STYLE, hasSides, hasSides, hasSides, sidesStyle, columnStyle, DIFF_SIDES, numberWidth,];
            }
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.thead, __VLS_intrinsics.thead)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({});
        const __VLS_5 = __VLS_tryAsConstant((__VLS_unwrap(headers, {})));
        for (const [header] of __VLS_vFor(__VLS_nonNull(__VLS_5))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
                key: (header),
                scope: "col",
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ style: (__VLS_unwrap(visuallyHiddenStyle, {})) },
            });
            (text.value[header]);
            // @ts-ignore
            [text, headers, visuallyHiddenStyle,];
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.tbody, __VLS_intrinsics.tbody)({});
        const __VLS_6 = __VLS_tryAsConstant((hasSides.value ? __VLS_unwrap(sides, {}) : rows.value));
        for (const [row] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                key: (row.key),
            });
            if (row.kind === 'gap') {
                __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({
                    'data-part': "gap",
                });
                __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({
                    colspan: "4",
                });
                __VLS_asFunctionalElement1(__VLS_intrinsics.bdi, __VLS_intrinsics.bdi)({});
                (text.value.skipped(row.count));
            }
            else if (row.kind === 'line') {
                __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({
                    'data-part': "line",
                    'data-change': (row.line.change),
                });
                __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({
                    'data-part': "before-line",
                });
                (row.line.beforeLine);
                __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({
                    'data-part': "after-line",
                });
                (row.line.afterLine);
                __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({
                    'data-part': "change",
                });
                if (row.line.change !== 'unchanged') {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        'aria-hidden': "true",
                    });
                    (row.line.change === 'added' ? '+' : '-');
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        ...{ style: (__VLS_unwrap(visuallyHiddenStyle, {})) },
                    });
                    (text.value[row.line.change]);
                }
                __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({
                    'data-part': "content",
                });
                __VLS_asFunctionalElement1(__VLS_intrinsics.code, __VLS_intrinsics.code)({
                    'data-part': "text",
                    translate: "no",
                    ...{ style: (__VLS_unwrap(COLUMN_TEXT_STYLE, {})) },
                });
                const __VLS_8 = __VLS_asFunctionalSlot(slots.line);
                __VLS_8({
                    line: (row.line),
                });
                (row.line.text);
                __VLS_asFunctionalElement1(__VLS_intrinsics.br)({});
                if (slots.belowLine) {
                    let __VLS_9;
                    /** @ts-ignore @type { | typeof DiffBelowRow | typeof DiffBelowRow} */
                    DiffBelowRow;
                    // @ts-ignore
                    const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
                        // @ts-ignore
                        ...{ style: (__VLS_unwrap(BELOW_STYLE, {})) },
                    }));
                    const __VLS_11 = __VLS_10({
                        ...{ style: (__VLS_unwrap(BELOW_STYLE, {})) },
                    }, ...__VLS_functionalComponentArgsRest(__VLS_10));
                    var __VLS_12;
                    const { default: __VLS_14 } = __VLS_nonNull(__VLS_12.slots);
                    const __VLS_16 = __VLS_asFunctionalSlot(slots.belowLine);
                    __VLS_16({
                        line: (row.line),
                        hunk: (diff.value.hunks.get(row.line)),
                    });
                    // @ts-ignore
                    [diff, text, text, rows, hasSides, visuallyHiddenStyle, sides, COLUMN_TEXT_STYLE, BELOW_STYLE,];
                }
            }
            else {
                __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({
                    'data-part': "line",
                });
                const __VLS_17 = __VLS_tryAsConstant((__VLS_unwrap(DIFF_SIDES, {})));
                for (const [side] of __VLS_vFor(__VLS_nonNull(__VLS_17))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                        key: (side),
                    });
                    if (!row[side]) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({
                            'data-part': "empty",
                            colspan: "2",
                        });
                    }
                    else {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({
                            'data-part': (`${side}-line`),
                            'data-change': (row[side].change),
                        });
                        (row[side][`${side}Line`]);
                        __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({
                            'data-part': "content",
                            'data-side': (side),
                            'data-change': (row[side].change),
                        });
                        if (row[side].change !== 'unchanged') {
                            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                                'data-part': "change",
                                'aria-hidden': "true",
                                ...{ style: (__VLS_unwrap(SIGN_STYLE, {})) },
                            });
                            (side === 'after' ? '+' : '-');
                            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                                ...{ style: (__VLS_unwrap(visuallyHiddenStyle, {})) },
                            });
                            (text.value[row[side].change]);
                        }
                        __VLS_asFunctionalElement1(__VLS_intrinsics.code, __VLS_intrinsics.code)({
                            'data-part': "text",
                            translate: "no",
                            ...{ style: (SIDE_TEXT_STYLE.value[side]) },
                        });
                        const __VLS_19 = __VLS_asFunctionalSlot(slots.line);
                        __VLS_19({
                            line: (row[side]),
                        });
                        (row[side].text);
                        __VLS_asFunctionalElement1(__VLS_intrinsics.br)({});
                    }
                    // @ts-ignore
                    [text, DIFF_SIDES, visuallyHiddenStyle, SIGN_STYLE, SIDE_TEXT_STYLE,];
                }
                if (slots.belowLine) {
                    let __VLS_20;
                    /** @ts-ignore @type { | typeof DiffBelowSides | typeof DiffBelowSides} */
                    DiffBelowSides;
                    // @ts-ignore
                    const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
                        // @ts-ignore
                        ...{ style: (__VLS_unwrap(BELOW_STYLE, {})) },
                    }));
                    const __VLS_22 = __VLS_21({
                        ...{ style: (__VLS_unwrap(BELOW_STYLE, {})) },
                    }, ...__VLS_functionalComponentArgsRest(__VLS_21));
                    var __VLS_23;
                    const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
                    {
                        const { before: __VLS_26 } = __VLS_nonNull(__VLS_23.slots);
                        if (row.before && row.before !== row.after) {
                            const __VLS_28 = __VLS_asFunctionalSlot(slots.belowLine);
                            __VLS_28({
                                line: (row.before),
                                hunk: (row.after ? undefined : row.hunk),
                            });
                        }
                        // @ts-ignore
                        [BELOW_STYLE,];
                    }
                    {
                        const { after: __VLS_29 } = __VLS_nonNull(__VLS_23.slots);
                        if (row.after) {
                            const __VLS_31 = __VLS_asFunctionalSlot(slots.belowLine);
                            __VLS_31({
                                line: (row.after),
                                hunk: (row.hunk),
                            });
                        }
                        // @ts-ignore
                        [];
                    }
                    // @ts-ignore
                    [];
                }
            }
            // @ts-ignore
            [];
        }
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
});
const __VLS_export = {};
export default {};
