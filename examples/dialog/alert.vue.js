import { ref } from 'vue';
import { GhostButton, GhostDialog, GhostDialogClose, GhostDialogContent, GhostDialogDescription, GhostDialogOverlay, GhostDialogTitle, GhostDialogTrigger, } from '@ghostvue/themes';
const open = ref(false);
const deleted = ref(false);
function confirmDelete() {
    deleted.value = true;
    open.value = false;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(deleted, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "alert-demo" },
    });
    /** @type {__VLS_StyleScopedClasses['alert-demo']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDialog | typeof GhostDialog} */
    GhostDialog;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        open: (__VLS_unwrap(open, {})),
    }));
    const __VLS_2 = __VLS_1({
        open: (__VLS_unwrap(open, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostDialogTrigger | typeof GhostDialogTrigger} */
    GhostDialogTrigger;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})), tone: "danger", variant: "outline",
    }));
    const __VLS_8 = __VLS_7({
        as: (__VLS_unwrap(GhostButton, {})),
        tone: "danger",
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    // @ts-ignore
    [open, GhostButton,];
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostDialogOverlay} */
    GhostDialogOverlay;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    // @ts-ignore
    }));
    const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
    let __VLS_17;
    /** @ts-ignore @type { | typeof GhostDialogContent | typeof GhostDialogContent} */
    GhostDialogContent;
    // @ts-ignore
    const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
        // @ts-ignore
        role: "alertdialog",
    }));
    const __VLS_19 = __VLS_18({
        role: "alertdialog",
    }, ...__VLS_functionalComponentArgsRest(__VLS_18));
    var __VLS_20;
    const { default: __VLS_22 } = __VLS_nonNull(__VLS_20.slots);
    let __VLS_23;
    /** @ts-ignore @type { | typeof GhostDialogTitle | typeof GhostDialogTitle} */
    GhostDialogTitle;
    // @ts-ignore
    const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
    // @ts-ignore
    }));
    const __VLS_25 = __VLS_24({}, ...__VLS_functionalComponentArgsRest(__VLS_24));
    var __VLS_26;
    const { default: __VLS_28 } = __VLS_nonNull(__VLS_26.slots);
    // @ts-ignore
    [];
    let __VLS_29;
    /** @ts-ignore @type { | typeof GhostDialogDescription | typeof GhostDialogDescription} */
    GhostDialogDescription;
    // @ts-ignore
    const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
    // @ts-ignore
    }));
    const __VLS_31 = __VLS_30({}, ...__VLS_functionalComponentArgsRest(__VLS_30));
    var __VLS_32;
    const { default: __VLS_34 } = __VLS_nonNull(__VLS_32.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "alert-demo__actions" },
    });
    /** @type {__VLS_StyleScopedClasses['alert-demo__actions']} */ ;
    let __VLS_35;
    /** @ts-ignore @type { | typeof GhostDialogClose | typeof GhostDialogClose} */
    GhostDialogClose;
    // @ts-ignore
    const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})), variant: "soft", tone: "neutral",
    }));
    const __VLS_37 = __VLS_36({
        as: (__VLS_unwrap(GhostButton, {})),
        variant: "soft",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_36));
    var __VLS_38;
    const { default: __VLS_40 } = __VLS_nonNull(__VLS_38.slots);
    // @ts-ignore
    [GhostButton,];
    let __VLS_41;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
        // @ts-ignore
        ...{ 'onClick': {} }, tone: "danger",
    }));
    const __VLS_43 = __VLS_42({
        ...{ 'onClick': {} },
        tone: "danger",
    }, ...__VLS_functionalComponentArgsRest(__VLS_42));
    let __VLS_46;
    const __VLS_47 = {
        /** @type {typeof __VLS_46.click} */
        onClick: (confirmDelete),
    };
    void __VLS_47;
    var __VLS_44;
    var __VLS_45;
    const { default: __VLS_48 } = __VLS_nonNull(__VLS_44.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "alert-demo__status" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['alert-demo__status']} */ ;
    (deleted.value ? 'Workspace deleted.' : '');
    // @ts-ignore
    [deleted,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
