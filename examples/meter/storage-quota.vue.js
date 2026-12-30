import { computed, shallowRef } from 'vue';
import { GhostButton, GhostCard, GhostMeter, } from '@ghostvue/themes';
import { useGhostMeter } from '@ghostvue/vue';
const { defineProps, } = {};
const __VLS_props = defineProps();
const { size = 'lg' } = __VLS_props;
const used = shallowRef(38);
/*
 * One set of numbers for the bar and for the text. `optimum: 0` says that less
 * is better: up to 35 GB is fine, and above 45 GB is critical.
 */
const quota = { max: 50, low: 35, high: 45, optimum: 0 };
const { context } = useGhostMeter({ ...quota, value: used });
function remove() {
    if (used.value >= 5)
        used.value -= 5;
}
const status = computed(() => {
    switch (context.value?.level) {
        case 'critical':
            return used.value > quota.max ? 'over the limit' : 'almost full';
        case 'suboptimum':
            return 'filling up';
        default:
            return 'plenty of room';
    }
});
const amount = computed(() => `${String(used.value)} of 50 GB used`);
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(used, {});
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "quota" },
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "quota" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['quota']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "quota__head" },
    });
    /** @type {__VLS_StyleScopedClasses['quota__head']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        id: "meter-storage-quota",
        ...{ class: "quota__title" },
    });
    /** @type {__VLS_StyleScopedClasses['quota__title']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "quota__text" },
    });
    /** @type {__VLS_StyleScopedClasses['quota__text']} */ ;
    (__VLS_unwrap(amount, {}));
    (__VLS_unwrap(status, {}));
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostMeter} */
    GhostMeter;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        ...(__VLS_unwrap(quota, {})), value: (used.value), valueText: (`${__VLS_unwrap(amount, {})}, ${__VLS_unwrap(status, {})}`), 'aria-labelledby': "meter-storage-quota", size: size,
    }));
    const __VLS_8 = __VLS_7({
        ...(__VLS_unwrap(quota, {})),
        value: (used.value),
        valueText: (`${__VLS_unwrap(amount, {})}, ${__VLS_unwrap(status, {})}`),
        'aria-labelledby': "meter-storage-quota",
        size: size,
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "quota__actions" },
    });
    /** @type {__VLS_StyleScopedClasses['quota__actions']} */ ;
    let __VLS_11;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline",
    }));
    const __VLS_13 = __VLS_12({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_12));
    let __VLS_16;
    const __VLS_17 = {
        /** @type {typeof __VLS_16.click} */
        onClick: (...[$event]) => {
            void $event;
            return (used.value += 5);
            // @ts-ignore
            [amount, amount, status, status, quota, used, used,];
        },
    };
    void __VLS_17;
    var __VLS_14;
    var __VLS_15;
    const { default: __VLS_18 } = __VLS_nonNull(__VLS_14.slots);
    // @ts-ignore
    [];
    let __VLS_19;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "ghost", tone: "neutral", 'aria-disabled': (used.value < 5 ? 'true' : undefined),
    }));
    const __VLS_21 = __VLS_20({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "ghost",
        tone: "neutral",
        'aria-disabled': (used.value < 5 ? 'true' : undefined),
    }, ...__VLS_functionalComponentArgsRest(__VLS_20));
    let __VLS_24;
    const __VLS_25 = {
        /** @type {typeof __VLS_24.click} */
        onClick: (remove),
    };
    void __VLS_25;
    var __VLS_22;
    var __VLS_23;
    const { default: __VLS_26 } = __VLS_nonNull(__VLS_22.slots);
    // @ts-ignore
    [used,];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
