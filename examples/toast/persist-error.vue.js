import { defineComponent, ref } from 'vue';
import { GhostButton, GhostDialog, GhostDialogClose, GhostDialogContent, GhostDialogDescription, GhostDialogTitle, GhostDialogTrigger, GhostTextarea, GhostToastProvider, GhostToastViewport, useGhostToast, } from '@ghostvue/vue';
// In an app, any component under GhostToastProvider calls useGhostToast().
// This renderless child only hands that API to the template below.
const ToastApi = defineComponent({
    slots: Object,
    setup(_props, { slots }) {
        const api = useGhostToast();
        return () => slots.default(api);
    },
});
const notes = ref('Exports now include archived projects.');
const failed = ref(false);
/** The first try fails; the retry, from the dialog or the toast, succeeds. */
function publish(api) {
    if (failed.value) {
        failed.value = false;
        api.dismiss('publish-status');
        api.toast({ title: 'Published', description: 'Release notes are live.' });
        return;
    }
    failed.value = true;
    // A fixed id keeps one "publish status" toast: calling toast() again with
    // the same id updates it in place instead of stacking duplicates.
    api.toast({
        id: 'publish-status',
        type: 'error',
        urgency: 'urgent',
        title: 'Publish failed',
        description: 'The server did not respond. Nothing was published.',
        action: {
            label: 'Retry',
            onClick: () => {
                publish(api);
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
    __VLS_withDotValue(failed, {});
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
        let __VLS_12;
        /** @ts-ignore @type { | typeof GhostDialog | typeof GhostDialog} */
        GhostDialog;
        // @ts-ignore
        const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
        // @ts-ignore
        }));
        const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
        var __VLS_15;
        const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
        let __VLS_18;
        /** @ts-ignore @type { | typeof GhostDialogTrigger | typeof GhostDialogTrigger} */
        GhostDialogTrigger;
        // @ts-ignore
        const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
        // @ts-ignore
        }));
        const __VLS_20 = __VLS_19({}, ...__VLS_functionalComponentArgsRest(__VLS_19));
        var __VLS_21;
        const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
        let __VLS_24;
        /** @ts-ignore @type { | typeof GhostDialogContent | typeof GhostDialogContent} */
        GhostDialogContent;
        // @ts-ignore
        const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
        // @ts-ignore
        }));
        const __VLS_26 = __VLS_25({}, ...__VLS_functionalComponentArgsRest(__VLS_25));
        var __VLS_27;
        const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
        let __VLS_30;
        /** @ts-ignore @type { | typeof GhostDialogTitle | typeof GhostDialogTitle} */
        GhostDialogTitle;
        // @ts-ignore
        const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
        // @ts-ignore
        }));
        const __VLS_32 = __VLS_31({}, ...__VLS_functionalComponentArgsRest(__VLS_31));
        var __VLS_33;
        const { default: __VLS_35 } = __VLS_nonNull(__VLS_33.slots);
        let __VLS_36;
        /** @ts-ignore @type { | typeof GhostDialogDescription | typeof GhostDialogDescription} */
        GhostDialogDescription;
        // @ts-ignore
        const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
        // @ts-ignore
        }));
        const __VLS_38 = __VLS_37({}, ...__VLS_functionalComponentArgsRest(__VLS_37));
        var __VLS_39;
        const { default: __VLS_41 } = __VLS_nonNull(__VLS_39.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            for: "release-notes",
        });
        let __VLS_42;
        /** @ts-ignore @type { | typeof GhostTextarea} */
        GhostTextarea;
        // @ts-ignore
        const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
            // @ts-ignore
            id: "release-notes", modelValue: (__VLS_unwrap(notes, {})),
        }));
        const __VLS_44 = __VLS_43({
            id: "release-notes",
            modelValue: (__VLS_unwrap(notes, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_43));
        if (failed.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
        }
        let __VLS_47;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
            // @ts-ignore
            ...{ 'onClick': {} }, type: "button",
        }));
        const __VLS_49 = __VLS_48({
            ...{ 'onClick': {} },
            type: "button",
        }, ...__VLS_functionalComponentArgsRest(__VLS_48));
        let __VLS_52;
        const __VLS_53 = {
            /** @type {typeof __VLS_52.click} */
            onClick: (...[$event]) => {
                void $event;
                return (publish(api));
                // @ts-ignore
                [notes, failed,];
            },
        };
        void __VLS_53;
        var __VLS_50;
        var __VLS_51;
        const { default: __VLS_54 } = __VLS_nonNull(__VLS_50.slots);
        (failed.value ? 'Retry' : 'Publish');
        // @ts-ignore
        [failed,];
        let __VLS_55;
        /** @ts-ignore @type { | typeof GhostDialogClose | typeof GhostDialogClose} */
        GhostDialogClose;
        // @ts-ignore
        const __VLS_56 = __VLS_asFunctionalComponent1(__VLS_55, new __VLS_55({
        // @ts-ignore
        }));
        const __VLS_57 = __VLS_56({}, ...__VLS_functionalComponentArgsRest(__VLS_56));
        var __VLS_58;
        const { default: __VLS_60 } = __VLS_nonNull(__VLS_58.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    let __VLS_61;
    /** @ts-ignore @type { | typeof GhostToastViewport} */
    GhostToastViewport;
    // @ts-ignore
    const __VLS_62 = __VLS_asFunctionalComponent1(__VLS_61, new __VLS_61({
        // @ts-ignore
        ...{ class: "toast-example-viewport" },
    }));
    const __VLS_63 = __VLS_62({
        ...{ class: "toast-example-viewport" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_62));
    /** @type {__VLS_StyleScopedClasses['toast-example-viewport']} */ ;
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
