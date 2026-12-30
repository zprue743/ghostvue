import { computed, ref, watch } from 'vue';
import { shareText } from './chart-model';
import { partFill, partIssues } from './chart-parts';
import ChartPartSample from './ChartPartSample.vue';
import { logGhostCode } from './dev-codes';
import { useConfigLocale, useConfigMessages } from './ghost-config-provider';
import { defaultPieChartMessages, PIE_OUTLINE_RADIUS, PIE_SIZE, pieChartModel, slicePath, } from './pie-chart-model';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineSlots, withDefaults, } = {};
const props = withDefaults(defineProps(), {
    shape: 'donut',
    formatValue: undefined,
    locale: undefined,
    messages: undefined,
});
const __VLS_slots = defineSlots();
void __VLS_slots;
/** With this many slices each still has a pattern of its own. */
const PATTERN_COUNT = 6;
const baseId = useGhostId('ghost-pie-chart');
const messages = useConfigMessages('pieChart', () => props.messages);
const text = computed(() => ({ ...defaultPieChartMessages, ...messages.value }));
const locale = useConfigLocale(props);
const numberFormat = computed(() => new Intl.NumberFormat(locale.value));
const percentFormat = computed(() => new Intl.NumberFormat(locale.value, { style: 'percent' }));
const format = (value) => props.formatValue
    ? props.formatValue(value)
    : numberFormat.value.format(value);
