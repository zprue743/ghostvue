import { ref } from 'vue';
import { GhostBadge, GhostButton, GhostCard, GhostTooltip, GhostTooltipContent, GhostTooltipProvider, GhostTooltipTrigger, } from '@ghostvue/themes';
const statusMessage = ref('Hover or Tab to a control for details. Press Escape to hide a tip.');
function triggerAction(message) {
    statusMessage.value = message;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "deploy-metrics" },
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "deploy-metrics" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['deploy-metrics']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "deploy-metrics__header" },
        });
        /** @type {__VLS_StyleScopedClasses['deploy-metrics__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "deploy-metrics__title-group" },
        });
        /** @type {__VLS_StyleScopedClasses['deploy-metrics__title-group']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "deploy-metrics__title" },
        });
        /** @type {__VLS_StyleScopedClasses['deploy-metrics__title']} */ ;
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            tone: "accent", variant: "soft",
        }));
        const __VLS_9 = __VLS_8({
            tone: "accent",
            variant: "soft",
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        let __VLS_13;
        /** @ts-ignore @type { | typeof GhostTooltipProvider | typeof GhostTooltipProvider} */
        GhostTooltipProvider;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
            // @ts-ignore
            delayDuration: (300), skipDelayDuration: (250),
        }));
        const __VLS_15 = __VLS_14({
            delayDuration: (300),
            skipDelayDuration: (250),
        }, ...__VLS_functionalComponentArgsRest(__VLS_14));
        var __VLS_16;
        const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "deploy-metrics__actions" },
        });
        /** @type {__VLS_StyleScopedClasses['deploy-metrics__actions']} */ ;
        let __VLS_19;
        /** @ts-ignore @type { | typeof GhostTooltip | typeof GhostTooltip} */
        GhostTooltip;
        // @ts-ignore
        const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
        // @ts-ignore
        }));
        const __VLS_21 = __VLS_20({}, ...__VLS_functionalComponentArgsRest(__VLS_20));
        var __VLS_22;
        const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
        let __VLS_25;
        /** @ts-ignore @type { | typeof GhostTooltipTrigger | typeof GhostTooltipTrigger} */
        GhostTooltipTrigger;
        // @ts-ignore
        const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
            // @ts-ignore
            ...{ 'onClick': {} }, as: (__VLS_unwrap(GhostButton, {})), variant: "outline", tone: "neutral", size: "sm",
        }));
        const __VLS_27 = __VLS_26({
            ...{ 'onClick': {} },
            as: (__VLS_unwrap(GhostButton, {})),
            variant: "outline",
            tone: "neutral",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_26));
        let __VLS_30;
        const __VLS_31 = {
            /** @type {typeof __VLS_30.click} */
            onClick: (...[$event]) => {
                void $event;
                return (triggerAction('Copied commit SHA 8c41f2a.'));
                // @ts-ignore
                [GhostButton,];
            },
        };
        void __VLS_31;
        var __VLS_28;
        var __VLS_29;
        const { default: __VLS_32 } = __VLS_nonNull(__VLS_28.slots);
        // @ts-ignore
        [];
        let __VLS_33;
        /** @ts-ignore @type { | typeof GhostTooltipContent | typeof GhostTooltipContent} */
        GhostTooltipContent;
        // @ts-ignore
        const __VLS_34 = __VLS_asFunctionalComponent1(__VLS_33, new __VLS_33({
            // @ts-ignore
            placement: "top", offset: (8),
        }));
        const __VLS_35 = __VLS_34({
            placement: "top",
            offset: (8),
        }, ...__VLS_functionalComponentArgsRest(__VLS_34));
        var __VLS_36;
        const { default: __VLS_38 } = __VLS_nonNull(__VLS_36.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        let __VLS_39;
        /** @ts-ignore @type { | typeof GhostTooltip | typeof GhostTooltip} */
        GhostTooltip;
        // @ts-ignore
        const __VLS_40 = __VLS_asFunctionalComponent1(__VLS_39, new __VLS_39({
        // @ts-ignore
        }));
        const __VLS_41 = __VLS_40({}, ...__VLS_functionalComponentArgsRest(__VLS_40));
        var __VLS_42;
        const { default: __VLS_44 } = __VLS_nonNull(__VLS_42.slots);
        let __VLS_45;
        /** @ts-ignore @type { | typeof GhostTooltipTrigger | typeof GhostTooltipTrigger} */
        GhostTooltipTrigger;
        // @ts-ignore
        const __VLS_46 = __VLS_asFunctionalComponent1(__VLS_45, new __VLS_45({
            // @ts-ignore
            ...{ 'onClick': {} }, as: (__VLS_unwrap(GhostButton, {})), variant: "outline", tone: "neutral", size: "sm",
        }));
        const __VLS_47 = __VLS_46({
            ...{ 'onClick': {} },
            as: (__VLS_unwrap(GhostButton, {})),
            variant: "outline",
            tone: "neutral",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_46));
        let __VLS_50;
        const __VLS_51 = {
            /** @type {typeof __VLS_50.click} */
            onClick: (...[$event]) => {
                void $event;
                return (triggerAction('Triggered incremental rebuild.'));
                // @ts-ignore
                [GhostButton,];
            },
        };
        void __VLS_51;
        var __VLS_48;
        var __VLS_49;
        const { default: __VLS_52 } = __VLS_nonNull(__VLS_48.slots);
        // @ts-ignore
        [];
        let __VLS_53;
        /** @ts-ignore @type { | typeof GhostTooltipContent | typeof GhostTooltipContent} */
        GhostTooltipContent;
        // @ts-ignore
        const __VLS_54 = __VLS_asFunctionalComponent1(__VLS_53, new __VLS_53({
            // @ts-ignore
            placement: "top", offset: (8),
        }));
        const __VLS_55 = __VLS_54({
            placement: "top",
            offset: (8),
        }, ...__VLS_functionalComponentArgsRest(__VLS_54));
        var __VLS_56;
        const { default: __VLS_58 } = __VLS_nonNull(__VLS_56.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "deploy-metrics__row" },
    });
    /** @type {__VLS_StyleScopedClasses['deploy-metrics__row']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "deploy-metrics__metric" },
    });
    /** @type {__VLS_StyleScopedClasses['deploy-metrics__metric']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "deploy-metrics__label" },
    });
    /** @type {__VLS_StyleScopedClasses['deploy-metrics__label']} */ ;
    let __VLS_59;
    /** @ts-ignore @type { | typeof GhostTooltip | typeof GhostTooltip} */
    GhostTooltip;
    // @ts-ignore
    const __VLS_60 = __VLS_asFunctionalComponent1(__VLS_59, new __VLS_59({
    // @ts-ignore
    }));
    const __VLS_61 = __VLS_60({}, ...__VLS_functionalComponentArgsRest(__VLS_60));
    var __VLS_62;
    const { default: __VLS_64 } = __VLS_nonNull(__VLS_62.slots);
    let __VLS_65;
    /** @ts-ignore @type { | typeof GhostTooltipTrigger | typeof GhostTooltipTrigger} */
    GhostTooltipTrigger;
    // @ts-ignore
    const __VLS_66 = __VLS_asFunctionalComponent1(__VLS_65, new __VLS_65({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})), variant: "ghost", tone: "neutral", size: "sm", 'aria-label': "Explain Latency p95",
    }));
    const __VLS_67 = __VLS_66({
        as: (__VLS_unwrap(GhostButton, {})),
        variant: "ghost",
        tone: "neutral",
        size: "sm",
        'aria-label': "Explain Latency p95",
    }, ...__VLS_functionalComponentArgsRest(__VLS_66));
    var __VLS_68;
    const { default: __VLS_70 } = __VLS_nonNull(__VLS_68.slots);
    // @ts-ignore
    [GhostButton,];
    let __VLS_71;
    /** @ts-ignore @type { | typeof GhostTooltipContent | typeof GhostTooltipContent} */
    GhostTooltipContent;
    // @ts-ignore
    const __VLS_72 = __VLS_asFunctionalComponent1(__VLS_71, new __VLS_71({
        // @ts-ignore
        placement: "bottom", offset: (8),
    }));
    const __VLS_73 = __VLS_72({
        placement: "bottom",
        offset: (8),
    }, ...__VLS_functionalComponentArgsRest(__VLS_72));
    var __VLS_74;
    const { default: __VLS_76 } = __VLS_nonNull(__VLS_74.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "deploy-metrics__value" },
    });
    /** @type {__VLS_StyleScopedClasses['deploy-metrics__value']} */ ;
    {
        const { footer: __VLS_77 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "deploy-metrics__status" },
            role: "status",
            'aria-live': "polite",
        });
        /** @type {__VLS_StyleScopedClasses['deploy-metrics__status']} */ ;
        (__VLS_unwrap(statusMessage, {}));
        // @ts-ignore
        [statusMessage,];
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
