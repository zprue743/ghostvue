import { computed, onBeforeUnmount, onMounted, shallowRef, useAttrs, useTemplateRef, watch, } from 'vue';
import { DIFF_VISIBLE_WIDTH, DiffBelowRow } from './diff-below-row';
import { TABLE_STYLE, VIEWPORT_STYLE } from './diff-styles';
import { FOCUSABILITY_ATTRIBUTES, hasTabbableDescendants, } from './has-tabbable-descendants';
import { measureScrollOverflow } from './measure-scroll-overflow';
import { useDiffMessages } from './use-diff-messages';
import { useDiffRows } from './use-diff-rows';
import { visuallyHiddenStyle } from './use-ghost-visually-hidden';
const { defineProps, defineSlots, defineExpose, defineOptions, } = {};
/*
 * Headless diff (docs/components/diff-spec.md): compares two texts line by
 * line, or takes changes that are already computed, and renders the changed
 * lines, their context and a marker for each skipped run in a native table, so screen reader table commands reach a
 * line's number, change and text (D5).
 *
 * The header and message texts sit in a `bdi`. A file name such as
 * `.gitignore` or a count such as "3 unchanged lines" starts with a character
 * that moves to the other end when the text around it runs the other way: the
 * header follows the page, and the table is always `ltr`.
 */
defineOptions({ inheritAttrs: false });
const __VLS_props = defineProps();
const { before, after, hunks, afterLineCount, title, contextLines = 3, 
// eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- the manifest records it
wrap = false, messages = {}, } = __VLS_props;
const slots = defineSlots();
const attrs = useAttrs();
const text = useDiffMessages(() => messages);
const label = computed(() => text.value.label(title));
const { diff, rows } = useDiffRows(() => ({ before, after, hunks, afterLineCount }), () => contextLines);
const HEADERS = [
    'beforeLineHeader',
    'afterLineHeader',
    'changeHeader',
    'contentHeader',
];
// Content below a line may be wider than short code, so the table fills the
// viewport for it. A diff without that slot keeps the width of its lines. Not a
// computed: `slots` is not reactive, and the slot can come and go.
const tableStyle = () => slots.belowLine ? { ...TABLE_STYLE, minWidth: '100%' } : TABLE_STYLE;
/*
 * Each line ends with a `<br>`, which takes no room after text. Chromium also
 * breaks a copied selection between table rows; Firefox and Safari do not, and
 * no browser copies a blank line without it. A block takes the room beside the
 * text, where a drag often ends: Firefox would leave out the end of the line
 * when nothing there can be selected.
 */
const textStyle = computed(() => ({
    '-webkit-user-select': 'text',
    userSelect: 'text',
    display: 'block',
    ...(wrap
        ? { whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }
        : { whiteSpace: 'pre' }),
}));
const root = useTemplateRef('root');
const viewport = useTemplateRef('viewport');
const table = useTemplateRef('table');
/*
 * Same tab-stop rule as GhostCodeBlock: the viewport is a named region and a
 * tab stop only after mount, only while it overflows sideways, and only when
 * nothing inside it can be focused. The table is a box as wide as its longest
 * line, so observing its size also covers web fonts that change line widths.
 * Its markup is observed too: a component in the `line` slot can add or drop a
 * control on its own, with no update here and no change of size. The tab-stop
 * attributes sit on the viewport, outside the observed table, so measuring
 * cannot loop.
 */
