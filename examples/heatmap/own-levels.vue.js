import '@ghostvue/themes/recipes/heatmap.css';
import { computed, ref, shallowRef } from 'vue';
import { GhostDialog, GhostDialogClose, GhostDialogContent, GhostDialogDescription, GhostDialogOverlay, GhostDialogTitle, } from '@ghostvue/themes';
import { GhostHeatmap, } from '@ghostvue/vue';
const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((label) => ({ key: label, label }));
const service = (label, owner, ...times) => ({
    key: label,
    label,
    owner,
    values: times.flatMap((value, index) => {
        const pointKey = days[index]?.key;
        return value === undefined || pointKey === undefined
            ? []
            : [{ pointKey, value }];
    }),
});
const services = [
    service('Checkout', 'Payments', 182, 195, 1240, 610, 204),
    service('Search', 'Discovery', 340, 355, 372, 348, 361),
    service('Profile', 'Accounts', 96, 104, 99, undefined, 101),
    service('Reports', 'Insights', 820, 905, 1010, 870, 1000),
];
const numbers = ref(true);
const none = ref(false);
const shown = computed(() => (none.value ? [] : services));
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
    __VLS_withDotValue(none, {});
    __VLS_withDotValue(opened, {});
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
    /** @ts-ignore @type { | typeof GhostHeatmap | typeof GhostHeatmap} */
    GhostHeatmap;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onActivate': {} }, label: "Response time by service and day", points: (__VLS_unwrap(days, {})), series: (__VLS_unwrap(shown, {})), seriesLabel: "Service", thresholds: ([200, 500, 1000]), formatValue: ((value) => `${value.toLocaleString('en-US')} ms`), showValues: (__VLS_unwrap(numbers, {})), openedPoint: (__VLS_unwrap(openedPoint, {})), activatable: true,
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onActivate': {} },
        label: "Response time by service and day",
        points: (__VLS_unwrap(days, {})),
        series: (__VLS_unwrap(shown, {})),
        seriesLabel: "Service",
        thresholds: ([200, 500, 1000]),
        formatValue: ((value) => `${value.toLocaleString('en-US')} ms`),
        showValues: (__VLS_unwrap(numbers, {})),
        openedPoint: (__VLS_unwrap(openedPoint, {})),
        activatable: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.activate} */
        onActivate: (onActivate),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { empty: __VLS_8 } = __VLS_nonNull(__VLS_3.slots);
        // @ts-ignore
        [none, days, shown, numbers, openedPoint,];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        type: "checkbox",
    });
    (__VLS_unwrap(numbers, {}));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        type: "checkbox",
    });
    (none.value);
    let __VLS_9;
    /** @ts-ignore @type { | typeof GhostDialog | typeof GhostDialog} */
    GhostDialog;
    // @ts-ignore
    const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
        // @ts-ignore
        open: (__VLS_unwrap(open, {})),
    }));
    const __VLS_11 = __VLS_10({
        open: (__VLS_unwrap(open, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_10));
    var __VLS_12;
    const { default: __VLS_14 } = __VLS_nonNull(__VLS_12.slots);
    let __VLS_15;
    /** @ts-ignore @type { | typeof GhostDialogOverlay} */
    GhostDialogOverlay;
    // @ts-ignore
    const __VLS_16 = __VLS_asFunctionalComponent1(__VLS_15, new __VLS_15({
    // @ts-ignore
    }));
    const __VLS_17 = __VLS_16({}, ...__VLS_functionalComponentArgsRest(__VLS_16));
    let __VLS_20;
    /** @ts-ignore @type { | typeof GhostDialogContent | typeof GhostDialogContent} */
    GhostDialogContent;
    // @ts-ignore
    const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
    // @ts-ignore
    }));
    const __VLS_22 = __VLS_21({}, ...__VLS_functionalComponentArgsRest(__VLS_21));
    var __VLS_23;
    const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
    let __VLS_26;
    /** @ts-ignore @type { | typeof GhostDialogTitle | typeof GhostDialogTitle} */
    GhostDialogTitle;
    // @ts-ignore
    const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
    // @ts-ignore
    }));
    const __VLS_28 = __VLS_27({}, ...__VLS_functionalComponentArgsRest(__VLS_27));
    var __VLS_29;
    const { default: __VLS_31 } = __VLS_nonNull(__VLS_29.slots);
    (opened.value?.series.label);
    (opened.value?.point.label);
    // @ts-ignore
    [none, numbers, open, opened, opened,];
    let __VLS_32;
    /** @ts-ignore @type { | typeof GhostDialogDescription | typeof GhostDialogDescription} */
    GhostDialogDescription;
    // @ts-ignore
    const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
    // @ts-ignore
    }));
    const __VLS_34 = __VLS_33({}, ...__VLS_functionalComponentArgsRest(__VLS_33));
    var __VLS_35;
    const { default: __VLS_37 } = __VLS_nonNull(__VLS_35.slots);
    (opened.value?.value);
    (opened.value?.series.owner);
    // @ts-ignore
    [opened, opened,];
    let __VLS_38;
    /** @ts-ignore @type { | typeof GhostDialogClose | typeof GhostDialogClose} */
    GhostDialogClose;
    // @ts-ignore
    const __VLS_39 = __VLS_asFunctionalComponent1(__VLS_38, new __VLS_38({
    // @ts-ignore
    }));
    const __VLS_40 = __VLS_39({}, ...__VLS_functionalComponentArgsRest(__VLS_39));
    var __VLS_41;
    const { default: __VLS_43 } = __VLS_nonNull(__VLS_41.slots);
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
