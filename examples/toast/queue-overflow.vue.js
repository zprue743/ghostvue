import { defineComponent } from 'vue';
import { GhostButton, GhostToast, GhostToastClose, GhostToastDescription, GhostToastProvider, GhostToastTitle, GhostToastViewport, useGhostToast, } from '@ghostvue/vue';
// In an app, any component under GhostToastProvider calls useGhostToast().
// This renderless child only hands that API to the template below.
const ToastApi = defineComponent({
    slots: Object,
    setup(_props, { slots }) {
        const api = useGhostToast();
        return () => slots.default(api);
    },
});
const builds = ['api', 'docs', 'web', 'worker', 'mobile'];
function sendAll({ toast }) {
    for (const build of builds) {
        // duration: null persists, so the waiting toasts appear only as visible
        // ones are dismissed.
        toast({
            title: `Build ${build} finished`,
            description: 'All checks passed.',
            duration: null,
        });
    }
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
        limit: (3),
    }));
    const __VLS_2 = __VLS_1({
        limit: (3),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "toast-example" },
    });
    /** @type {__VLS_StyleScopedClasses['toast-example']} */ ;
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
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "toast-example__actions" },
        });
        /** @type {__VLS_StyleScopedClasses['toast-example__actions']} */ ;
        let __VLS_12;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
            // @ts-ignore
            ...{ 'onClick': {} }, type: "button",
        }));
        const __VLS_14 = __VLS_13({
            ...{ 'onClick': {} },
            type: "button",
        }, ...__VLS_functionalComponentArgsRest(__VLS_13));
        let __VLS_17;
        const __VLS_18 = {
            /** @type {typeof __VLS_17.click} */
            onClick: (...[$event]) => {
                void $event;
                return (sendAll(api));
            },
        };
        void __VLS_18;
        var __VLS_15;
        var __VLS_16;
        const { default: __VLS_19 } = __VLS_nonNull(__VLS_15.slots);
        let __VLS_20;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
            // @ts-ignore
            ...{ 'onClick': {} }, type: "button",
        }));
        const __VLS_22 = __VLS_21({
            ...{ 'onClick': {} },
            type: "button",
        }, ...__VLS_functionalComponentArgsRest(__VLS_21));
        let __VLS_25;
        const __VLS_26 = {
            /** @type {typeof __VLS_25.click} */
            onClick: (...[$event]) => {
                void $event;
                return (api.dismissAll());
            },
        };
        void __VLS_26;
        var __VLS_23;
        var __VLS_24;
        const { default: __VLS_27 } = __VLS_nonNull(__VLS_23.slots);
    }
    let __VLS_28;
    /** @ts-ignore @type { | typeof GhostToastViewport | typeof GhostToastViewport} */
    GhostToastViewport;
    // @ts-ignore
    const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new __VLS_28({
        // @ts-ignore
        portal: (false), as: "section",
    }));
    const __VLS_30 = __VLS_29({
        portal: (false),
        as: "section",
    }, ...__VLS_functionalComponentArgsRest(__VLS_29));
    var __VLS_31;
    const { default: __VLS_33 } = __VLS_nonNull(__VLS_31.slots);
    {
        const { toast: __VLS_34 } = __VLS_nonNull(__VLS_31.slots);
        const [{ toast }] = __VLS_vSlot(__VLS_nonNull(__VLS_34));
        let __VLS_35;
        /** @ts-ignore @type { | typeof GhostToast | typeof GhostToast} */
        GhostToast;
        // @ts-ignore
        const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
            // @ts-ignore
            toast: (toast), ...{ class: "toast-example__toast" },
        }));
        const __VLS_37 = __VLS_36({
            toast: (toast),
            ...{ class: "toast-example__toast" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_36));
        /** @type {__VLS_StyleScopedClasses['toast-example__toast']} */ ;
        var __VLS_38;
        const { default: __VLS_40 } = __VLS_nonNull(__VLS_38.slots);
        let __VLS_41;
        /** @ts-ignore @type { | typeof GhostToastTitle | typeof GhostToastTitle} */
        GhostToastTitle;
        // @ts-ignore
        const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
        // @ts-ignore
        }));
        const __VLS_43 = __VLS_42({}, ...__VLS_functionalComponentArgsRest(__VLS_42));
        var __VLS_44;
        const { default: __VLS_46 } = __VLS_nonNull(__VLS_44.slots);
        (toast.title);
        let __VLS_47;
        /** @ts-ignore @type { | typeof GhostToastDescription | typeof GhostToastDescription} */
        GhostToastDescription;
        // @ts-ignore
        const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
        // @ts-ignore
        }));
        const __VLS_49 = __VLS_48({}, ...__VLS_functionalComponentArgsRest(__VLS_48));
        var __VLS_50;
        const { default: __VLS_52 } = __VLS_nonNull(__VLS_50.slots);
        (toast.description);
        let __VLS_53;
        /** @ts-ignore @type { | typeof GhostToastClose | typeof GhostToastClose} */
        GhostToastClose;
        // @ts-ignore
        const __VLS_54 = __VLS_asFunctionalComponent1(__VLS_53, new __VLS_53({
            // @ts-ignore
            'aria-label': (`Dismiss: ${toast.title}`),
        }));
        const __VLS_55 = __VLS_54({
            'aria-label': (`Dismiss: ${toast.title}`),
        }, ...__VLS_functionalComponentArgsRest(__VLS_54));
        var __VLS_56;
        const { default: __VLS_58 } = __VLS_nonNull(__VLS_56.slots);
    }
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
