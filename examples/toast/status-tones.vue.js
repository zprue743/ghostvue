import { defineComponent } from 'vue';
import { GhostButton, GhostToastProvider, GhostToastViewport, useGhostToast, } from '@ghostvue/themes';
// In an app, any component under GhostToastProvider calls useGhostToast().
// This renderless child only hands that API to the template below.
const ToastApi = defineComponent({
    slots: Object,
    setup(_props, { slots }) {
        const api = useGhostToast();
        return () => slots.default(api);
    },
});
const STORAGE_TOAST_ID = 'storage-status';
// The themed toast takes its color from `type`.
function saveChanges({ toast }) {
    toast({
        id: 'save-status',
        type: 'success',
        title: 'Changes saved',
        description: 'Everyone in the workspace sees the new version.',
    });
}
// The type does not keep this toast on screen; its action does. Without an
// action, pass `duration: null` to keep a warning until it is dismissed.
function uploadVideo({ dismiss, toast }) {
    toast({
        id: STORAGE_TOAST_ID,
        type: 'warning',
        title: 'Storage almost full',
        description: 'The video uploaded, but only 200 MB is left.',
        action: {
            label: 'Free up space',
            onClick: () => {
                dismiss(STORAGE_TOAST_ID);
            },
        },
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
        label: "Workspace notifications",
    }));
    const __VLS_2 = __VLS_1({
        label: "Workspace notifications",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "toast-status-tones" },
    });
    /** @type {__VLS_StyleScopedClasses['toast-status-tones']} */ ;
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
            ...{ class: "toast-status-tones__actions" },
        });
        /** @type {__VLS_StyleScopedClasses['toast-status-tones__actions']} */ ;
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
                return (saveChanges(api));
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
            ...{ 'onClick': {} }, variant: "outline",
        }));
        const __VLS_22 = __VLS_21({
            ...{ 'onClick': {} },
            variant: "outline",
        }, ...__VLS_functionalComponentArgsRest(__VLS_21));
        let __VLS_25;
        const __VLS_26 = {
            /** @type {typeof __VLS_25.click} */
            onClick: (...[$event]) => {
                void $event;
                return (uploadVideo(api));
            },
        };
        void __VLS_26;
        var __VLS_23;
        var __VLS_24;
        const { default: __VLS_27 } = __VLS_nonNull(__VLS_23.slots);
    }
    let __VLS_28;
    /** @ts-ignore @type { | typeof GhostToastViewport} */
    GhostToastViewport;
    // @ts-ignore
    const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new __VLS_28({
        // @ts-ignore
        portal: (false),
    }));
    const __VLS_30 = __VLS_29({
        portal: (false),
    }, ...__VLS_functionalComponentArgsRest(__VLS_29));
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
