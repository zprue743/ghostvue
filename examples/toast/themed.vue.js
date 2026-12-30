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
// One id for one piece of state: every sync attempt updates this toast
// instead of stacking a new one.
const SYNC_TOAST_ID = 'sync-status';
// Failed attempts for the current sync. Sync files resets it to the first.
let failedAttempts = 0;
// Ordinary success: an informational toast. It is announced politely and
// dismisses itself after the provider's 8 seconds (paused on hover and focus).
function saveDraft({ toast }) {
    toast({
        title: 'Draft saved',
        description: 'Your changes are stored in this workspace.',
    });
}
// Persistent error: type 'error' and an action both keep the toast until the
// user dismisses it, and the themed toast picks the danger tone.
function syncFiles(api) {
    failedAttempts = 1;
    const failure = {
        type: 'error',
        title: 'Sync failed',
        description: 'Three files could not be uploaded.',
        action: {
            label: 'Retry',
            onClick: () => {
                retrySync(api);
            },
        },
    };
    // Pressing Sync files while the toast is still visible resets it from
    // "Still failing" back to "Sync failed". toast() with a reused id would
    // merge silently, so update() with announceUpdate reads the change out.
    if (api.toasts.value.some((record) => record.id === SYNC_TOAST_ID)) {
        api.update(SYNC_TOAST_ID, { ...failure, announceUpdate: true });
        return;
    }
    api.toast({ id: SYNC_TOAST_ID, ...failure });
}
// Retry: this sample stays offline, so each retry updates the same toast in
// place. It keeps its position and the focused Retry button, does not replay
// the enter animation, and announceUpdate reads the new text once.
function retrySync({ update }) {
    failedAttempts += 1;
    update(SYNC_TOAST_ID, {
        title: 'Still failing',
        description: `Attempt ${String(failedAttempts)} failed. Check your connection and try again.`,
        announceUpdate: true,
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
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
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
            ...{ class: "toast-themed-example" },
        });
        /** @type {__VLS_StyleScopedClasses['toast-themed-example']} */ ;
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
                return (saveDraft(api));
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
            ...{ 'onClick': {} }, tone: "danger", variant: "soft",
        }));
        const __VLS_22 = __VLS_21({
            ...{ 'onClick': {} },
            tone: "danger",
            variant: "soft",
        }, ...__VLS_functionalComponentArgsRest(__VLS_21));
        let __VLS_25;
        const __VLS_26 = {
            /** @type {typeof __VLS_25.click} */
            onClick: (...[$event]) => {
                void $event;
                return (syncFiles(api));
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
    }));
    const __VLS_30 = __VLS_29({}, ...__VLS_functionalComponentArgsRest(__VLS_29));
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
