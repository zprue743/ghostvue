import { computed, shallowReactive, shallowRef } from 'vue';
import { CalendarDate, GhostButton, GhostDatePicker, GhostDatePickerContent, GhostDatePickerInput, GhostDatePickerTrigger, GhostField, GhostFieldControl, GhostFieldError, GhostFieldLabel, GhostForm, } from '@ghostvue/themes';
const today = new CalendarDate(2026, 11, 17);
const maxNights = 14;
// CalendarDate has private fields, so the form values stay shallow.
const values = shallowReactive({ checkIn: null, checkOut: null });
const stay = computed({
    get: () => values.checkIn && values.checkOut
        ? { start: values.checkIn, end: values.checkOut }
        : null,
    set: (next) => {
        const range = next && 'start' in next ? next : null;
        values.checkIn = range?.start ?? null;
        values.checkOut = range?.end ?? null;
    },
});
// The schema sees only committed dates, and the picker commits both ends at
// once, so one stay-level message on the check-in path covers an empty stay.
// The picker reports what it rejects (here, the maximum stay) in the same
// field error, and the check-out field stays clear instead of claiming that a
// date it visibly holds is missing.
const staySchema = {
    '~standard': {
        version: 1,
        vendor: 'example',
        validate(raw) {
            const data = raw;
            if (data.checkIn && data.checkOut) {
                return { value: { checkIn: data.checkIn, checkOut: data.checkOut } };
            }
            return {
                issues: [
                    {
                        message: 'Choose check-in and check-out dates',
                        path: ['checkIn'],
                    },
                ],
            };
        },
    },
};
function validateStay(range) {
    const nights = range.end.compare(range.start);
    return nights > maxNights
        ? `Stays are limited to ${String(maxNights)} nights`
        : null;
}
const booked = shallowRef('');
function onSubmit({ output }) {
    booked.value = `${output.checkIn.toString()} to ${output.checkOut.toString()}`;
}
function onReset() {
    stay.value = null;
    booked.value = '';
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(booked, {});
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostForm | typeof GhostForm} */
    GhostForm;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onSubmit': {} }, ...{ 'onReset': {} }, ...{ class: "ghost-theme date-picker-form" }, schema: (__VLS_unwrap(staySchema, {})), values: (__VLS_unwrap(values, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onSubmit': {} },
        ...{ 'onReset': {} },
        ...{ class: "ghost-theme date-picker-form" },
        schema: (__VLS_unwrap(staySchema, {})),
        values: (__VLS_unwrap(values, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.submit} */
        onSubmit: (onSubmit),
    };
    void __VLS_6;
    const __VLS_7 = {
        /** @type {typeof __VLS_5.reset} */
        onReset: (onReset),
    };
    void __VLS_7;
    /** @type {__VLS_StyleScopedClasses['ghost-theme']} */ ;
    /** @type {__VLS_StyleScopedClasses['date-picker-form']} */ ;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_8 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "date-picker-form__group" },
        role: "group",
        'aria-labelledby': "date-picker-form-legend",
    });
    /** @type {__VLS_StyleScopedClasses['date-picker-form__group']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: "date-picker-form-legend",
        ...{ class: "date-picker-form__legend" },
    });
    /** @type {__VLS_StyleScopedClasses['date-picker-form__legend']} */ ;
    (__VLS_unwrap(maxNights, {}));
    let __VLS_9;
    /** @ts-ignore @type { | typeof GhostDatePicker | typeof GhostDatePicker} */
    GhostDatePicker;
    // @ts-ignore
    const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
        // @ts-ignore
        modelValue: (__VLS_unwrap(stay, {})), selectionMode: "range", today: (__VLS_unwrap(today, {})), minValue: (__VLS_unwrap(today, {})), validateRange: (validateStay),
    }));
    const __VLS_11 = __VLS_10({
        modelValue: (__VLS_unwrap(stay, {})),
        selectionMode: "range",
        today: (__VLS_unwrap(today, {})),
        minValue: (__VLS_unwrap(today, {})),
        validateRange: (validateStay),
    }, ...__VLS_functionalComponentArgsRest(__VLS_10));
    var __VLS_12;
    const { default: __VLS_14 } = __VLS_nonNull(__VLS_12.slots);
    let __VLS_15;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_16 = __VLS_asFunctionalComponent1(__VLS_15, new __VLS_15({
        // @ts-ignore
        name: "checkIn",
    }));
    const __VLS_17 = __VLS_16({
        name: "checkIn",
    }, ...__VLS_functionalComponentArgsRest(__VLS_16));
    var __VLS_18;
    const { default: __VLS_20 } = __VLS_nonNull(__VLS_18.slots);
    let __VLS_21;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
    // @ts-ignore
    }));
    const __VLS_23 = __VLS_22({}, ...__VLS_functionalComponentArgsRest(__VLS_22));
    var __VLS_24;
    const { default: __VLS_26 } = __VLS_nonNull(__VLS_24.slots);
    // @ts-ignore
    [staySchema, values, maxNights, stay, today, today,];
    let __VLS_27;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_28 = __VLS_asFunctionalComponent1(__VLS_27, new __VLS_27({
    // @ts-ignore
    }));
    const __VLS_29 = __VLS_28({}, ...__VLS_functionalComponentArgsRest(__VLS_28));
    var __VLS_30;
    {
        const { default: __VLS_32 } = __VLS_nonNull(__VLS_30.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_32));
        let __VLS_33;
        /** @ts-ignore @type { | typeof GhostDatePickerInput} */
        GhostDatePickerInput;
        // @ts-ignore
        const __VLS_34 = __VLS_asFunctionalComponent1(__VLS_33, new __VLS_33({
            // @ts-ignore
            ...(field), part: "start",
        }));
        const __VLS_35 = __VLS_34({
            ...(field),
            part: "start",
        }, ...__VLS_functionalComponentArgsRest(__VLS_34));
        // @ts-ignore
        [];
    }
    let __VLS_38;
    /** @ts-ignore @type { | typeof GhostFieldError} */
    GhostFieldError;
    // @ts-ignore
    const __VLS_39 = __VLS_asFunctionalComponent1(__VLS_38, new __VLS_38({
    // @ts-ignore
    }));
    const __VLS_40 = __VLS_39({}, ...__VLS_functionalComponentArgsRest(__VLS_39));
    // @ts-ignore
    [];
    let __VLS_43;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_44 = __VLS_asFunctionalComponent1(__VLS_43, new __VLS_43({
        // @ts-ignore
        name: "checkOut",
    }));
    const __VLS_45 = __VLS_44({
        name: "checkOut",
    }, ...__VLS_functionalComponentArgsRest(__VLS_44));
    var __VLS_46;
    const { default: __VLS_48 } = __VLS_nonNull(__VLS_46.slots);
    let __VLS_49;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_50 = __VLS_asFunctionalComponent1(__VLS_49, new __VLS_49({
    // @ts-ignore
    }));
    const __VLS_51 = __VLS_50({}, ...__VLS_functionalComponentArgsRest(__VLS_50));
    var __VLS_52;
    const { default: __VLS_54 } = __VLS_nonNull(__VLS_52.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "date-picker-form__control" },
    });
    /** @type {__VLS_StyleScopedClasses['date-picker-form__control']} */ ;
    let __VLS_55;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_56 = __VLS_asFunctionalComponent1(__VLS_55, new __VLS_55({
    // @ts-ignore
    }));
    const __VLS_57 = __VLS_56({}, ...__VLS_functionalComponentArgsRest(__VLS_56));
    var __VLS_58;
    {
        const { default: __VLS_60 } = __VLS_nonNull(__VLS_58.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_60));
        let __VLS_61;
        /** @ts-ignore @type { | typeof GhostDatePickerInput} */
        GhostDatePickerInput;
        // @ts-ignore
        const __VLS_62 = __VLS_asFunctionalComponent1(__VLS_61, new __VLS_61({
            // @ts-ignore
            ...(field), part: "end",
        }));
        const __VLS_63 = __VLS_62({
            ...(field),
            part: "end",
        }, ...__VLS_functionalComponentArgsRest(__VLS_62));
        // @ts-ignore
        [];
    }
    let __VLS_66;
    /** @ts-ignore @type { | typeof GhostDatePickerTrigger} */
    GhostDatePickerTrigger;
    // @ts-ignore
    const __VLS_67 = __VLS_asFunctionalComponent1(__VLS_66, new __VLS_66({
        // @ts-ignore
        'aria-label': "Choose stay dates",
    }));
    const __VLS_68 = __VLS_67({
        'aria-label': "Choose stay dates",
    }, ...__VLS_functionalComponentArgsRest(__VLS_67));
    let __VLS_71;
    /** @ts-ignore @type { | typeof GhostFieldError} */
    GhostFieldError;
    // @ts-ignore
    const __VLS_72 = __VLS_asFunctionalComponent1(__VLS_71, new __VLS_71({
    // @ts-ignore
    }));
    const __VLS_73 = __VLS_72({}, ...__VLS_functionalComponentArgsRest(__VLS_72));
    // @ts-ignore
    [];
    let __VLS_76;
    /** @ts-ignore @type { | typeof GhostDatePickerContent} */
    GhostDatePickerContent;
    // @ts-ignore
    const __VLS_77 = __VLS_asFunctionalComponent1(__VLS_76, new __VLS_76({
    // @ts-ignore
    }));
    const __VLS_78 = __VLS_77({}, ...__VLS_functionalComponentArgsRest(__VLS_77));
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "date-picker-form__actions" },
    });
    /** @type {__VLS_StyleScopedClasses['date-picker-form__actions']} */ ;
    let __VLS_81;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_82 = __VLS_asFunctionalComponent1(__VLS_81, new __VLS_81({
        // @ts-ignore
        type: "submit",
    }));
    const __VLS_83 = __VLS_82({
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_82));
    var __VLS_84;
    const { default: __VLS_86 } = __VLS_nonNull(__VLS_84.slots);
    // @ts-ignore
    [];
    let __VLS_87;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_88 = __VLS_asFunctionalComponent1(__VLS_87, new __VLS_87({
        // @ts-ignore
        type: "reset", variant: "outline",
    }));
    const __VLS_89 = __VLS_88({
        type: "reset",
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_88));
    var __VLS_90;
    const { default: __VLS_92 } = __VLS_nonNull(__VLS_90.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.output, __VLS_intrinsics.output)({});
    (booked.value ? `Booked ${booked.value}` : 'Not booked yet');
    // @ts-ignore
    [booked, booked,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
