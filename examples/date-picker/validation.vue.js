import { shallowRef } from 'vue';
import { CalendarDate, GhostButton, GhostDatePicker, GhostDatePickerContent, GhostDatePickerInput, GhostDatePickerTrigger, } from '@ghostvue/themes';
const today = new CalendarDate(2026, 11, 17);
const maxNights = 14;
const booked = new Set(['2026-11-25', '2026-11-26']);
function isBooked(date) {
    return booked.has(date.toString());
}
// The picker checks endpoints only. Reject booked nights inside the range
// here, after capping the length so the scan stays bounded.
function validateStay(range) {
    const nights = range.end.compare(range.start);
    if (nights > maxNights) {
        return `Stays are limited to ${String(maxNights)} nights`;
    }
    for (let offset = 0; offset <= nights; offset += 1) {
        if (isBooked(range.start.add({ days: offset }))) {
            return 'This stay includes booked nights';
        }
    }
    return null;
}
const submitted = shallowRef('');
function onSubmit(event) {
    if (event.target instanceof HTMLFormElement) {
        const data = new FormData(event.target);
        const field = (name) => {
            const value = data.get(name);
            return typeof value === 'string' ? value : '';
        };
        submitted.value = `${field('stay[start]')} to ${field('stay[end]')}`;
    }
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(submitted, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (onSubmit) },
        ...{ class: "ghost-theme date-picker-validation" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-theme']} */ ;
    /** @type {__VLS_StyleScopedClasses['date-picker-validation']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "date-picker-validation__group" },
        role: "group",
        'aria-labelledby': "date-picker-validation-legend",
    });
    /** @type {__VLS_StyleScopedClasses['date-picker-validation__group']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: "date-picker-validation-legend",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDatePicker | typeof GhostDatePicker} */
    GhostDatePicker;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        selectionMode: "range", name: "stay", required: true, today: (__VLS_unwrap(today, {})), minValue: (__VLS_unwrap(today, {})), isDateDisabled: (isBooked), validateRange: (validateStay),
    }));
    const __VLS_2 = __VLS_1({
        selectionMode: "range",
        name: "stay",
        required: true,
        today: (__VLS_unwrap(today, {})),
        minValue: (__VLS_unwrap(today, {})),
        isDateDisabled: (isBooked),
        validateRange: (validateStay),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    {
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        const [{ errors }] = __VLS_vSlot(__VLS_nonNull(__VLS_5));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "date-picker-validation__row" },
        });
        /** @type {__VLS_StyleScopedClasses['date-picker-validation__row']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            for: "date-picker-validation-start",
        });
        let __VLS_6;
        /** @ts-ignore @type { | typeof GhostDatePickerInput} */
        GhostDatePickerInput;
        // @ts-ignore
        const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
            // @ts-ignore
            id: "date-picker-validation-start", part: "start",
        }));
        const __VLS_8 = __VLS_7({
            id: "date-picker-validation-start",
            part: "start",
        }, ...__VLS_functionalComponentArgsRest(__VLS_7));
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            for: "date-picker-validation-end",
        });
        let __VLS_11;
        /** @ts-ignore @type { | typeof GhostDatePickerInput} */
        GhostDatePickerInput;
        // @ts-ignore
        const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
            // @ts-ignore
            id: "date-picker-validation-end", part: "end",
        }));
        const __VLS_13 = __VLS_12({
            id: "date-picker-validation-end",
            part: "end",
        }, ...__VLS_functionalComponentArgsRest(__VLS_12));
        let __VLS_16;
        /** @ts-ignore @type { | typeof GhostDatePickerTrigger} */
        GhostDatePickerTrigger;
        // @ts-ignore
        const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        }));
        const __VLS_18 = __VLS_17({}, ...__VLS_functionalComponentArgsRest(__VLS_17));
        let __VLS_21;
        /** @ts-ignore @type { | typeof GhostDatePickerContent} */
        GhostDatePickerContent;
        // @ts-ignore
        const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
        // @ts-ignore
        }));
        const __VLS_23 = __VLS_22({}, ...__VLS_functionalComponentArgsRest(__VLS_22));
        if (errors.length > 0) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
                ...{ class: "date-picker-validation__errors" },
            });
            /** @type {__VLS_StyleScopedClasses['date-picker-validation__errors']} */ ;
            const __VLS_26 = __VLS_tryAsConstant((errors));
            for (const [error] of __VLS_vFor(__VLS_nonNull(__VLS_26))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                    key: (`${error.part}-${error.code}`),
                });
                (error.message);
                // @ts-ignore
                [today, today,];
            }
        }
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "date-picker-validation__row" },
    });
    /** @type {__VLS_StyleScopedClasses['date-picker-validation__row']} */ ;
    let __VLS_27;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_28 = __VLS_asFunctionalComponent1(__VLS_27, new __VLS_27({
        // @ts-ignore
        type: "submit",
    }));
    const __VLS_29 = __VLS_28({
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_28));
    var __VLS_30;
    const { default: __VLS_32 } = __VLS_nonNull(__VLS_30.slots);
    // @ts-ignore
    [];
    let __VLS_33;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_34 = __VLS_asFunctionalComponent1(__VLS_33, new __VLS_33({
        // @ts-ignore
        type: "reset", variant: "outline",
    }));
    const __VLS_35 = __VLS_34({
        type: "reset",
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_34));
    var __VLS_36;
    const { default: __VLS_38 } = __VLS_nonNull(__VLS_36.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.output, __VLS_intrinsics.output)({});
    (submitted.value || 'Not submitted');
    // @ts-ignore
    [submitted,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
