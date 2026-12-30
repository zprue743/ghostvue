import { GhostLineChart, } from '@ghostvue/vue';
/*
 * Two ways to draw the same kind of data. An area shows how much there is
 * above zero, and its gap stays empty from top to bottom. A step holds each
 * value until the next one, for numbers that change at once.
 */
const days = Array.from({ length: 10 }, (_, i) => ({
    key: `mar-${String(i + 1)}`,
    label: `Mar ${String(i + 1)}`,
}));
// No reading on March 6: the exporter was down.
const gigabytes = [310, 318, 331, 329, 342, undefined, 368, 377, 391, 402];
const storage = [
    {
        key: 'storage',
        label: 'Storage',
        values: days.flatMap(({ key }, i) => {
            const value = gigabytes[i];
            return value === undefined ? [] : [{ pointKey: key, value }];
        }),
    },
];
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'].map((label) => ({ key: label, label }));
function seats(key, label, counts) {
    return {
        key,
        label,
        values: months.map((month, i) => ({
            pointKey: month.key,
            value: counts[i] ?? 0,
        })),
    };
}
const plan = [
    seats('included', 'Included', [50, 50, 80, 80, 80, 120]),
    seats('used', 'In use', [22, 31, 44, 57, 63, 88]),
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "area-and-step" },
    });
    /** @type {__VLS_StyleScopedClasses['area-and-step']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.figure, __VLS_intrinsics.figure)({
        ...{ class: "line-chart-demo" },
    });
    /** @type {__VLS_StyleScopedClasses['line-chart-demo']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.figcaption, __VLS_intrinsics.figcaption)({
        ...{ class: "line-chart-demo__title" },
    });
    /** @type {__VLS_StyleScopedClasses['line-chart-demo__title']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostLineChart} */
    GhostLineChart;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        label: "Storage used, in gigabytes", points: (__VLS_unwrap(days, {})), series: (__VLS_unwrap(storage, {})), area: true,
    }));
    const __VLS_2 = __VLS_1({
        label: "Storage used, in gigabytes",
        points: (__VLS_unwrap(days, {})),
        series: (__VLS_unwrap(storage, {})),
        area: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    __VLS_asFunctionalElement1(__VLS_intrinsics.figure, __VLS_intrinsics.figure)({
        ...{ class: "line-chart-demo" },
    });
    /** @type {__VLS_StyleScopedClasses['line-chart-demo']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.figcaption, __VLS_intrinsics.figcaption)({
        ...{ class: "line-chart-demo__title" },
    });
    /** @type {__VLS_StyleScopedClasses['line-chart-demo__title']} */ ;
    let __VLS_5;
    /** @ts-ignore @type { | typeof GhostLineChart} */
    GhostLineChart;
    // @ts-ignore
    const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new __VLS_5({
        // @ts-ignore
        label: "Seats by month", points: (__VLS_unwrap(months, {})), series: (__VLS_unwrap(plan, {})), curve: "step",
    }));
    const __VLS_7 = __VLS_6({
        label: "Seats by month",
        points: (__VLS_unwrap(months, {})),
        series: (__VLS_unwrap(plan, {})),
        curve: "step",
    }, ...__VLS_functionalComponentArgsRest(__VLS_6));
    // @ts-ignore
    [days, storage, months, plan,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
