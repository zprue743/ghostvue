import { computed, ref } from 'vue';
import { GhostCard, GhostSegmentedControl, GhostSegmentedControlItem, } from '@ghostvue/themes';
const period = ref('7d');
const metric = ref('requests');
const dataset = {
    '24h': {
        requests: {
            primary: '142.8k',
            delta: '+4.2% vs prior 24h',
            note: 'Peak 9,400 req/min at 14:20 UTC.',
        },
        latency: {
            primary: '38 ms',
            delta: '-3 ms vs prior 24h',
            note: 'p95 edge response time.',
        },
        errors: {
            primary: '0.04%',
            delta: '-0.01% vs prior 24h',
            note: '57 failed requests across 4 regions.',
        },
    },
    '7d': {
        requests: {
            primary: '984.2k',
            delta: '+11.6% vs prior 7d',
            note: 'Steady weekday traffic across EU and US.',
        },
        latency: {
            primary: '41 ms',
            delta: '-2 ms vs prior 7d',
            note: 'p95 edge response time.',
        },
        errors: {
            primary: '0.06%',
            delta: 'No change vs prior 7d',
            note: '590 failed requests across 4 regions.',
        },
    },
    '30d': {
        requests: {
            primary: '4.12M',
            delta: '+18.4% vs prior 30d',
            note: 'Includes Nov 12 webhook backfill.',
        },
        latency: {
            primary: '44 ms',
            delta: '+1 ms vs prior 30d',
            note: 'p95 edge response time.',
        },
        errors: {
            primary: '0.08%',
            delta: '-0.03% vs prior 30d',
            note: '3,296 failed requests across 4 regions.',
        },
    },
};
const current = computed(() => dataset[period.value][metric.value]);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(current, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['analytics__header']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ...{ class: "analytics" },
        'aria-labelledby': "analytics-title",
    });
    /** @type {__VLS_StyleScopedClasses['analytics']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "analytics__header" },
        });
        /** @type {__VLS_StyleScopedClasses['analytics__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "analytics-title",
            ...{ class: "analytics__title" },
        });
        /** @type {__VLS_StyleScopedClasses['analytics__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "analytics__lead" },
        });
        /** @type {__VLS_StyleScopedClasses['analytics__lead']} */ ;
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostSegmentedControl | typeof GhostSegmentedControl} */
        GhostSegmentedControl;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            modelValue: (__VLS_unwrap(period, {})), 'aria-label': "Time window", ...{ class: "analytics__period" },
        }));
        const __VLS_9 = __VLS_8({
            modelValue: (__VLS_unwrap(period, {})),
            'aria-label': "Time window",
            ...{ class: "analytics__period" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        /** @type {__VLS_StyleScopedClasses['analytics__period']} */ ;
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        let __VLS_13;
        /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
        GhostSegmentedControlItem;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
            // @ts-ignore
            value: "24h",
        }));
        const __VLS_15 = __VLS_14({
            value: "24h",
        }, ...__VLS_functionalComponentArgsRest(__VLS_14));
        var __VLS_16;
        const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
        // @ts-ignore
        [period,];
        let __VLS_19;
        /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
        GhostSegmentedControlItem;
        // @ts-ignore
        const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
            // @ts-ignore
            value: "7d",
        }));
        const __VLS_21 = __VLS_20({
            value: "7d",
        }, ...__VLS_functionalComponentArgsRest(__VLS_20));
        var __VLS_22;
        const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
        // @ts-ignore
        [];
        let __VLS_25;
        /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
        GhostSegmentedControlItem;
        // @ts-ignore
        const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
            // @ts-ignore
            value: "30d",
        }));
        const __VLS_27 = __VLS_26({
            value: "30d",
        }, ...__VLS_functionalComponentArgsRest(__VLS_26));
        var __VLS_28;
        const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "analytics__body" },
    });
    /** @type {__VLS_StyleScopedClasses['analytics__body']} */ ;
    let __VLS_31;
    /** @ts-ignore @type { | typeof GhostSegmentedControl | typeof GhostSegmentedControl} */
    GhostSegmentedControl;
    // @ts-ignore
    const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
        // @ts-ignore
        modelValue: (__VLS_unwrap(metric, {})), 'aria-label': "Metric",
    }));
    const __VLS_33 = __VLS_32({
        modelValue: (__VLS_unwrap(metric, {})),
        'aria-label': "Metric",
    }, ...__VLS_functionalComponentArgsRest(__VLS_32));
    var __VLS_34;
    const { default: __VLS_36 } = __VLS_nonNull(__VLS_34.slots);
    let __VLS_37;
    /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
    GhostSegmentedControlItem;
    // @ts-ignore
    const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
        // @ts-ignore
        value: "requests",
    }));
    const __VLS_39 = __VLS_38({
        value: "requests",
    }, ...__VLS_functionalComponentArgsRest(__VLS_38));
    var __VLS_40;
    const { default: __VLS_42 } = __VLS_nonNull(__VLS_40.slots);
    // @ts-ignore
    [metric,];
    let __VLS_43;
    /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
    GhostSegmentedControlItem;
    // @ts-ignore
    const __VLS_44 = __VLS_asFunctionalComponent1(__VLS_43, new __VLS_43({
        // @ts-ignore
        value: "latency",
    }));
    const __VLS_45 = __VLS_44({
        value: "latency",
    }, ...__VLS_functionalComponentArgsRest(__VLS_44));
    var __VLS_46;
    const { default: __VLS_48 } = __VLS_nonNull(__VLS_46.slots);
    // @ts-ignore
    [];
    let __VLS_49;
    /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
    GhostSegmentedControlItem;
    // @ts-ignore
    const __VLS_50 = __VLS_asFunctionalComponent1(__VLS_49, new __VLS_49({
        // @ts-ignore
        value: "errors",
    }));
    const __VLS_51 = __VLS_50({
        value: "errors",
    }, ...__VLS_functionalComponentArgsRest(__VLS_50));
    var __VLS_52;
    const { default: __VLS_54 } = __VLS_nonNull(__VLS_52.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "analytics__stat" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['analytics__stat']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "analytics__value" },
    });
    /** @type {__VLS_StyleScopedClasses['analytics__value']} */ ;
    (current.value.primary);
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "analytics__delta" },
    });
    /** @type {__VLS_StyleScopedClasses['analytics__delta']} */ ;
    (current.value.delta);
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "analytics__note" },
    });
    /** @type {__VLS_StyleScopedClasses['analytics__note']} */ ;
    (current.value.note);
    // @ts-ignore
    [current, current, current,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
