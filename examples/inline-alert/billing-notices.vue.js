import { nextTick, ref, useTemplateRef } from 'vue';
import { GhostButton, GhostCard, GhostInlineAlert, } from '@ghostvue/themes';
const showQuotaNotice = ref(true);
const status = ref('');
function retryCharge() {
    status.value = 'Payment retry queued.';
}
const dismissButton = useTemplateRef('dismissButton');
const restoreButton = useTemplateRef('restoreButton');
// Dismiss and Restore each unmount the button that was pressed. Move focus to
// the control that replaces it so keyboard users are not dropped on the page.
async function dismissQuota() {
    showQuotaNotice.value = false;
    status.value = 'Usage notice dismissed.';
    await nextTick();
    restoreButton.value?.focus();
}
async function restoreNotices() {
    showQuotaNotice.value = true;
    status.value = 'Notices restored.';
    await nextTick();
    dismissButton.value?.focus();
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(showQuotaNotice, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ...{ class: "notices" },
        'aria-labelledby': "notices-title",
    });
    /** @type {__VLS_StyleScopedClasses['notices']} */ ;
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
            ...{ class: "notices__header" },
        });
        /** @type {__VLS_StyleScopedClasses['notices__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "notices-title",
            ...{ class: "notices__title" },
        });
        /** @type {__VLS_StyleScopedClasses['notices__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "notices__lead" },
        });
        /** @type {__VLS_StyleScopedClasses['notices__lead']} */ ;
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "notices__stack" },
    });
    /** @type {__VLS_StyleScopedClasses['notices__stack']} */ ;
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostInlineAlert | typeof GhostInlineAlert} */
    GhostInlineAlert;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        variant: "solid", tone: "danger",
    }));
    const __VLS_9 = __VLS_8({
        variant: "solid",
        tone: "danger",
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    var __VLS_10;
    const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
    {
        const { title: __VLS_13 } = __VLS_nonNull(__VLS_10.slots);
    }
    {
        const { message: __VLS_14 } = __VLS_nonNull(__VLS_10.slots);
    }
    {
        const { actions: __VLS_15 } = __VLS_nonNull(__VLS_10.slots);
        let __VLS_16;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", variant: "outline",
        }));
        const __VLS_18 = __VLS_17({
            ...{ 'onClick': {} },
            size: "sm",
            variant: "outline",
        }, ...__VLS_functionalComponentArgsRest(__VLS_17));
        let __VLS_21;
        const __VLS_22 = {
            /** @type {typeof __VLS_21.click} */
            onClick: (retryCharge),
        };
        void __VLS_22;
        var __VLS_19;
        var __VLS_20;
        const { default: __VLS_23 } = __VLS_nonNull(__VLS_19.slots);
    }
    let __VLS_24;
    /** @ts-ignore @type { | typeof GhostInlineAlert | typeof GhostInlineAlert} */
    GhostInlineAlert;
    // @ts-ignore
    const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
        // @ts-ignore
        variant: "soft", tone: "accent",
    }));
    const __VLS_26 = __VLS_25({
        variant: "soft",
        tone: "accent",
    }, ...__VLS_functionalComponentArgsRest(__VLS_25));
    var __VLS_27;
    const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
    {
        const { title: __VLS_30 } = __VLS_nonNull(__VLS_27.slots);
    }
    {
        const { message: __VLS_31 } = __VLS_nonNull(__VLS_27.slots);
    }
    if (showQuotaNotice.value) {
        let __VLS_32;
        /** @ts-ignore @type { | typeof GhostInlineAlert | typeof GhostInlineAlert} */
        GhostInlineAlert;
        // @ts-ignore
        const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
            // @ts-ignore
            variant: "outline", tone: "neutral",
        }));
        const __VLS_34 = __VLS_33({
            variant: "outline",
            tone: "neutral",
        }, ...__VLS_functionalComponentArgsRest(__VLS_33));
        var __VLS_35;
        const { default: __VLS_37 } = __VLS_nonNull(__VLS_35.slots);
        {
            const { title: __VLS_38 } = __VLS_nonNull(__VLS_35.slots);
            // @ts-ignore
            [showQuotaNotice,];
        }
        {
            const { message: __VLS_39 } = __VLS_nonNull(__VLS_35.slots);
            // @ts-ignore
            [];
        }
        {
            const { actions: __VLS_40 } = __VLS_nonNull(__VLS_35.slots);
            let __VLS_41;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
                // @ts-ignore
                ...{ 'onClick': {} }, ref: "dismissButton", size: "sm", variant: "ghost", tone: "neutral",
            }));
            const __VLS_43 = __VLS_42({
                ...{ 'onClick': {} },
                ref: "dismissButton",
                size: "sm",
                variant: "ghost",
                tone: "neutral",
            }, ...__VLS_functionalComponentArgsRest(__VLS_42));
            let __VLS_46;
            const __VLS_47 = {
                /** @type {typeof __VLS_46.click} */
                onClick: (dismissQuota),
            };
            void __VLS_47;
            var __VLS_44;
            var __VLS_45;
            const { default: __VLS_48 } = __VLS_nonNull(__VLS_44.slots);
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
    }
    {
        const { footer: __VLS_49 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "notices__footer" },
        });
        /** @type {__VLS_StyleScopedClasses['notices__footer']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "notices__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['notices__status']} */ ;
        (__VLS_unwrap(status, {}));
        if (!showQuotaNotice.value) {
            let __VLS_50;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_51 = __VLS_asFunctionalComponent1(__VLS_50, new __VLS_50({
                // @ts-ignore
                ...{ 'onClick': {} }, ref: "restoreButton", size: "sm", variant: "ghost", tone: "neutral",
            }));
            const __VLS_52 = __VLS_51({
                ...{ 'onClick': {} },
                ref: "restoreButton",
                size: "sm",
                variant: "ghost",
                tone: "neutral",
            }, ...__VLS_functionalComponentArgsRest(__VLS_51));
            let __VLS_55;
            const __VLS_56 = {
                /** @type {typeof __VLS_55.click} */
                onClick: (restoreNotices),
            };
            void __VLS_56;
            var __VLS_53;
            var __VLS_54;
            const { default: __VLS_57 } = __VLS_nonNull(__VLS_53.slots);
            // @ts-ignore
            [showQuotaNotice, status,];
        }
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
