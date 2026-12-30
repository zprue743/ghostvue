import { ref } from 'vue';
import { GhostAccordion, GhostAccordionContent, GhostAccordionItem, GhostAccordionTrigger, GhostBadge, GhostButton, } from '@ghostvue/themes';
const openSections = ref(['rollbacks']);
function expandAll() {
    openSections.value = ['rollbacks', 'regions', 'retention'];
}
function collapseAll() {
    openSections.value = [];
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['faq-showcase__header']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "faq-showcase" },
    });
    /** @type {__VLS_StyleScopedClasses['faq-showcase']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "faq-showcase__header" },
    });
    /** @type {__VLS_StyleScopedClasses['faq-showcase__header']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "faq-showcase__heading" },
    });
    /** @type {__VLS_StyleScopedClasses['faq-showcase__heading']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "faq-showcase__title-row" },
    });
    /** @type {__VLS_StyleScopedClasses['faq-showcase__title-row']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "faq-showcase__title" },
    });
    /** @type {__VLS_StyleScopedClasses['faq-showcase__title']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
    GhostBadge;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        tone: "neutral", variant: "outline", size: "sm",
    }));
    const __VLS_2 = __VLS_1({
        tone: "neutral",
        variant: "outline",
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "faq-showcase__subtitle" },
    });
    /** @type {__VLS_StyleScopedClasses['faq-showcase__subtitle']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "faq-showcase__controls" },
    });
    /** @type {__VLS_StyleScopedClasses['faq-showcase__controls']} */ ;
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral",
    }));
    const __VLS_8 = __VLS_7({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    let __VLS_11;
    const __VLS_12 = {
        /** @type {typeof __VLS_11.click} */
        onClick: (expandAll),
    };
    void __VLS_12;
    var __VLS_9;
    var __VLS_10;
    const { default: __VLS_13 } = __VLS_nonNull(__VLS_9.slots);
    let __VLS_14;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "ghost", tone: "neutral",
    }));
    const __VLS_16 = __VLS_15({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "ghost",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_15));
    let __VLS_19;
    const __VLS_20 = {
        /** @type {typeof __VLS_19.click} */
        onClick: (collapseAll),
    };
    void __VLS_20;
    var __VLS_17;
    var __VLS_18;
    const { default: __VLS_21 } = __VLS_nonNull(__VLS_17.slots);
    let __VLS_22;
    /** @ts-ignore @type { | typeof GhostAccordion | typeof GhostAccordion} */
    GhostAccordion;
    // @ts-ignore
    const __VLS_23 = __VLS_asFunctionalComponent1(__VLS_22, new __VLS_22({
        // @ts-ignore
        modelValue: (__VLS_unwrap(openSections, {})), type: "multiple", headingLevel: (2), ...{ class: "faq-showcase__accordion" },
    }));
    const __VLS_24 = __VLS_23({
        modelValue: (__VLS_unwrap(openSections, {})),
        type: "multiple",
        headingLevel: (2),
        ...{ class: "faq-showcase__accordion" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_23));
    /** @type {__VLS_StyleScopedClasses['faq-showcase__accordion']} */ ;
    var __VLS_25;
    const { default: __VLS_27 } = __VLS_nonNull(__VLS_25.slots);
    let __VLS_28;
    /** @ts-ignore @type { | typeof GhostAccordionItem | typeof GhostAccordionItem} */
    GhostAccordionItem;
    // @ts-ignore
    const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new __VLS_28({
        // @ts-ignore
        value: "rollbacks",
    }));
    const __VLS_30 = __VLS_29({
        value: "rollbacks",
    }, ...__VLS_functionalComponentArgsRest(__VLS_29));
    var __VLS_31;
    const { default: __VLS_33 } = __VLS_nonNull(__VLS_31.slots);
    let __VLS_34;
    /** @ts-ignore @type { | typeof GhostAccordionTrigger | typeof GhostAccordionTrigger} */
    GhostAccordionTrigger;
    // @ts-ignore
    const __VLS_35 = __VLS_asFunctionalComponent1(__VLS_34, new __VLS_34({
    // @ts-ignore
    }));
    const __VLS_36 = __VLS_35({}, ...__VLS_functionalComponentArgsRest(__VLS_35));
    var __VLS_37;
    const { default: __VLS_39 } = __VLS_nonNull(__VLS_37.slots);
    // @ts-ignore
    [openSections,];
    let __VLS_40;
    /** @ts-ignore @type { | typeof GhostAccordionContent | typeof GhostAccordionContent} */
    GhostAccordionContent;
    // @ts-ignore
    const __VLS_41 = __VLS_asFunctionalComponent1(__VLS_40, new __VLS_40({
    // @ts-ignore
    }));
    const __VLS_42 = __VLS_41({}, ...__VLS_functionalComponentArgsRest(__VLS_41));
    var __VLS_43;
    const { default: __VLS_45 } = __VLS_nonNull(__VLS_43.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "faq-showcase__panel" },
    });
    /** @type {__VLS_StyleScopedClasses['faq-showcase__panel']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "faq-showcase__copy" },
    });
    /** @type {__VLS_StyleScopedClasses['faq-showcase__copy']} */ ;
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_46;
    /** @ts-ignore @type { | typeof GhostAccordionItem | typeof GhostAccordionItem} */
    GhostAccordionItem;
    // @ts-ignore
    const __VLS_47 = __VLS_asFunctionalComponent1(__VLS_46, new __VLS_46({
        // @ts-ignore
        value: "regions",
    }));
    const __VLS_48 = __VLS_47({
        value: "regions",
    }, ...__VLS_functionalComponentArgsRest(__VLS_47));
    var __VLS_49;
    const { default: __VLS_51 } = __VLS_nonNull(__VLS_49.slots);
    let __VLS_52;
    /** @ts-ignore @type { | typeof GhostAccordionTrigger | typeof GhostAccordionTrigger} */
    GhostAccordionTrigger;
    // @ts-ignore
    const __VLS_53 = __VLS_asFunctionalComponent1(__VLS_52, new __VLS_52({
    // @ts-ignore
    }));
    const __VLS_54 = __VLS_53({}, ...__VLS_functionalComponentArgsRest(__VLS_53));
    var __VLS_55;
    const { default: __VLS_57 } = __VLS_nonNull(__VLS_55.slots);
    // @ts-ignore
    [];
    let __VLS_58;
    /** @ts-ignore @type { | typeof GhostAccordionContent | typeof GhostAccordionContent} */
    GhostAccordionContent;
    // @ts-ignore
    const __VLS_59 = __VLS_asFunctionalComponent1(__VLS_58, new __VLS_58({
    // @ts-ignore
    }));
    const __VLS_60 = __VLS_59({}, ...__VLS_functionalComponentArgsRest(__VLS_59));
    var __VLS_61;
    const { default: __VLS_63 } = __VLS_nonNull(__VLS_61.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "faq-showcase__panel" },
    });
    /** @type {__VLS_StyleScopedClasses['faq-showcase__panel']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "faq-showcase__copy" },
    });
    /** @type {__VLS_StyleScopedClasses['faq-showcase__copy']} */ ;
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_64;
    /** @ts-ignore @type { | typeof GhostAccordionItem | typeof GhostAccordionItem} */
    GhostAccordionItem;
    // @ts-ignore
    const __VLS_65 = __VLS_asFunctionalComponent1(__VLS_64, new __VLS_64({
        // @ts-ignore
        value: "retention",
    }));
    const __VLS_66 = __VLS_65({
        value: "retention",
    }, ...__VLS_functionalComponentArgsRest(__VLS_65));
    var __VLS_67;
    const { default: __VLS_69 } = __VLS_nonNull(__VLS_67.slots);
    let __VLS_70;
    /** @ts-ignore @type { | typeof GhostAccordionTrigger | typeof GhostAccordionTrigger} */
    GhostAccordionTrigger;
    // @ts-ignore
    const __VLS_71 = __VLS_asFunctionalComponent1(__VLS_70, new __VLS_70({
    // @ts-ignore
    }));
    const __VLS_72 = __VLS_71({}, ...__VLS_functionalComponentArgsRest(__VLS_71));
    var __VLS_73;
    const { default: __VLS_75 } = __VLS_nonNull(__VLS_73.slots);
    // @ts-ignore
    [];
    let __VLS_76;
    /** @ts-ignore @type { | typeof GhostAccordionContent | typeof GhostAccordionContent} */
    GhostAccordionContent;
    // @ts-ignore
    const __VLS_77 = __VLS_asFunctionalComponent1(__VLS_76, new __VLS_76({
    // @ts-ignore
    }));
    const __VLS_78 = __VLS_77({}, ...__VLS_functionalComponentArgsRest(__VLS_77));
    var __VLS_79;
    const { default: __VLS_81 } = __VLS_nonNull(__VLS_79.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "faq-showcase__panel" },
    });
    /** @type {__VLS_StyleScopedClasses['faq-showcase__panel']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "faq-showcase__copy" },
    });
    /** @type {__VLS_StyleScopedClasses['faq-showcase__copy']} */ ;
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
