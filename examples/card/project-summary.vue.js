import { ref } from 'vue';
import { GhostAvatar, GhostBadge, GhostButton, GhostCard, GhostLink, } from '@ghostvue/themes';
// Deploy acts in place, so the card root stays a static article and each
// footer control keeps its own tab stop.
const nextDeploy = ref(49);
const deployStatus = ref('');
function deploy() {
    deployStatus.value = `Deploy #${String(nextDeploy.value)} queued for us-west-2.`;
    nextDeploy.value += 1;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['card-showcase__status']} */ ;
    /** @type {__VLS_StyleScopedClasses['card-showcase']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "card-showcase-frame" },
    });
    /** @type {__VLS_StyleScopedClasses['card-showcase-frame']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "card-showcase" },
    });
    /** @type {__VLS_StyleScopedClasses['card-showcase']} */ ;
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
            ...{ class: "card-showcase__header" },
        });
        /** @type {__VLS_StyleScopedClasses['card-showcase__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "card-showcase__identity" },
        });
        /** @type {__VLS_StyleScopedClasses['card-showcase__identity']} */ ;
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostAvatar} */
        GhostAvatar;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            name: "Northwind Web", size: "sm",
        }));
        const __VLS_9 = __VLS_8({
            name: "Northwind Web",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "card-showcase__titles" },
        });
        /** @type {__VLS_StyleScopedClasses['card-showcase__titles']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "card-showcase__title" },
        });
        /** @type {__VLS_StyleScopedClasses['card-showcase__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "card-showcase__subtitle" },
        });
        /** @type {__VLS_StyleScopedClasses['card-showcase__subtitle']} */ ;
        let __VLS_12;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
            // @ts-ignore
            tone: "success", variant: "soft", size: "sm",
        }));
        const __VLS_14 = __VLS_13({
            tone: "success",
            variant: "soft",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_13));
        var __VLS_15;
        const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "card-showcase__body" },
    });
    /** @type {__VLS_StyleScopedClasses['card-showcase__body']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        role: "status",
        ...{ class: "card-showcase__status" },
    });
    /** @type {__VLS_StyleScopedClasses['card-showcase__status']} */ ;
    (__VLS_unwrap(deployStatus, {}));
    {
        const { footer: __VLS_18 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "card-showcase__footer" },
        });
        /** @type {__VLS_StyleScopedClasses['card-showcase__footer']} */ ;
        let __VLS_19;
        /** @ts-ignore @type { | typeof GhostLink | typeof GhostLink} */
        GhostLink;
        // @ts-ignore
        const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
            // @ts-ignore
            href: "#northwind-web-logs", appearance: "button", size: "sm", variant: "outline", tone: "neutral",
        }));
        const __VLS_21 = __VLS_20({
            href: "#northwind-web-logs",
            appearance: "button",
            size: "sm",
            variant: "outline",
            tone: "neutral",
        }, ...__VLS_functionalComponentArgsRest(__VLS_20));
        var __VLS_22;
        const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
        // @ts-ignore
        [deployStatus,];
        let __VLS_25;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm",
        }));
        const __VLS_27 = __VLS_26({
            ...{ 'onClick': {} },
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_26));
        let __VLS_30;
        const __VLS_31 = {
            /** @type {typeof __VLS_30.click} */
            onClick: (deploy),
        };
        void __VLS_31;
        var __VLS_28;
        var __VLS_29;
        const { default: __VLS_32 } = __VLS_nonNull(__VLS_28.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    let __VLS_33;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_34 = __VLS_asFunctionalComponent1(__VLS_33, new __VLS_33({
        // @ts-ignore
        as: "a", href: "#deployment-guide", interactive: "spotlight",
    }));
    const __VLS_35 = __VLS_34({
        as: "a",
        href: "#deployment-guide",
        interactive: "spotlight",
    }, ...__VLS_functionalComponentArgsRest(__VLS_34));
    var __VLS_36;
    const { default: __VLS_38 } = __VLS_nonNull(__VLS_36.slots);
    {
        const { header: __VLS_39 } = __VLS_nonNull(__VLS_36.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "card-showcase__header" },
        });
        /** @type {__VLS_StyleScopedClasses['card-showcase__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "card-showcase__title" },
        });
        /** @type {__VLS_StyleScopedClasses['card-showcase__title']} */ ;
        let __VLS_40;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_41 = __VLS_asFunctionalComponent1(__VLS_40, new __VLS_40({
            // @ts-ignore
            tone: "neutral", variant: "outline", size: "sm",
        }));
        const __VLS_42 = __VLS_41({
            tone: "neutral",
            variant: "outline",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_41));
        var __VLS_43;
        const { default: __VLS_45 } = __VLS_nonNull(__VLS_43.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "card-showcase__body" },
    });
    /** @type {__VLS_StyleScopedClasses['card-showcase__body']} */ ;
    {
        const { footer: __VLS_46 } = __VLS_nonNull(__VLS_36.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "card-showcase__link-hint" },
        });
        /** @type {__VLS_StyleScopedClasses['card-showcase__link-hint']} */ ;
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
