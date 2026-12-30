import { shallowRef } from 'vue';
import { CalendarDate, GhostDatePicker, GhostDatePickerContent, GhostDatePickerInput, GhostDatePickerTrigger, } from '@ghostvue/vue';
const due = shallowRef(null);
// An explicit `today` keeps SSR and the first client render identical.
const today = new CalendarDate(2026, 11, 17);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(due, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "date-picker-basic" },
    });
    /** @type {__VLS_StyleScopedClasses['date-picker-basic']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        for: "date-picker-basic-due",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "date-picker-basic__row" },
    });
    /** @type {__VLS_StyleScopedClasses['date-picker-basic__row']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDatePicker | typeof GhostDatePicker} */
    GhostDatePicker;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (due.value), today: (__VLS_unwrap(today, {})), name: "due",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (due.value),
        today: (__VLS_unwrap(today, {})),
        name: "due",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostDatePickerInput} */
    GhostDatePickerInput;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        id: "date-picker-basic-due", ...{ class: "date-picker-demo__input" },
    }));
    const __VLS_8 = __VLS_7({
        id: "date-picker-basic-due",
        ...{ class: "date-picker-demo__input" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    /** @type {__VLS_StyleScopedClasses['date-picker-demo__input']} */ ;
    let __VLS_11;
    /** @ts-ignore @type { | typeof GhostDatePickerTrigger} */
    GhostDatePickerTrigger;
    // @ts-ignore
    const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
        // @ts-ignore
        ...{ class: "date-picker-demo__button" },
    }));
    const __VLS_13 = __VLS_12({
        ...{ class: "date-picker-demo__button" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_12));
    /** @type {__VLS_StyleScopedClasses['date-picker-demo__button']} */ ;
    let __VLS_16;
    /** @ts-ignore @type { | typeof GhostDatePickerContent} */
    GhostDatePickerContent;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        ...{ class: "date-picker-demo__popup" },
    }));
    const __VLS_18 = __VLS_17({
        ...{ class: "date-picker-demo__popup" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
    /** @type {__VLS_StyleScopedClasses['date-picker-demo__popup']} */ ;
    // @ts-ignore
    [due, today,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.output, __VLS_intrinsics.output)({});
    (due.value instanceof __VLS_unwrap(CalendarDate, {}) ? due.value.toString() : 'No date');
    // @ts-ignore
    [due, due, CalendarDate,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
