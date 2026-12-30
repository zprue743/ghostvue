import { shallowRef } from 'vue';
import { CalendarDate, GhostDatePicker, GhostDatePickerContent, GhostDatePickerInput, GhostDatePickerTrigger, } from '@ghostvue/themes';
const date = shallowRef(new CalendarDate(2026, 11, 18));
const today = new CalendarDate(2026, 11, 17);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-theme date-picker-rtl" },
        dir: "rtl",
    });
    /** @type {__VLS_StyleScopedClasses['ghost-theme']} */ ;
    /** @type {__VLS_StyleScopedClasses['date-picker-rtl']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        for: "date-picker-rtl-date",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "date-picker-rtl__row" },
    });
    /** @type {__VLS_StyleScopedClasses['date-picker-rtl__row']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDatePicker | typeof GhostDatePicker} */
    GhostDatePicker;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(date, {})), locale: "en-US", today: (__VLS_unwrap(today, {})),
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(date, {})),
        locale: "en-US",
        today: (__VLS_unwrap(today, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostDatePickerInput} */
    GhostDatePickerInput;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        id: "date-picker-rtl-date", dir: "ltr",
    }));
    const __VLS_8 = __VLS_7({
        id: "date-picker-rtl-date",
        dir: "ltr",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    let __VLS_11;
    /** @ts-ignore @type { | typeof GhostDatePickerTrigger} */
    GhostDatePickerTrigger;
    // @ts-ignore
    const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
        // @ts-ignore
        'aria-label': "Choose delivery date",
    }));
    const __VLS_13 = __VLS_12({
        'aria-label': "Choose delivery date",
    }, ...__VLS_functionalComponentArgsRest(__VLS_12));
    let __VLS_16;
    /** @ts-ignore @type { | typeof GhostDatePickerContent} */
    GhostDatePickerContent;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        dir: "rtl", 'aria-label': "Choose delivery date", closeLabel: "Close calendar",
    }));
    const __VLS_18 = __VLS_17({
        dir: "rtl",
        'aria-label': "Choose delivery date",
        closeLabel: "Close calendar",
    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
    // @ts-ignore
    [date, today,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
