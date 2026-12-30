import { shallowRef } from 'vue';
import { CalendarDate, GhostButton, GhostDatePicker, GhostDatePickerContent, GhostDatePickerInput, GhostDatePickerTrigger, GhostDialog, GhostDialogClose, GhostDialogContent, GhostDialogOverlay, GhostDialogTitle, GhostDialogTrigger, } from '@ghostvue/themes';
const reminder = shallowRef(null);
const today = new CalendarDate(2026, 11, 17);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-theme" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-theme']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDialog | typeof GhostDialog} */
    GhostDialog;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostDialogTrigger | typeof GhostDialogTrigger} */
    GhostDialogTrigger;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})), variant: "outline",
    }));
    const __VLS_8 = __VLS_7({
        as: (__VLS_unwrap(GhostButton, {})),
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    // @ts-ignore
    [GhostButton,];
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
    }));
    const __VLS_19 = __VLS_18({}, ...__VLS_functionalComponentArgsRest(__VLS_18));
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        for: "date-picker-nested-date",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "reminder-dialog__row" },
    });
    /** @type {__VLS_StyleScopedClasses['reminder-dialog__row']} */ ;
    let __VLS_29;
    /** @ts-ignore @type { | typeof GhostDatePicker | typeof GhostDatePicker} */
    GhostDatePicker;
    // @ts-ignore
    const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
        // @ts-ignore
        modelValue: (__VLS_unwrap(reminder, {})), today: (__VLS_unwrap(today, {})),
    }));
    const __VLS_31 = __VLS_30({
        modelValue: (__VLS_unwrap(reminder, {})),
        today: (__VLS_unwrap(today, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_30));
    var __VLS_32;
    const { default: __VLS_34 } = __VLS_nonNull(__VLS_32.slots);
    let __VLS_35;
    /** @ts-ignore @type { | typeof GhostDatePickerInput} */
    GhostDatePickerInput;
    // @ts-ignore
    const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
        // @ts-ignore
        id: "date-picker-nested-date",
    }));
    const __VLS_37 = __VLS_36({
        id: "date-picker-nested-date",
    }, ...__VLS_functionalComponentArgsRest(__VLS_36));
    let __VLS_40;
    /** @ts-ignore @type { | typeof GhostDatePickerTrigger} */
    GhostDatePickerTrigger;
    // @ts-ignore
    const __VLS_41 = __VLS_asFunctionalComponent1(__VLS_40, new __VLS_40({
    // @ts-ignore
    }));
    const __VLS_42 = __VLS_41({}, ...__VLS_functionalComponentArgsRest(__VLS_41));
    let __VLS_45;
    /** @ts-ignore @type { | typeof GhostDatePickerContent} */
    GhostDatePickerContent;
    // @ts-ignore
    const __VLS_46 = __VLS_asFunctionalComponent1(__VLS_45, new __VLS_45({
    // @ts-ignore
    }));
    const __VLS_47 = __VLS_46({}, ...__VLS_functionalComponentArgsRest(__VLS_46));
    // @ts-ignore
    [reminder, today,];
    let __VLS_50;
    /** @ts-ignore @type { | typeof GhostDialogClose | typeof GhostDialogClose} */
    GhostDialogClose;
    // @ts-ignore
    const __VLS_51 = __VLS_asFunctionalComponent1(__VLS_50, new __VLS_50({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})), ...{ class: "reminder-dialog__done" },
    }));
    const __VLS_52 = __VLS_51({
        as: (__VLS_unwrap(GhostButton, {})),
        ...{ class: "reminder-dialog__done" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_51));
    /** @type {__VLS_StyleScopedClasses['reminder-dialog__done']} */ ;
    var __VLS_53;
    const { default: __VLS_55 } = __VLS_nonNull(__VLS_53.slots);
    // @ts-ignore
    [GhostButton,];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
