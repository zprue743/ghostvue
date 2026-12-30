import { defineComponent, ref } from 'vue';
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
const ARCHIVE_TOAST_ID = 'archive-status';
const archived = ref(false);
function archive(api) {
    archived.value = true;
    api.toast({
        id: ARCHIVE_TOAST_ID,
        title: 'Message archived',
        action: {
            label: 'Undo',
            onClick: () => {
                restore(api);
            },
        },
        // Without this the action would keep the toast until it is dismissed.
        duration: 10_000,
    });
}
function restore({ dismiss }) {
    archived.value = false;
    dismiss(ARCHIVE_TOAST_ID);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(archived, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['toast-timed-action']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostToastProvider | typeof GhostToastProvider} */
    GhostToastProvider;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        label: "Message notifications",
    }));
    const __VLS_2 = __VLS_1({
        label: "Message notifications",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "toast-timed-action" },
    });
    /** @type {__VLS_StyleScopedClasses['toast-timed-action']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    (archived.value ? 'archive' : 'inbox');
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
                return (archived.value ? restore(api) : archive(api));
                // @ts-ignore
                [archived, archived,];
            },
        };
        void __VLS_18;
        var __VLS_15;
        var __VLS_16;
        const { default: __VLS_19 } = __VLS_nonNull(__VLS_15.slots);
        (archived.value ? 'Move to inbox' : 'Archive message');
        // @ts-ignore
        [archived,];
        // @ts-ignore
        [];
    }
    let __VLS_20;
    /** @ts-ignore @type { | typeof GhostToastViewport} */
    GhostToastViewport;
    // @ts-ignore
    const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
        // @ts-ignore
        portal: (false),
    }));
    const __VLS_22 = __VLS_21({
        portal: (false),
    }, ...__VLS_functionalComponentArgsRest(__VLS_21));
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
