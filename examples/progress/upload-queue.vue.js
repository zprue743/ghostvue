import { ref } from 'vue';
import { GhostBadge, GhostButton, GhostCard, GhostProgress, } from '@ghostvue/themes';
const bundlePercent = ref(65);
function advanceBundle() {
    bundlePercent.value = Math.min(100, bundlePercent.value + 15);
}
function resetQueue() {
    bundlePercent.value = 65;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(bundlePercent, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['upload-queue__header']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "upload-queue" },
    });
    /** @type {__VLS_StyleScopedClasses['upload-queue']} */ ;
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
            ...{ class: "upload-queue__header" },
        });
        /** @type {__VLS_StyleScopedClasses['upload-queue__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "upload-queue__title-group" },
        });
        /** @type {__VLS_StyleScopedClasses['upload-queue__title-group']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "upload-queue__title" },
        });
        /** @type {__VLS_StyleScopedClasses['upload-queue__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "upload-queue__subtitle" },
        });
        /** @type {__VLS_StyleScopedClasses['upload-queue__subtitle']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "upload-queue__actions" },
        });
        /** @type {__VLS_StyleScopedClasses['upload-queue__actions']} */ ;
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral", 'aria-disabled': (bundlePercent.value >= 100 ? 'true' : undefined),
        }));
        const __VLS_9 = __VLS_8({
            ...{ 'onClick': {} },
            size: "sm",
            variant: "outline",
            tone: "neutral",
            'aria-disabled': (bundlePercent.value >= 100 ? 'true' : undefined),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        let __VLS_12;
        const __VLS_13 = {
            /** @type {typeof __VLS_12.click} */
            onClick: (advanceBundle),
        };
        void __VLS_13;
        var __VLS_10;
        var __VLS_11;
        const { default: __VLS_14 } = __VLS_nonNull(__VLS_10.slots);
        // @ts-ignore
        [bundlePercent,];
        let __VLS_15;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_16 = __VLS_asFunctionalComponent1(__VLS_15, new __VLS_15({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", variant: "ghost", tone: "neutral", 'aria-disabled': (bundlePercent.value === 65 ? 'true' : undefined),
        }));
        const __VLS_17 = __VLS_16({
            ...{ 'onClick': {} },
            size: "sm",
            variant: "ghost",
            tone: "neutral",
            'aria-disabled': (bundlePercent.value === 65 ? 'true' : undefined),
        }, ...__VLS_functionalComponentArgsRest(__VLS_16));
        let __VLS_20;
        const __VLS_21 = {
            /** @type {typeof __VLS_20.click} */
            onClick: (resetQueue),
        };
        void __VLS_21;
        var __VLS_18;
        var __VLS_19;
        const { default: __VLS_22 } = __VLS_nonNull(__VLS_18.slots);
        // @ts-ignore
        [bundlePercent,];
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "upload-queue__items" },
    });
    /** @type {__VLS_StyleScopedClasses['upload-queue__items']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "upload-queue__item" },
    });
    /** @type {__VLS_StyleScopedClasses['upload-queue__item']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "upload-queue__row" },
    });
    /** @type {__VLS_StyleScopedClasses['upload-queue__row']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "upload-queue__file" },
    });
    /** @type {__VLS_StyleScopedClasses['upload-queue__file']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "upload-queue__value" },
    });
    /** @type {__VLS_StyleScopedClasses['upload-queue__value']} */ ;
    (bundlePercent.value);
    let __VLS_23;
    /** @ts-ignore @type { | typeof GhostProgress} */
    GhostProgress;
    // @ts-ignore
    const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
        // @ts-ignore
        label: "Uploading tokens-bundle.tar.gz", value: (bundlePercent.value),
    }));
    const __VLS_25 = __VLS_24({
        label: "Uploading tokens-bundle.tar.gz",
        value: (bundlePercent.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_24));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "upload-queue__item" },
    });
    /** @type {__VLS_StyleScopedClasses['upload-queue__item']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "upload-queue__row" },
    });
    /** @type {__VLS_StyleScopedClasses['upload-queue__row']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "upload-queue__file" },
    });
    /** @type {__VLS_StyleScopedClasses['upload-queue__file']} */ ;
    let __VLS_28;
    /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
    GhostBadge;
    // @ts-ignore
    const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new __VLS_28({
        // @ts-ignore
        tone: "neutral", variant: "soft", size: "sm",
    }));
    const __VLS_30 = __VLS_29({
        tone: "neutral",
        variant: "soft",
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_29));
    var __VLS_31;
    const { default: __VLS_33 } = __VLS_nonNull(__VLS_31.slots);
    // @ts-ignore
    [bundlePercent, bundlePercent,];
    let __VLS_34;
    /** @ts-ignore @type { | typeof GhostProgress} */
    GhostProgress;
    // @ts-ignore
    const __VLS_35 = __VLS_asFunctionalComponent1(__VLS_34, new __VLS_34({
        // @ts-ignore
        label: "Uploading visual-baselines.zip", size: "sm", tone: "neutral", value: (70), valueText: "7 of 10 shards",
    }));
    const __VLS_36 = __VLS_35({
        label: "Uploading visual-baselines.zip",
        size: "sm",
        tone: "neutral",
        value: (70),
        valueText: "7 of 10 shards",
    }, ...__VLS_functionalComponentArgsRest(__VLS_35));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "upload-queue__item" },
    });
    /** @type {__VLS_StyleScopedClasses['upload-queue__item']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "upload-queue__row" },
    });
    /** @type {__VLS_StyleScopedClasses['upload-queue__row']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "upload-queue__file" },
    });
    /** @type {__VLS_StyleScopedClasses['upload-queue__file']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "upload-queue__value" },
    });
    /** @type {__VLS_StyleScopedClasses['upload-queue__value']} */ ;
    let __VLS_39;
    /** @ts-ignore @type { | typeof GhostProgress} */
    GhostProgress;
    // @ts-ignore
    const __VLS_40 = __VLS_asFunctionalComponent1(__VLS_39, new __VLS_39({
        // @ts-ignore
        label: "Verifying manifest-signatures.json", size: "sm", tone: "accent",
    }));
    const __VLS_41 = __VLS_40({
        label: "Verifying manifest-signatures.json",
        size: "sm",
        tone: "accent",
    }, ...__VLS_functionalComponentArgsRest(__VLS_40));
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
