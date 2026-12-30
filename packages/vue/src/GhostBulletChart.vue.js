import { INCOMPLETE_MARK_OFFSET, percent } from '@ghostvue/core/chart-parts';
import { computed, watch } from 'vue';
import { bulletChartIssues, bulletChartModel, defaultBulletChartMessages, } from './bullet-chart-model';
import { partFill } from './chart-parts';
import ChartPartSample from './ChartPartSample.vue';
import { logGhostCode } from './dev-codes';
import { useConfigLocale, useConfigMessages } from './ghost-config-provider';
import { useGhostId } from './use-ghost-id';
import { visuallyHiddenStyle } from './use-ghost-visually-hidden';
const { defineProps, defineSlots, withDefaults, } = {};
const props = withDefaults(defineProps(), {
    target: undefined,
    ranges: () => [],
    max: undefined,
    details: 'visible',
    formatValue: undefined,
    locale: undefined,
    messages: undefined,
});
const __VLS_slots = defineSlots();
void __VLS_slots;
const baseId = useGhostId('ghost-bullet-chart');
const messages = useConfigMessages('bulletChart', () => props.messages);
const text = computed(() => ({
    ...defaultBulletChartMessages,
    ...messages.value,
}));
const locale = useConfigLocale(props);
const numberFormat = computed(() => new Intl.NumberFormat(locale.value));
const format = (value) => props.formatValue
    ? props.formatValue(value)
    : numberFormat.value.format(value);
