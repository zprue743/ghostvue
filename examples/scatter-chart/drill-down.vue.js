import '@ghostvue/themes/recipes/scatter-chart.css';
import { computed, ref, shallowRef } from 'vue';
import { GhostDialog, GhostDialogClose, GhostDialogContent, GhostDialogDescription, GhostDialogOverlay, GhostDialogTitle, } from '@ghostvue/themes';
import { GhostScatterChart, } from '@ghostvue/vue';
const change = (key, title, x, y, size) => ({ key, label: key, title, x, y, size });
const series = [
    {
        key: 'platform',
        label: 'Platform',
        points: [
            change('GV-1041', 'Fix login redirect loop', 120, 3, 8),
            change('GV-1042', 'Update time zone data', 40, 1, 0),
            change('GV-1046', 'Retry failed exports', 210, 7, 6),
            change('GV-1050', 'Split the billing service', 640, 31, 31),
            change('GV-1053', 'Cache team permissions', 505, 26, 14),
            change('GV-1060', 'Move jobs to the new queue', 270, 9),
        ],
    },
    {
        key: 'design',
        label: 'Design',
        points: [
            change('GV-1044', 'New empty states', 140, 9, 12),
            change('GV-1051', 'Larger touch targets', 310, 18, 9),
            change('GV-1055', 'Rebuild the settings page', 590, 28, 24),
            change('GV-1058', 'Icons for file types', 130, 6, 3),
        ],
    },
];
const open = ref(false);
const opened = shallowRef();
/* Marked only while the dialog shows it. */
const openedPoint = computed(() => (open.value ? opened.value : undefined));
function onActivate(activation) {
    opened.value = activation;
    open.value = true;
}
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
    /** @ts-ignore @type { | typeof GhostScatterChart} */
    GhostScatterChart;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onActivate': {} }, ...{ class: "chart" }, label: "Review time and comments by change size", xLabel: "Lines changed", yLabel: "Hours to review", sizeLabel: "Comments", series: (__VLS_unwrap(series, {})), openedPoint: (__VLS_unwrap(openedPoint, {})), activatable: true,
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onActivate': {} },
        ...{ class: "chart" },
        label: "Review time and comments by change size",
        xLabel: "Lines changed",
        yLabel: "Hours to review",
        sizeLabel: "Comments",
        series: (__VLS_unwrap(series, {})),
        openedPoint: (__VLS_unwrap(openedPoint, {})),
        activatable: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.activate} */
        onActivate: (onActivate),
    };
    void __VLS_6;
    /** @type {__VLS_StyleScopedClasses['chart']} */ ;
    var __VLS_3;
    var __VLS_4;
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostDialog | typeof GhostDialog} */
    GhostDialog;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        open: (__VLS_unwrap(open, {})),
    }));
    const __VLS_9 = __VLS_8({
        open: (__VLS_unwrap(open, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    var __VLS_10;
    const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostDialogOverlay} */
    GhostDialogOverlay;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
    // @ts-ignore
    }));
    const __VLS_15 = __VLS_14({}, ...__VLS_functionalComponentArgsRest(__VLS_14));
    let __VLS_18;
    /** @ts-ignore @type { | typeof GhostDialogContent | typeof GhostDialogContent} */
    GhostDialogContent;
    // @ts-ignore
    const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
    // @ts-ignore
    }));
    const __VLS_20 = __VLS_19({}, ...__VLS_functionalComponentArgsRest(__VLS_19));
    var __VLS_21;
    const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
    let __VLS_24;
    /** @ts-ignore @type { | typeof GhostDialogTitle | typeof GhostDialogTitle} */
    GhostDialogTitle;
    // @ts-ignore
    const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
    // @ts-ignore
    }));
    const __VLS_26 = __VLS_25({}, ...__VLS_functionalComponentArgsRest(__VLS_25));
    var __VLS_27;
    const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
    (opened.value?.point.title);
    // @ts-ignore
    [series, openedPoint, open, opened,];
    let __VLS_30;
    /** @ts-ignore @type { | typeof GhostDialogDescription | typeof GhostDialogDescription} */
    GhostDialogDescription;
    // @ts-ignore
    const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
    // @ts-ignore
    }));
    const __VLS_32 = __VLS_31({}, ...__VLS_functionalComponentArgsRest(__VLS_31));
    var __VLS_33;
    const { default: __VLS_35 } = __VLS_nonNull(__VLS_33.slots);
    (opened.value?.point.key);
    (opened.value?.series.label);
    (opened.value?.point.x);
    (opened.value?.point.y);
    (opened.value?.point.size ?? 'no count of');
    // @ts-ignore
    [opened, opened, opened, opened, opened,];
    let __VLS_36;
    /** @ts-ignore @type { | typeof GhostDialogClose | typeof GhostDialogClose} */
    GhostDialogClose;
    // @ts-ignore
    const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
    // @ts-ignore
    }));
    const __VLS_38 = __VLS_37({}, ...__VLS_functionalComponentArgsRest(__VLS_37));
    var __VLS_39;
    const { default: __VLS_41 } = __VLS_nonNull(__VLS_39.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
