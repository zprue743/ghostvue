import '@ghostvue/themes/recipes/combo-chart.css';
import { computed, ref } from 'vue';
import { GhostComboChart, } from '@ghostvue/vue';
/*
 * Columns side by side, a week without a count, and values on both sides of
 * zero. A missing value is a dashed mark in the columns and a gap in the line.
 */
const weeks = Array.from({ length: 6 }, (_, i) => ({
    key: `week-${String(i + 1)}`,
    label: `Week ${String(i + 1)}`,
}));
const values = (numbers) => weeks.flatMap(({ key }, i) => {
    const value = numbers[i];
    return value === undefined ? [] : [{ pointKey: key, value }];
});
const counted = [
    {
        key: 'opened',
        label: 'Opened',
        values: values([12, 9, 14, undefined, 8, 7]),
    },
    {
        key: 'closed',
        label: 'Closed',
        values: values([8, 11, 9, undefined, 12, 0]),
    },
];
const change = [
    {
        key: 'change',
        label: 'Change of the backlog',
        values: values([4, -2, 5, undefined, -4, 7]),
    },
];
const none = ref(false);
const bars = computed(() => (none.value ? [] : counted));
const lines = computed(() => (none.value ? [] : change));
const hidden = ref([]);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(none, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "chart-page ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['chart-page']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    if (!none.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    }
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostComboChart | typeof GhostComboChart} */
    GhostComboChart;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        hiddenSeries: (__VLS_unwrap(hidden, {})), label: "Issues opened and closed, and the change of the backlog", points: (__VLS_unwrap(weeks, {})), bars: (__VLS_unwrap(bars, {})), lines: (__VLS_unwrap(lines, {})), barLayout: "grouped", valueAxis: ({ label: 'Issues' }), interactiveLegend: true,
    }));
    const __VLS_2 = __VLS_1({
        hiddenSeries: (__VLS_unwrap(hidden, {})),
        label: "Issues opened and closed, and the change of the backlog",
        points: (__VLS_unwrap(weeks, {})),
        bars: (__VLS_unwrap(bars, {})),
        lines: (__VLS_unwrap(lines, {})),
        barLayout: "grouped",
        valueAxis: ({ label: 'Issues' }),
        interactiveLegend: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { empty: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        // @ts-ignore
        [none, hidden, weeks, bars, lines,];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        type: "checkbox",
    });
    (none.value);
    // @ts-ignore
    [none,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
