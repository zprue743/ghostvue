import { ref } from 'vue';
import { GhostBarChart, } from '@ghostvue/vue';
/*
 * New accounts less closed ones, with the monthly target and last year's usual
 * range. Each bar has its value past its end while all of them fit.
 */
const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
].map((label) => ({ key: label.toLowerCase(), label }));
const changes = [14, 23, -6, 9, 31, 18];
const series = [
    {
        key: 'net',
        label: 'Net change',
        values: months.map((month, i) => ({
            pointKey: month.key,
            value: changes[i] ?? 0,
        })),
    },
];
const lines = [{ value: 20, label: 'Target' }];
const bands = [{ from: 5, to: 12, label: 'Last year' }];
const signed = new Intl.NumberFormat('en-US', { signDisplay: 'exceptZero' });
const orientation = ref('vertical');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(signed, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['targets-orientation']} */ ;
    /** @type {__VLS_StyleScopedClasses['targets-orientation']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.figure, __VLS_intrinsics.figure)({
        ...{ class: "bar-chart-demo" },
    });
    /** @type {__VLS_StyleScopedClasses['bar-chart-demo']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.figcaption, __VLS_intrinsics.figcaption)({
        ...{ class: "bar-chart-demo__title" },
    });
    /** @type {__VLS_StyleScopedClasses['bar-chart-demo__title']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "targets-orientation" },
    });
    /** @type {__VLS_StyleScopedClasses['targets-orientation']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.select, __VLS_intrinsics.select)({
        value: (__VLS_unwrap(orientation, {})),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.option, __VLS_intrinsics.option)({
        value: "vertical",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.option, __VLS_intrinsics.option)({
        value: "horizontal",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostBarChart} */
    GhostBarChart;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "targets-chart" }, label: "Net change in accounts by month", points: (__VLS_unwrap(months, {})), series: (__VLS_unwrap(series, {})), orientation: (__VLS_unwrap(orientation, {})), formatValue: ((value) => signed.value.format(value)), referenceLines: (__VLS_unwrap(lines, {})), referenceBands: (__VLS_unwrap(bands, {})), valueLabels: true,
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "targets-chart" },
        label: "Net change in accounts by month",
        points: (__VLS_unwrap(months, {})),
        series: (__VLS_unwrap(series, {})),
        orientation: (__VLS_unwrap(orientation, {})),
        formatValue: ((value) => signed.value.format(value)),
        referenceLines: (__VLS_unwrap(lines, {})),
        referenceBands: (__VLS_unwrap(bands, {})),
        valueLabels: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['targets-chart']} */ ;
    // @ts-ignore
    [orientation, orientation, months, series, signed, lines, bands,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
