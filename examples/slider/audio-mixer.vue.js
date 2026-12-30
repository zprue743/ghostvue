import { computed, ref } from 'vue';
import { GhostButton, GhostCard, GhostSlider } from '@ghostvue/themes';
const masterGain = ref(72);
const bandRange = ref([250, 1400]);
const limiter = ref(90);
const status = ref('');
const rangeLabel = computed(() => `${String(bandRange.value[0])} Hz – ${String(bandRange.value[1])} Hz`);
function resetMixer() {
    masterGain.value = 72;
    bandRange.value = [250, 1400];
    status.value = 'Audio levels reset to defaults.';
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(status, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['mixer']} */ ;
    /** @type {__VLS_StyleScopedClasses['mixer__actions']} */ ;
    /** @type {__VLS_StyleScopedClasses['mixer__status']} */ ;
    /** @type {__VLS_StyleScopedClasses['mixer']} */ ;
    /** @type {__VLS_StyleScopedClasses['mixer__action']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ...{ class: "mixer" },
        'aria-labelledby': "mixer-title",
    });
    /** @type {__VLS_StyleScopedClasses['mixer']} */ ;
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
            ...{ class: "mixer__header" },
        });
        /** @type {__VLS_StyleScopedClasses['mixer__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "mixer-title",
            ...{ class: "mixer__title" },
        });
        /** @type {__VLS_StyleScopedClasses['mixer__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "mixer__lead" },
        });
        /** @type {__VLS_StyleScopedClasses['mixer__lead']} */ ;
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "mixer__controls" },
    });
    /** @type {__VLS_StyleScopedClasses['mixer__controls']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "mixer__row" },
    });
    /** @type {__VLS_StyleScopedClasses['mixer__row']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "mixer__row-head" },
    });
    /** @type {__VLS_StyleScopedClasses['mixer__row-head']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: "mixer-gain-label",
        ...{ class: "mixer__label" },
    });
    /** @type {__VLS_StyleScopedClasses['mixer__label']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "mixer__value" },
    });
    /** @type {__VLS_StyleScopedClasses['mixer__value']} */ ;
    (__VLS_unwrap(masterGain, {}));
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostSlider} */
    GhostSlider;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        ...{ 'onUpdate:modelValue': {} }, modelValue: (__VLS_unwrap(masterGain, {})), min: (0), max: (100), step: (1), 'aria-labelledby': "mixer-gain-label", ...{ style: ({ inlineSize: '100%' }) }, valueText: (`${__VLS_unwrap(masterGain, {})} percent`),
    }));
    const __VLS_9 = __VLS_8({
        ...{ 'onUpdate:modelValue': {} },
        modelValue: (__VLS_unwrap(masterGain, {})),
        min: (0),
        max: (100),
        step: (1),
        'aria-labelledby': "mixer-gain-label",
        ...{ style: ({ inlineSize: '100%' }) },
        valueText: (`${__VLS_unwrap(masterGain, {})} percent`),
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    let __VLS_12;
    const __VLS_13 = {
        /** @type {typeof __VLS_12.'update:modelValue'} */
        'onUpdate:modelValue': (...[$event]) => {
            void $event;
            return (status.value = '');
            // @ts-ignore
            [masterGain, masterGain, masterGain, status,];
        },
    };
    void __VLS_13;
    var __VLS_10;
    var __VLS_11;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "mixer__row" },
    });
    /** @type {__VLS_StyleScopedClasses['mixer__row']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "mixer__row-head" },
    });
    /** @type {__VLS_StyleScopedClasses['mixer__row-head']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: "mixer-band-label",
        ...{ class: "mixer__label" },
    });
    /** @type {__VLS_StyleScopedClasses['mixer__label']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "mixer__value" },
    });
    /** @type {__VLS_StyleScopedClasses['mixer__value']} */ ;
    (__VLS_unwrap(rangeLabel, {}));
    let __VLS_14;
    /** @ts-ignore @type { | typeof GhostSlider} */
    GhostSlider;
    // @ts-ignore
    const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
        // @ts-ignore
        ...{ 'onUpdate:modelValue': {} }, modelValue: (__VLS_unwrap(bandRange, {})), range: true, min: (100), max: (2000), step: (50), 'aria-labelledby': "mixer-band-label", ...{ style: ({ inlineSize: '100%' }) },
    }));
    const __VLS_16 = __VLS_15({
        ...{ 'onUpdate:modelValue': {} },
        modelValue: (__VLS_unwrap(bandRange, {})),
        range: true,
        min: (100),
        max: (2000),
        step: (50),
        'aria-labelledby': "mixer-band-label",
        ...{ style: ({ inlineSize: '100%' }) },
    }, ...__VLS_functionalComponentArgsRest(__VLS_15));
    let __VLS_19;
    const __VLS_20 = {
        /** @type {typeof __VLS_19.'update:modelValue'} */
        'onUpdate:modelValue': (...[$event]) => {
            void $event;
            return (status.value = '');
            // @ts-ignore
            [status, rangeLabel, bandRange,];
        },
    };
    void __VLS_20;
    var __VLS_17;
    var __VLS_18;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "mixer__row" },
    });
    /** @type {__VLS_StyleScopedClasses['mixer__row']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "mixer__row-head" },
    });
    /** @type {__VLS_StyleScopedClasses['mixer__row-head']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: "mixer-limiter-label",
        ...{ class: "mixer__label" },
    });
    /** @type {__VLS_StyleScopedClasses['mixer__label']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "mixer__value" },
    });
    /** @type {__VLS_StyleScopedClasses['mixer__value']} */ ;
    (__VLS_unwrap(limiter, {}));
    let __VLS_21;
    /** @ts-ignore @type { | typeof GhostSlider} */
    GhostSlider;
    // @ts-ignore
    const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
        // @ts-ignore
        modelValue: (__VLS_unwrap(limiter, {})), disabled: true, min: (0), max: (100), tone: "neutral", 'aria-labelledby': "mixer-limiter-label", ...{ style: ({ inlineSize: '100%' }) }, valueText: (`${__VLS_unwrap(limiter, {})} percent`),
    }));
    const __VLS_23 = __VLS_22({
        modelValue: (__VLS_unwrap(limiter, {})),
        disabled: true,
        min: (0),
        max: (100),
        tone: "neutral",
        'aria-labelledby': "mixer-limiter-label",
        ...{ style: ({ inlineSize: '100%' }) },
        valueText: (`${__VLS_unwrap(limiter, {})} percent`),
    }, ...__VLS_functionalComponentArgsRest(__VLS_22));
    {
        const { footer: __VLS_26 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "mixer__actions" },
        });
        /** @type {__VLS_StyleScopedClasses['mixer__actions']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "mixer__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['mixer__status']} */ ;
        (status.value);
        let __VLS_27;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_28 = __VLS_asFunctionalComponent1(__VLS_27, new __VLS_27({
            // @ts-ignore
            ...{ 'onClick': {} }, type: "button", variant: "ghost", tone: "neutral", ...{ class: "mixer__action" },
        }));
        const __VLS_29 = __VLS_28({
            ...{ 'onClick': {} },
            type: "button",
            variant: "ghost",
            tone: "neutral",
            ...{ class: "mixer__action" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_28));
        let __VLS_32;
        const __VLS_33 = {
            /** @type {typeof __VLS_32.click} */
            onClick: (resetMixer),
        };
        void __VLS_33;
        /** @type {__VLS_StyleScopedClasses['mixer__action']} */ ;
        var __VLS_30;
        var __VLS_31;
        const { default: __VLS_34 } = __VLS_nonNull(__VLS_30.slots);
        // @ts-ignore
        [status, limiter, limiter, limiter,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
