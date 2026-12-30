import '@ghostvue/themes/recipes/combo-chart.css';
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import { GhostComboChart, } from '@ghostvue/vue';
/*
 * Two units, so the line has an axis of its own. Its title, the legend and the
 * unit in every value say which numbers belong to it.
 */
const weeks = Array.from({ length: 12 }, (_, i) => ({
    key: `week-${String(i + 1)}`,
    label: `Week ${String(i + 1)}`,
}));
const values = (numbers) => weeks.flatMap(({ key }, i) => {
    const value = numbers[i];
    return value === undefined ? [] : [{ pointKey: key, value }];
});
const deployments = [
    {
        key: 'deployments',
        label: 'Deployments',
        values: values([14, 18, 17, 22, 26, 31, 29, 34, 33, 38, 41, 44]),
    },
];
const errors = [
    {
        key: 'errors',
        label: 'Error rate',
        values: values([2.4, 2.1, 2.6, 2.2, 1.9, 2.3, 3.8, 2.2, 1.8, 2, 1.7, 1.9]),
    },
];
const perThousand = (value) => `${value.toFixed(1)} per 1,000`;
/* The ticks stand under the title, which has the unit already. */
const rateText = (value, observation) => observation ? perThousand(value) : value.toFixed(1);
/* Titles take 16 pixels at each side, which a phone needs for the columns. The
 * unit stays in the values, and the legend names what the title would. */
const wide = ref(true);
let query;
const update = () => {
    wide.value = query?.matches ?? true;
};
onMounted(() => {
    query = window.matchMedia('(min-width: 40rem)');
    query.addEventListener('change', update);
    update();
});
onBeforeUnmount(() => query?.removeEventListener('change', update));
const valueAxis = computed(() => ({
    label: wide.value ? 'Deployments' : '',
}));
const lineAxis = computed(() => ({
    label: wide.value ? 'Errors per 1,000 requests' : '',
    formatValue: rateText,
}));
const opened = shallowRef();
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(opened, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "chart-page ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['chart-page']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostComboChart} */
    GhostComboChart;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onActivate': {} }, ...{ class: "chart" }, label: "Deployments and error rate", points: (__VLS_unwrap(weeks, {})), bars: (__VLS_unwrap(deployments, {})), lines: (__VLS_unwrap(errors, {})), valueAxis: (__VLS_unwrap(valueAxis, {})), lineAxis: (__VLS_unwrap(lineAxis, {})), openedPoint: (opened.value), activatable: true,
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onActivate': {} },
        ...{ class: "chart" },
        label: "Deployments and error rate",
        points: (__VLS_unwrap(weeks, {})),
        bars: (__VLS_unwrap(deployments, {})),
        lines: (__VLS_unwrap(errors, {})),
        valueAxis: (__VLS_unwrap(valueAxis, {})),
        lineAxis: (__VLS_unwrap(lineAxis, {})),
        openedPoint: (opened.value),
        activatable: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.activate} */
        onActivate: (...[$event]) => {
            void $event;
            return (opened.value = $event);
            // @ts-ignore
            [weeks, deployments, errors, valueAxis, lineAxis, opened, opened,];
        },
    };
    void __VLS_6;
    /** @type {__VLS_StyleScopedClasses['chart']} */ ;
    var __VLS_3;
    var __VLS_4;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        role: "status",
    });
    if (opened.value) {
        (opened.value.kind === 'bar' ? 'Deployments in' : 'Errors in');
        (opened.value.point.label);
        (opened.value.kind === 'bar'
            ? `${opened.value.value} releases`
            : __VLS_unwrap(perThousand, {})(opened.value.value));
    }
    else {
    }
    // @ts-ignore
    [opened, opened, opened, opened, opened, opened, perThousand,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
