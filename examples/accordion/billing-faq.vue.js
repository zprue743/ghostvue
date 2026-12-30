import { GhostAccordion, GhostAccordionContent, GhostAccordionItem, GhostAccordionTrigger, } from '@ghostvue/themes';
const questions = [
    {
        value: 'charge-date',
        question: 'When is my card charged?',
        answer: 'On the first day of each billing period. The receipt goes to the billing contact on the account.',
    },
    {
        value: 'plan-change',
        question: 'Can I change plans mid-cycle?',
        answer: 'Yes. Upgrades apply at once with a prorated charge; downgrades start with the next billing period.',
    },
    {
        value: 'refunds',
        question: 'How do refunds work?',
        answer: 'Unused seats are credited to the next invoice. Annual plans are refundable within 14 days of renewal.',
    },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['billing-faq__indicator-vertical']} */ ;
    /** @type {__VLS_StyleScopedClasses['billing-faq__indicator-vertical']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "billing-faq" },
    });
    /** @type {__VLS_StyleScopedClasses['billing-faq']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "billing-faq__title" },
    });
    /** @type {__VLS_StyleScopedClasses['billing-faq__title']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostAccordion | typeof GhostAccordion} */
    GhostAccordion;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        type: "single", collapsible: true, headingLevel: (2), defaultValue: "charge-date",
    }));
    const __VLS_2 = __VLS_1({
        type: "single",
        collapsible: true,
        headingLevel: (2),
        defaultValue: "charge-date",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_6 = __VLS_tryAsConstant((__VLS_unwrap(questions, {})));
    for (const [item] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostAccordionItem | typeof GhostAccordionItem} */
        GhostAccordionItem;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            key: (item.value), value: (item.value),
        }));
        const __VLS_9 = __VLS_8({
            key: (item.value),
            value: (item.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        let __VLS_13;
        /** @ts-ignore @type { | typeof GhostAccordionTrigger | typeof GhostAccordionTrigger} */
        GhostAccordionTrigger;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        }));
        const __VLS_15 = __VLS_14({}, ...__VLS_functionalComponentArgsRest(__VLS_14));
        var __VLS_16;
        const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "billing-faq__question" },
        });
        /** @type {__VLS_StyleScopedClasses['billing-faq__question']} */ ;
        (item.question);
        __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
            ...{ class: "billing-faq__indicator" },
            'data-part': "expand-indicator",
            viewBox: "0 0 16 16",
            width: "16",
            height: "16",
            'aria-hidden': "true",
            focusable: "false",
        });
        /** @type {__VLS_StyleScopedClasses['billing-faq__indicator']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            d: "M3 8h10",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            ...{ class: "billing-faq__indicator-vertical" },
            d: "M8 3v10",
        });
        /** @type {__VLS_StyleScopedClasses['billing-faq__indicator-vertical']} */ ;
        // @ts-ignore
        [questions,];
        let __VLS_19;
        /** @ts-ignore @type { | typeof GhostAccordionContent | typeof GhostAccordionContent} */
        GhostAccordionContent;
        // @ts-ignore
        const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
        // @ts-ignore
        }));
        const __VLS_21 = __VLS_20({}, ...__VLS_functionalComponentArgsRest(__VLS_20));
        var __VLS_22;
        const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "billing-faq__answer" },
        });
        /** @type {__VLS_StyleScopedClasses['billing-faq__answer']} */ ;
        (item.answer);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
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
