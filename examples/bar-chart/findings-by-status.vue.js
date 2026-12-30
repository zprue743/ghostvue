import { computed, nextTick, shallowRef, useTemplateRef } from 'vue';
import { GhostBarChart, GhostButton, } from '@ghostvue/vue';
const scans = [
    { key: 'scan-1', label: 'Scan 1', description: 'Dec 1' },
    { key: 'scan-2', label: 'Scan 2', description: 'Dec 4' },
    { key: 'scan-3', label: 'Scan 3', description: 'Dec 8' },
    { key: 'scan-4', label: 'Scan 4', description: 'Dec 11' },
    { key: 'scan-5', label: 'Scan 5', description: 'Dec 15' },
    { key: 'scan-6', label: 'Scan 6', description: 'Dec 18' },
    { key: 'scan-7', label: 'Scan 7', description: 'Dec 22' },
    { key: 'scan-8', label: 'Scan 8', description: 'Dec 29' },
];
// Scan 3 never reported its accepted findings, so that entry is missing
// rather than 0. Scan 6 ran on an empty target and found nothing.
function values(counts) {
    return scans.flatMap((scan, i) => {
        const value = counts[i];
        return value === undefined ? [] : [{ pointKey: scan.key, value }];
    });
}
const statuses = [
    { key: 'open', label: 'Open', values: values([9, 8, 7, 5, 6, 0, 3, 2]) },
    {
        key: 'accepted',
        label: 'Accepted',
        values: values([2, 2, undefined, 3, 3, 0, 4, 4]),
    },
    { key: 'fixed', label: 'Fixed', values: values([3, 4, 5, 8, 7, 0, 9, 12]) },
];
const titles = [
    'Outdated TLS version',
    'Default admin password',
    'World-readable log file',
    'Missing audit rule',
    'Unsigned package source',
];
const chart = useTemplateRef('chart');
const heading = useTemplateRef('heading');
const opened = shallowRef();
const findings = computed(() => {
    const current = opened.value;
    return current
        ? Array.from({ length: current.value }, (_, i) => ({
            id: `F-${String(scans.indexOf(current.point) + 1)}0${String(i + 1)}`,
            title: titles[i % titles.length],
        }))
        : [];
});
async function open(activation) {
    opened.value = activation;
    await nextTick();
    heading.value?.focus();
}
function backToChart() {
    const from = opened.value;
    opened.value = undefined;
    if (from)
        chart.value?.focusPoint(from, { origin: from.origin });
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(opened, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "findings-demo" },
    });
    /** @type {__VLS_StyleScopedClasses['findings-demo']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.figure, __VLS_intrinsics.figure)({
        ...{ class: "bar-chart-demo" },
    });
    /** @type {__VLS_StyleScopedClasses['bar-chart-demo']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.figcaption, __VLS_intrinsics.figcaption)({
        ...{ class: "bar-chart-demo__title" },
    });
    /** @type {__VLS_StyleScopedClasses['bar-chart-demo__title']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostBarChart} */
    GhostBarChart;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onActivate': {} }, ref: "chart", label: "Findings by status", points: (__VLS_unwrap(scans, {})), series: (__VLS_unwrap(statuses, {})), pointLabel: "Scan", valueLabel: "Findings", activatable: ((observation) => observation.value > 0), openedPoint: (opened.value),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onActivate': {} },
        ref: "chart",
        label: "Findings by status",
        points: (__VLS_unwrap(scans, {})),
        series: (__VLS_unwrap(statuses, {})),
        pointLabel: "Scan",
        valueLabel: "Findings",
        activatable: ((observation) => observation.value > 0),
        openedPoint: (opened.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.activate} */
        onActivate: (open),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    if (opened.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            ...{ class: "findings-demo__results" },
        });
        /** @type {__VLS_StyleScopedClasses['findings-demo__results']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({
            ref: "heading",
            tabindex: "-1",
        });
        (opened.value.series.label);
        (opened.value.point.label);
        __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({});
        const __VLS_7 = __VLS_tryAsConstant((__VLS_unwrap(findings, {})));
        for (const [finding] of __VLS_vFor(__VLS_nonNull(__VLS_7))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (finding.id),
            });
            (finding.id);
            (finding.title);
            // @ts-ignore
            [scans, statuses, opened, opened, opened, opened, findings,];
        }
        let __VLS_8;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
            // @ts-ignore
            ...{ 'onClick': {} }, dataVariant: "outline",
        }));
        const __VLS_10 = __VLS_9({
            ...{ 'onClick': {} },
            dataVariant: "outline",
        }, ...__VLS_functionalComponentArgsRest(__VLS_9));
        let __VLS_13;
        const __VLS_14 = {
            /** @type {typeof __VLS_13.click} */
            onClick: (backToChart),
        };
        void __VLS_14;
        var __VLS_11;
        var __VLS_12;
        const { default: __VLS_15 } = __VLS_nonNull(__VLS_11.slots);
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
