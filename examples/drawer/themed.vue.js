import { ref } from 'vue';
import { GhostBadge, GhostButton, GhostCard, GhostDrawer, GhostDrawerClose, GhostDrawerContent, GhostDrawerDescription, GhostDrawerOverlay, GhostDrawerTitle, GhostDrawerTrigger, } from '@ghostvue/themes';
const refunded = ref(false);
const statusText = ref('Order #4182 shipped to Lisbon · €148.00');
function issueRefund() {
    refunded.value = true;
    statusText.value = 'Refund issued for Order #4182 (€148.00).';
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(refunded, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['order-details__row']} */ ;
    /** @type {__VLS_StyleScopedClasses['order-details__row']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "order-card" },
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "order-card" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['order-card']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "order-card__header" },
        });
        /** @type {__VLS_StyleScopedClasses['order-card__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "order-card__heading" },
        });
        /** @type {__VLS_StyleScopedClasses['order-card__heading']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "order-card__title" },
        });
        /** @type {__VLS_StyleScopedClasses['order-card__title']} */ ;
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            tone: (refunded.value ? 'neutral' : 'accent'), variant: "soft",
        }));
        const __VLS_9 = __VLS_8({
            tone: (refunded.value ? 'neutral' : 'accent'),
            variant: "soft",
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        (refunded.value ? 'Refunded' : 'Shipped');
        // @ts-ignore
        [refunded, refunded,];
        let __VLS_13;
        /** @ts-ignore @type { | typeof GhostDrawer | typeof GhostDrawer} */
        GhostDrawer;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        }));
        const __VLS_15 = __VLS_14({}, ...__VLS_functionalComponentArgsRest(__VLS_14));
        var __VLS_16;
        const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
        let __VLS_19;
        /** @ts-ignore @type { | typeof GhostDrawerTrigger | typeof GhostDrawerTrigger} */
        GhostDrawerTrigger;
        // @ts-ignore
        const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
            // @ts-ignore
            as: (__VLS_unwrap(GhostButton, {})), variant: "outline", size: "sm",
        }));
        const __VLS_21 = __VLS_20({
            as: (__VLS_unwrap(GhostButton, {})),
            variant: "outline",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_20));
        var __VLS_22;
        const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
        // @ts-ignore
        [GhostButton,];
        let __VLS_25;
        /** @ts-ignore @type { | typeof GhostDrawerOverlay} */
        GhostDrawerOverlay;
        // @ts-ignore
        const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
        // @ts-ignore
        }));
        const __VLS_27 = __VLS_26({}, ...__VLS_functionalComponentArgsRest(__VLS_26));
        let __VLS_30;
        /** @ts-ignore @type { | typeof GhostDrawerContent | typeof GhostDrawerContent} */
        GhostDrawerContent;
        // @ts-ignore
        const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
        // @ts-ignore
        }));
        const __VLS_32 = __VLS_31({}, ...__VLS_functionalComponentArgsRest(__VLS_31));
        var __VLS_33;
        const { default: __VLS_35 } = __VLS_nonNull(__VLS_33.slots);
        let __VLS_36;
        /** @ts-ignore @type { | typeof GhostDrawerTitle | typeof GhostDrawerTitle} */
        GhostDrawerTitle;
        // @ts-ignore
        const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
        // @ts-ignore
        }));
        const __VLS_38 = __VLS_37({}, ...__VLS_functionalComponentArgsRest(__VLS_37));
        var __VLS_39;
        const { default: __VLS_41 } = __VLS_nonNull(__VLS_39.slots);
        // @ts-ignore
        [];
        let __VLS_42;
        /** @ts-ignore @type { | typeof GhostDrawerDescription | typeof GhostDrawerDescription} */
        GhostDrawerDescription;
        // @ts-ignore
        const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
        // @ts-ignore
        }));
        const __VLS_44 = __VLS_43({}, ...__VLS_functionalComponentArgsRest(__VLS_43));
        var __VLS_45;
        const { default: __VLS_47 } = __VLS_nonNull(__VLS_45.slots);
        // @ts-ignore
        [];
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            'data-part': "body",
            role: "region",
            'aria-label': "Order details",
            tabindex: "0",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.dl, __VLS_intrinsics.dl)({
            ...{ class: "order-details" },
        });
        /** @type {__VLS_StyleScopedClasses['order-details']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "order-details__row" },
        });
        /** @type {__VLS_StyleScopedClasses['order-details__row']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "order-details__row" },
        });
        /** @type {__VLS_StyleScopedClasses['order-details__row']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "order-details__row" },
        });
        /** @type {__VLS_StyleScopedClasses['order-details__row']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "order-details__row" },
        });
        /** @type {__VLS_StyleScopedClasses['order-details__row']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({});
        (refunded.value ? 'Refunded' : 'Shipped');
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            'data-part': "footer",
        });
        let __VLS_48;
        /** @ts-ignore @type { | typeof GhostDrawerClose | typeof GhostDrawerClose} */
        GhostDrawerClose;
        // @ts-ignore
        const __VLS_49 = __VLS_asFunctionalComponent1(__VLS_48, new __VLS_48({
            // @ts-ignore
            as: (__VLS_unwrap(GhostButton, {})), variant: "soft", tone: "neutral", size: "sm",
        }));
        const __VLS_50 = __VLS_49({
            as: (__VLS_unwrap(GhostButton, {})),
            variant: "soft",
            tone: "neutral",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_49));
        var __VLS_51;
        const { default: __VLS_53 } = __VLS_nonNull(__VLS_51.slots);
        // @ts-ignore
        [refunded, GhostButton,];
        let __VLS_54;
        /** @ts-ignore @type { | typeof GhostDrawerClose | typeof GhostDrawerClose} */
        GhostDrawerClose;
        // @ts-ignore
        const __VLS_55 = __VLS_asFunctionalComponent1(__VLS_54, new __VLS_54({
            // @ts-ignore
            ...{ 'onClick': {} }, as: (__VLS_unwrap(GhostButton, {})), size: "sm", disabled: (refunded.value),
        }));
        const __VLS_56 = __VLS_55({
            ...{ 'onClick': {} },
            as: (__VLS_unwrap(GhostButton, {})),
            size: "sm",
            disabled: (refunded.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_55));
        let __VLS_59;
        const __VLS_60 = {
            /** @type {typeof __VLS_59.click} */
            onClick: (issueRefund),
        };
        void __VLS_60;
        var __VLS_57;
        var __VLS_58;
        const { default: __VLS_61 } = __VLS_nonNull(__VLS_57.slots);
        (refunded.value ? 'Refunded' : 'Issue refund');
        // @ts-ignore
        [refunded, refunded, GhostButton,];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "order-card__status" },
        role: "status",
        'aria-live': "polite",
    });
    /** @type {__VLS_StyleScopedClasses['order-card__status']} */ ;
    (__VLS_unwrap(statusText, {}));
    // @ts-ignore
    [statusText,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