const model = computed(() => pieChartModel(props.slices));
const parts = computed(() => model.value.parts.map(({ slice, value, share, from, to }, index) => ({
    slice,
    fill: partFill(slice, index, baseId.value),
    path: to > from ? slicePath(from, to, props.shape) : undefined,
    missing: value === undefined,
    value: value === undefined ? text.value.noData : format(value),
    share: share === undefined
        ? text.value.noShare
        : shareText(share, (part) => percentFormat.value.format(part)),
})));
const total = computed(() => {
    const { total: value, incomplete } = model.value;
    const valueText = value === undefined ? text.value.noData : format(value);
    return {
        value,
        incomplete,
        text: incomplete && value !== undefined
            ? text.value.incompleteTotal(valueText)
            : valueText,
    };
});
/** The slice under the mouse, in the drawing or in the table. */
const highlighted = ref();
function highlight(event, key) {
    if (event.pointerType === 'mouse')
        highlighted.value = key;
}
if (process.env.NODE_ENV !== 'production') {
    const warn = (messages, log) => {
        watch(messages, (current, previous = []) => {
            for (const message of current) {
                if (!previous.includes(message))
                    log(message);
            }
        }, { immediate: true });
    };
    warn(() => partIssues('slices', props.slices), (issue) => {
        logGhostCode('GHOST235', { issue });
    });
    warn(() => model.value.parts
        .filter(({ value = 0 }) => value < 0)
        .map(({ slice }) => slice.key)
        .slice(0, 1), (key) => {
        logGhostCode('GHOST236', { key });
    });
    watch(() => model.value.parts.length > PATTERN_COUNT, (repeats) => {
        if (repeats) {
            logGhostCode('GHOST237', { count: String(model.value.parts.length) });
        }
    }, { immediate: true });
}
const __VLS_defaults = {
    shape: 'donut',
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
    __VLS_withDotValue(parts, {});
    __VLS_withDotValue(total, {});
    __VLS_withDotValue(highlighted, {});
    __VLS_withDotValue(text, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-pie-chart" },
        'data-part': "root",
        'data-ghost-pie-chart': true,
        'data-shape': (__VLS_ctx.shape),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-pie-chart']} */ ;
    if (parts.value.length > 0) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            'data-part': "drawing",
            'aria-hidden': "true",
            ...{ style: {} },
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ style: ({ inlineSize: `${__VLS_unwrap(PIE_SIZE, {})}px`, maxInlineSize: '100%' }) },
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
            width: "100%",
            height: "100%",
            viewBox: (`0 0 ${__VLS_unwrap(PIE_SIZE, {})} ${__VLS_unwrap(PIE_SIZE, {})}`),
            focusable: "false",
            stroke: "currentColor",
            ...{ style: {} },
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.circle)({
            'data-part': "outline",
            'data-incomplete': (total.value.incomplete ? '' : undefined),
            cx: (__VLS_unwrap(PIE_SIZE, {}) / 2),
            cy: (__VLS_unwrap(PIE_SIZE, {}) / 2),
            r: (__VLS_unwrap(PIE_OUTLINE_RADIUS, {})),
            fill: "none",
            'stroke-dasharray': (total.value.incomplete ? '6 4' : undefined),
        });
        const __VLS_0 = __VLS_tryAsConstant((parts.value));
        for (const [item] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                key: (item.slice.key),
            });
            if (item.path) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                    ...{ onPointerenter: (...[$event]) => {
                            void $event;
                            if (!(parts.value.length > 0))
                                throw 0;
                            if (!(item.path))
                                throw 0;
                            return (highlight($event, item.slice.key));
                            // @ts-ignore
                            [shape, parts, parts, PIE_SIZE, PIE_SIZE, PIE_SIZE, PIE_SIZE, PIE_SIZE, total, total, PIE_OUTLINE_RADIUS,];
                        } },
                    ...{ onPointerleave: (...[$event]) => {
                            void $event;
                            if (!(parts.value.length > 0))
                                throw 0;
                            if (!(item.path))
                                throw 0;
                            return (highlight($event, undefined));
                            // @ts-ignore
                            [];
                        } },
                    'data-part': "slice",
                    ...(item.fill.attrs),
                    'data-highlighted': (item.slice.key === highlighted.value ? '' : undefined),
                    d: (item.path),
                    fill: (item.fill.paint),
                    'fill-rule': "evenodd",
                    'stroke-linejoin': "round",
                });
            }
            // @ts-ignore
            [highlighted,];
        }
        if (__VLS_ctx.shape === 'donut') {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                'data-part': "center",
                ...{ style: {} },
            });
            const __VLS_2 = __VLS_asFunctionalSlot(__VLS_slots.center);
            __VLS_2({
                total: (total.value),
            });
            (total.value.text);
        }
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
        __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
            scope: "col",
        });
        (text.value.shareColumn);
        __VLS_asFunctionalElement1(__VLS_intrinsics.tbody, __VLS_intrinsics.tbody)({});
        const __VLS_3 = __VLS_tryAsConstant((parts.value));
        for (const [item] of __VLS_vFor(__VLS_nonNull(__VLS_3))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({
                ...{ onPointerenter: (...[$event]) => {
                        void $event;
                        if (!(parts.value.length > 0))
                            throw 0;
                        return (highlight($event, item.slice.key));
                        // @ts-ignore
                        [shape, parts, total, total, label, text, text, text,];
                    } },
                ...{ onPointerleave: (...[$event]) => {
                        void $event;
                        if (!(parts.value.length > 0))
                            throw 0;
                        return (highlight($event, undefined));
                        // @ts-ignore
                        [];
                    } },
                key: (item.slice.key),
                'data-part': "row",
                'data-missing': (item.missing ? '' : undefined),
                'data-highlighted': (item.slice.key === highlighted.value ? '' : undefined),
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
                scope: "row",
            });
            const __VLS_4 = ChartPartSample;
            // @ts-ignore
            const __VLS_5 = __VLS_asFunctionalComponent1(__VLS_4, new __VLS_4({
                // @ts-ignore
                fill: (item.fill),
            }));
            const __VLS_6 = __VLS_5({
                fill: (item.fill),
            }, ...__VLS_functionalComponentArgsRest(__VLS_5));
            (item.slice.label);
            __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({
                'data-part': "value",
            });
            (item.value);
            __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({
                'data-part': "share",
            });
            (item.share);
            // @ts-ignore
            [highlighted,];
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.tfoot, __VLS_intrinsics.tfoot)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({
            'data-part': "total",
            'data-incomplete': (total.value.incomplete ? '' : undefined),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
            scope: "row",
        });
        (text.value.total);
        __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({
            'data-part': "value",
        });
        (total.value.text);
        __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({
            'data-part': "share",
        });
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            'data-part': "empty",
        });
        const __VLS_10 = __VLS_asFunctionalSlot(__VLS_slots.empty);
        __VLS_10({});
        (text.value.empty);
    }
    // @ts-ignore
    [total, total, text, text,];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