const overflow = shallowRef('none');
const tabStop = shallowRef(false);
const visibleWidth = shallowRef();
let resizeObserver;
let mutationObserver;
let frame = 0;
function measure() {
    const element = viewport.value;
    visibleWidth.value = element?.clientWidth;
    overflow.value =
        element && measureScrollOverflow(element, 'horizontal') === 'horizontal'
            ? 'horizontal'
            : 'none';
    tabStop.value =
        element !== null &&
            overflow.value === 'horizontal' &&
            !hasTabbableDescendants(element);
}
function scheduleMeasure() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(measure);
}
onMounted(() => {
    if (typeof ResizeObserver === 'function') {
        resizeObserver = new ResizeObserver(scheduleMeasure);
    }
    if (typeof MutationObserver === 'function') {
        mutationObserver = new MutationObserver(scheduleMeasure);
    }
    // The viewport and table come and go together with the lines.
    watch([viewport, table], (elements) => {
        resizeObserver?.disconnect();
        mutationObserver?.disconnect();
        for (const element of elements) {
            if (element)
                resizeObserver?.observe(element);
        }
        if (table.value) {
            mutationObserver?.observe(table.value, {
                attributeFilter: [...FOCUSABILITY_ATTRIBUTES, 'class', 'style'],
                childList: true,
                subtree: true,
            });
        }
        scheduleMeasure();
    }, { immediate: true, flush: 'post' });
});
onBeforeUnmount(() => {
    cancelAnimationFrame(frame);
    resizeObserver?.disconnect();
    mutationObserver?.disconnect();
});
const viewportStyle = () => slots.belowLine && visibleWidth.value !== undefined
    ? {
        ...VIEWPORT_STYLE,
        [DIFF_VISIBLE_WIDTH]: `${String(visibleWidth.value)}px`,
    }
    : VIEWPORT_STYLE;
const rootBindings = computed(() => ({
    ...attrs,
    class: ['ghost-diff', attrs.class],
    'data-part': 'root',
    'data-wrap': wrap ? '' : undefined,
}));
const viewportBindings = computed(() => ({
    'data-part': 'viewport',
    dir: 'ltr',
    'data-overflow': overflow.value,
    ...(tabStop.value
        ? { tabindex: 0, role: 'region', 'aria-label': label.value }
        : {}),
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
            ...(__VLS_unwrap(viewportBindings, {})),
            ...{ style: (__VLS_unwrap(viewportStyle, {})()) },
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.table, __VLS_intrinsics.table)({
            ref: "table",
            'data-part': "table",
            'aria-label': (__VLS_unwrap(label, {})),
            ...{ style: (__VLS_unwrap(tableStyle, {})()) },
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.thead, __VLS_intrinsics.thead)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({});
        const __VLS_4 = __VLS_tryAsConstant((__VLS_unwrap(HEADERS, {})));
        for (const [header] of __VLS_vFor(__VLS_nonNull(__VLS_4))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
                key: (header),
                scope: "col",
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ style: (__VLS_unwrap(visuallyHiddenStyle, {})) },
            });
            (text.value[header]);
            // @ts-ignore
            [rootBindings, diff, diff, diff, diff, diff, diff, text, text, text, text, rows, viewportBindings, viewportStyle, label, tableStyle, HEADERS, visuallyHiddenStyle,];
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.tbody, __VLS_intrinsics.tbody)({});
        const __VLS_5 = __VLS_tryAsConstant((rows.value));
        for (const [row] of __VLS_vFor(__VLS_nonNull(__VLS_5))) {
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
            else {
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
                    ...{ style: (__VLS_unwrap(textStyle, {})) },
                });
                const __VLS_7 = __VLS_asFunctionalSlot(slots.line);
                __VLS_7({
                    line: (row.line),
                });
                (row.line.text);
                __VLS_asFunctionalElement1(__VLS_intrinsics.br)({});
            }
            if (row.kind === 'line' && slots.belowLine) {
                let __VLS_8;
                /** @ts-ignore @type { | typeof DiffBelowRow | typeof DiffBelowRow} */
                DiffBelowRow;
                // @ts-ignore
                const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
                // @ts-ignore
                }));
                const __VLS_10 = __VLS_9({}, ...__VLS_functionalComponentArgsRest(__VLS_9));
                var __VLS_11;
                const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
                const __VLS_15 = __VLS_asFunctionalSlot(slots.belowLine);
                __VLS_15({
                    line: (row.line),
                    hunk: (diff.value.hunks.get(row.line)),
                });
                // @ts-ignore
                [diff, text, text, rows, visuallyHiddenStyle, textStyle,];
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