const model = computed(() => bulletChartModel(props));
const parts = computed(() => model.value.parts.map((part, index) => ({
    ...part,
    fill: partFill(part.segment, index, baseId.value),
})));
/** A box from one value to another, across the bar's whole height. */
function box(from, to) {
    const { max } = model.value;
    return {
        position: 'absolute',
        boxSizing: 'border-box',
        insetBlock: '0',
        insetInlineStart: percent(from, max),
        inlineSize: percent(to - from, max),
    };
}
/** Ranges stay in view above and below the bar. */
const barInset = computed(() => (model.value.ranges.length > 0 ? '25%' : '0'));
/** The filled boxes: the ranges, and the segments over them. */
const fills = computed(() => {
    const { ranges, max } = model.value;
    const drawn = parts.value.filter(({ from, to }) => to > from);
    return [
        ...ranges
            .filter(({ from }) => from < max)
            .map(({ range, from }, index) => ({
            key: `range-${String(index)}`,
            attrs: { 'data-part': 'range', 'data-range-index': index },
            style: {
                ...box(from, Math.min(range.to, max)),
                borderInlineEnd: '1px solid',
            },
            // Lighter toward the end.
            rect: { fill: 'currentColor', 'fill-opacity': 0.28 - index / 10 },
        })),
        ...drawn.map((segment, i) => {
            const style = box(segment.from, segment.to);
            return {
                key: `segment-${segment.segment.key}`,
                attrs: { 'data-part': 'segment', ...segment.fill.attrs },
                style: {
                    ...style,
                    insetBlock: barInset.value,
                    // A pixel of the surface sets it off from the next one.
                    inlineSize: i < drawn.length - 1
                        ? `calc(${style.inlineSize} - 1px)`
                        : style.inlineSize,
                    minInlineSize: '1px',
                },
                // Half of the outline is outside the box, and cut off.
                rect: {
                    fill: segment.fill.paint,
                    stroke: 'currentColor',
                    'stroke-width': 2,
                },
            };
        }),
    ];
});
const incompleteMark = computed(() => {
    const { incomplete, drawable } = model.value;
    const end = parts.value[parts.value.length - 1]?.to;
    if (!incomplete || !drawable || end === undefined)
        return undefined;
    return {
        ...box(end, end),
        insetBlock: barInset.value,
        marginInlineStart: `${String(INCOMPLETE_MARK_OFFSET)}px`,
        borderInlineStart: '2px dashed',
    };
});
const targetMark = computed(() => {
    const { target, max } = model.value;
    if (!target || target.value < 0 || target.value > max)
        return undefined;
    return {
        ...box(target.value, target.value),
        // Taller than the bar, and centered on its value: 3 pixels and the casing.
        insetBlock: '-4px',
        blockSize: 'calc(100% + 8px)',
        inlineSize: '5px',
        marginInlineStart: '-2.5px',
    };
});
/** The total, or what stands in for it, as the table says it. */
const totalText = computed(() => {
    const { total, incomplete, clipped, max } = model.value;
    if (total === undefined)
        return text.value.noData;
    const value = incomplete
        ? text.value.incompleteTotal(format(total))
        : format(total);
    return clipped ? text.value.beyondScale(value, format(max)) : value;
});
/** The rows below the segments. */
const foot = computed(() => {
    const { incomplete, target, comparison, ranges } = model.value;
    const rows = [];
    if (parts.value.length > 1) {
        rows.push({
            attrs: {
                'data-part': 'total',
                'data-incomplete': incomplete ? '' : undefined,
            },
            name: text.value.total,
            value: totalText.value,
        });
    }
    if (target) {
        rows.push({
            attrs: { 'data-part': 'row' },
            name: target.label,
            value: format(target.value),
        });
    }
    if (target && comparison) {
        const { state, difference } = comparison;
        rows.push({
            attrs: { 'data-part': 'comparison' },
            name: text.value.comparison(target),
            value: state === 'reached'
                ? text.value.reached
                : text.value[state](format(difference)),
        });
    }
    ranges.forEach(({ range, from, holdsTotal }, index) => {
        rows.push({
            attrs: {
                'data-part': 'row',
                'data-range-index': index,
                'data-current': holdsTotal ? '' : undefined,
            },
            name: range.label,
            value: text.value.rangeText(format(from), format(range.to), holdsTotal),
        });
    });
    return rows;
});
if (process.env.NODE_ENV !== 'production') {
    const warn = (messages, log) => {
        watch(messages, (current, previous = []) => {
            for (const message of current) {
                if (!previous.includes(message))
                    log(message);
            }
        }, { immediate: true });
    };
    warn(() => bulletChartIssues(props), (issue) => {
        logGhostCode('GHOST232', { issue });
    });
    warn(() => {
        const { clipped, target, max } = model.value;
        return [
            ...(clipped ? ['total'] : []),
            ...(target && target.value > max ? ['target'] : []),
        ];
    }, (amount) => {
        logGhostCode('GHOST233', { amount, max: String(props.max) });
    });
    warn(() => model.value.parts
        .filter(({ value = 0 }) => value < 0)
        .map(({ segment }) => segment.key)
        .slice(0, 1), (key) => {
        logGhostCode('GHOST234', { key });
    });
}
const __VLS_defaults = {
    target: undefined,
    ranges: () => [],
    max: undefined,
    details: 'visible',
    formatValue: undefined,
    locale: undefined,
    messages: undefined,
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
    __VLS_withDotValue(model, {});
    __VLS_withDotValue(parts, {});
    __VLS_withDotValue(incompleteMark, {});
    __VLS_withDotValue(targetMark, {});
    __VLS_withDotValue(text, {});
    __VLS_withDotValue(foot, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-bullet-chart" },
        'data-part': "root",
        'data-ghost-bullet-chart': true,
        'data-comparison': (model.value.comparison?.state),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-bullet-chart']} */ ;
    if (parts.value.length > 0) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            'data-part': "bar",
            'aria-hidden': "true",
            'data-clipped': (model.value.clipped ? '' : undefined),
            ...{ style: {} },
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ style: {} },
        });
        const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(fills, {})));
        for (const [fill] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                key: (fill.key),
                ...(fill.attrs),
                ...{ style: (fill.style) },
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
                width: "100%",
                height: "100%",
                focusable: "false",
                ...{ style: {} },
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.rect)({
                width: "100%",
                height: "100%",
                ...(fill.rect),
            });
            // @ts-ignore
            [model, model, parts, fills,];
        }
        if (incompleteMark.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
                'data-part': "incomplete-mark",
                ...{ style: (incompleteMark.value) },
            });
        }
        if (targetMark.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
                'data-part': "target",
                focusable: "false",
                stroke: "Canvas",
                ...{ style: (targetMark.value) },
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.rect)({
                x: "1",
                width: "3",
                height: "100%",
                fill: "currentColor",
                'stroke-width': "2",
                'paint-order': "stroke",
            });
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ style: (__VLS_ctx.details === 'hidden' ? __VLS_unwrap(visuallyHiddenStyle, {}) : undefined) },
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.table, __VLS_intrinsics.table)({
            'data-part': "table",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.caption, __VLS_intrinsics.caption)({});
        (__VLS_ctx.label);
        __VLS_asFunctionalElement1(__VLS_intrinsics.thead, __VLS_intrinsics.thead)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
            scope: "col",
        });
        (text.value.partColumn);
        __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
            scope: "col",
        });
        (text.value.valueColumn);
        __VLS_asFunctionalElement1(__VLS_intrinsics.tbody, __VLS_intrinsics.tbody)({});
        const __VLS_1 = __VLS_tryAsConstant((parts.value));
        for (const [item] of __VLS_vFor(__VLS_nonNull(__VLS_1))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({
                key: (item.segment.key),
                'data-part': "row",
                'data-missing': (item.value === undefined ? '' : undefined),
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
                scope: "row",
            });
            const __VLS_2 = ChartPartSample;
            // @ts-ignore
            const __VLS_3 = __VLS_asFunctionalComponent1(__VLS_2, new __VLS_2({
                // @ts-ignore
                fill: (item.fill),
            }));
            const __VLS_4 = __VLS_3({
                fill: (item.fill),
            }, ...__VLS_functionalComponentArgsRest(__VLS_3));
            (item.segment.label);
            __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({});
            (parts.value.length === 1
                ? __VLS_unwrap(totalText, {})
                : item.value === undefined
                    ? text.value.noData
                    : __VLS_unwrap(format, {})(item.value));
            // @ts-ignore
            [parts, parts, incompleteMark, incompleteMark, targetMark, targetMark, details, visuallyHiddenStyle, label, text, text, text, totalText, format,];
        }
        if (foot.value.length > 0) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.tfoot, __VLS_intrinsics.tfoot)({});
            const __VLS_7 = __VLS_tryAsConstant((foot.value));
            for (const [row, index] of __VLS_vFor(__VLS_nonNull(__VLS_7))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({
                    key: (index),
                    ...(row.attrs),
                });
                __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
                    scope: "row",
                });
                (row.name);
                __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({});
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    dir: "auto",
                });
                (row.value);
                // @ts-ignore
                [foot, foot,];
            }
        }
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            'data-part': "empty",
        });
        const __VLS_9 = __VLS_asFunctionalSlot(__VLS_slots.empty);
        __VLS_9({});
        (text.value.empty);
    }
    // @ts-ignore
    [text,];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
