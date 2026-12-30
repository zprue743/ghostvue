import '@ghostvue/themes/recipes/scatter-chart.css';
import { computed, ref } from 'vue';
import { GhostScatterChart } from '@ghostvue/vue';
/*
 * The axes fit the points and need not include 0, because a position does not
 * stand for an amount as a bar does. A fixed range shows the same points on a
 * scale from 0. A point outside of it sits at the edge, and its text keeps the
 * real number.
 */
const series = [
    {
        key: 'pages',
        label: 'Pages',
        points: [
            { key: 'home', label: 'Home', x: 310, y: 1.62 },
            { key: 'pricing', label: 'Pricing', x: 280, y: 1.55 },
            { key: 'docs', label: 'Docs', x: 190, y: 1.41 },
            { key: 'blog', label: 'Blog', x: 420, y: 1.78 },
            { key: 'gallery', label: 'Gallery', x: 980, y: 2.35 },
            { key: 'search', label: 'Search', x: 240, y: 1.7 },
            { key: 'account', label: 'Account', x: 360, y: 1.66 },
            { key: 'checkout', label: 'Checkout', x: 450, y: 1.84 },
        ],
    },
];
const fromZero = ref(false);
const domains = computed(() => fromZero.value
    ? { xDomain: [0, 1000], yDomain: [0, 2] }
    : {});
const formatY = (value) => `${value.toLocaleString('en-US', { maximumFractionDigits: 2 })} s`;
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "chart-page ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['chart-page']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        type: "checkbox",
    });
    (__VLS_unwrap(fromZero, {}));
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostScatterChart} */
    GhostScatterChart;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "chart" }, label: "Load time by page size", xLabel: "Page size in kB", yLabel: "Load time", series: (__VLS_unwrap(series, {})), formatY: (__VLS_unwrap(formatY, {})), ...(__VLS_unwrap(domains, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "chart" },
        label: "Load time by page size",
        xLabel: "Page size in kB",
        yLabel: "Load time",
        series: (__VLS_unwrap(series, {})),
        formatY: (__VLS_unwrap(formatY, {})),
        ...(__VLS_unwrap(domains, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['chart']} */ ;
    // @ts-ignore
    [fromZero, series, formatY, domains,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
