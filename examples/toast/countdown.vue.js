import { defineComponent } from 'vue';
import { GhostButton, GhostToast, GhostToastAction, GhostToastClose, GhostToastDescription, GhostToastProvider, GhostToastTitle, GhostToastViewport, useGhostToast, } from '@ghostvue/themes';
// In an app, any component under GhostToastProvider calls useGhostToast().
// This renderless child only hands that API to the template below.
const ToastApi = defineComponent({
    slots: Object,
    setup(_props, { slots }) {
        const api = useGhostToast();
        return () => slots.default(api);
    },
});
const SEND_TOAST_ID = 'send-status';
function send({ dismiss, toast }) {
    toast({
        id: SEND_TOAST_ID,
        title: 'Message sent',
        description: 'You can take it back until the bar runs out.',
        action: {
            label: 'Undo',
            onClick: () => {
                dismiss(SEND_TOAST_ID);
            },
        },
        duration: 8000,
    });
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostToastProvider | typeof GhostToastProvider} */
    GhostToastProvider;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        label: "Message status", swipeToDismiss: true,
    }));
    const __VLS_2 = __VLS_1({
        label: "Message status",
        swipeToDismiss: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "toast-countdown" },
    });
    /** @type {__VLS_StyleScopedClasses['toast-countdown']} */ ;
    let __VLS_6;
    /** @ts-ignore @type { | typeof ToastApi | typeof ToastApi} */
    ToastApi;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
    // @ts-ignore
    }));
    const __VLS_8 = __VLS_7({}, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    {
        const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
        const [api] = __VLS_vSlot(__VLS_nonNull(__VLS_11));
        let __VLS_12;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
            // @ts-ignore
            ...{ 'onClick': {} }, variant: "outline",
        }));
        const __VLS_14 = __VLS_13({
            ...{ 'onClick': {} },
            variant: "outline",
        }, ...__VLS_functionalComponentArgsRest(__VLS_13));
        let __VLS_17;
        const __VLS_18 = {
            /** @type {typeof __VLS_17.click} */
            onClick: (...[$event]) => {
                void $event;
                return (send(api));
            },
        };
        void __VLS_18;
        var __VLS_15;
        var __VLS_16;
        const { default: __VLS_19 } = __VLS_nonNull(__VLS_15.slots);
    }
    let __VLS_20;
    /** @ts-ignore @type { | typeof GhostToastViewport | typeof GhostToastViewport} */
    GhostToastViewport;
    // @ts-ignore
    const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
        // @ts-ignore
        portal: (false),
    }));
    const __VLS_22 = __VLS_21({
        portal: (false),
    }, ...__VLS_functionalComponentArgsRest(__VLS_21));
    var __VLS_23;
    const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
    {
        const { toast: __VLS_26 } = __VLS_nonNull(__VLS_23.slots);
        const [{ toast }] = __VLS_vSlot(__VLS_nonNull(__VLS_26));
        let __VLS_27;
        /** @ts-ignore @type { | typeof GhostToast | typeof GhostToast} */
        GhostToast;
        // @ts-ignore
        const __VLS_28 = __VLS_asFunctionalComponent1(__VLS_27, new __VLS_27({
            // @ts-ignore
            toast: (toast), ...{ class: "toast-countdown__toast" },
        }));
        const __VLS_29 = __VLS_28({
            toast: (toast),
            ...{ class: "toast-countdown__toast" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_28));
        /** @type {__VLS_StyleScopedClasses['toast-countdown__toast']} */ ;
        var __VLS_30;
        const { default: __VLS_32 } = __VLS_nonNull(__VLS_30.slots);
        let __VLS_33;
        /** @ts-ignore @type { | typeof GhostToastTitle | typeof GhostToastTitle} */
        GhostToastTitle;
        // @ts-ignore
        const __VLS_34 = __VLS_asFunctionalComponent1(__VLS_33, new __VLS_33({
        // @ts-ignore
        }));
        const __VLS_35 = __VLS_34({}, ...__VLS_functionalComponentArgsRest(__VLS_34));
        var __VLS_36;
        const { default: __VLS_38 } = __VLS_nonNull(__VLS_36.slots);
        (toast.title);
        if (toast.description) {
            let __VLS_39;
            /** @ts-ignore @type { | typeof GhostToastDescription | typeof GhostToastDescription} */
            GhostToastDescription;
            // @ts-ignore
            const __VLS_40 = __VLS_asFunctionalComponent1(__VLS_39, new __VLS_39({
            // @ts-ignore
            }));
            const __VLS_41 = __VLS_40({}, ...__VLS_functionalComponentArgsRest(__VLS_40));
            var __VLS_42;
            const { default: __VLS_44 } = __VLS_nonNull(__VLS_42.slots);
            (toast.description);
        }
        if (toast.action) {
            let __VLS_45;
            /** @ts-ignore @type { | typeof GhostToastAction | typeof GhostToastAction} */
            GhostToastAction;
            // @ts-ignore
            const __VLS_46 = __VLS_asFunctionalComponent1(__VLS_45, new __VLS_45({
            // @ts-ignore
            }));
            const __VLS_47 = __VLS_46({}, ...__VLS_functionalComponentArgsRest(__VLS_46));
            var __VLS_48;
            const { default: __VLS_50 } = __VLS_nonNull(__VLS_48.slots);
            (toast.action.label);
        }
        let __VLS_51;
        /** @ts-ignore @type { | typeof GhostToastClose | typeof GhostToastClose} */
        GhostToastClose;
        // @ts-ignore
        const __VLS_52 = __VLS_asFunctionalComponent1(__VLS_51, new __VLS_51({
            // @ts-ignore
            'aria-label': "Dismiss",
        }));
        const __VLS_53 = __VLS_52({
            'aria-label': "Dismiss",
        }, ...__VLS_functionalComponentArgsRest(__VLS_52));
        var __VLS_54;
        const { default: __VLS_56 } = __VLS_nonNull(__VLS_54.slots);
        if (toast.duration !== null && toast.remainingMs !== null) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
                key: (`${toast.duration}:${toast.remainingMs}`),
                ...{ class: "toast-countdown__bar" },
                'aria-hidden': "true",
                ...{ style: ({
                        animationDuration: `${toast.duration}ms`,
                        animationDelay: `${toast.remainingMs - toast.duration}ms`,
                        animationPlayState: toast.pauseReasons.length
                            ? 'paused'
                            : 'running',
                    }) },
            });
            /** @type {__VLS_StyleScopedClasses['toast-countdown__bar']} */ ;
        }
    }
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
