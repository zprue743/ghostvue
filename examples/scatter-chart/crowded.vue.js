import '@ghostvue/themes/recipes/scatter-chart.css';
import { computed, ref } from 'vue';
import { GhostScatterChart } from '@ghostvue/vue';
/*
 * Ratings from 1 to 5 fall on few places, so marks cover each other. The
 * readout says how many more are there; the arrow keys and the table reach
 * each of them.
 */
/** One answer for each pair of digits: ease, then usefulness. */
const answers = (key, label, pairs) => ({
    key,
    label,
    points: pairs.split(' ').map((pair, index) => ({
        key: String(index),
        label: `Answer ${String(index + 1)}`,
        x: Number(pair[0]),
        y: Number(pair[1]),
    })),
});
const answered = [
    answers('new', 'New customers', '23 34 23 12 33 23 45 34 22 23 13 33 24'),
    answers('returning', 'Returning customers', '45 44 55 45 34 44 45 54 43 45'),
];
const none = ref(false);
const series = computed(() => (none.value ? [] : answered));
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
    /** @ts-ignore @type { | typeof GhostScatterChart | typeof GhostScatterChart} */
    GhostScatterChart;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        hiddenSeries: (__VLS_unwrap(hidden, {})), ...{ class: "chart" }, label: "Ratings by customers", xLabel: "Ease of use", yLabel: "Usefulness", series: (__VLS_unwrap(series, {})), xDomain: ([1, 5]), yDomain: ([1, 5]), interactiveLegend: true, ...{ style: {} },
    }));
    const __VLS_2 = __VLS_1({
        hiddenSeries: (__VLS_unwrap(hidden, {})),
        ...{ class: "chart" },
        label: "Ratings by customers",
        xLabel: "Ease of use",
        yLabel: "Usefulness",
        series: (__VLS_unwrap(series, {})),
        xDomain: ([1, 5]),
        yDomain: ([1, 5]),
        interactiveLegend: true,
        ...{ style: {} },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['chart']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { empty: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        // @ts-ignore
        [none, hidden, series,];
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
