import { shallowRef } from 'vue';
import { CalendarDate, GhostDatePicker, GhostDatePickerContent, GhostDatePickerInput, GhostDatePickerTrigger, } from '@ghostvue/themes';
const appointment = shallowRef(new CalendarDate(2026, 11, 24));
const today = new CalendarDate(2026, 11, 17);
const pad = (value, length = 2) => String(value).padStart(length, '0');
// Display as DD.MM.YYYY. Form submission stays ISO YYYY-MM-DD.
const format = (date) => `${pad(date.day)}.${pad(date.month)}.${pad(date.year, 4)}`;
const parse = (text) => {
    const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(text);
    if (!match)
        return null;
    const [day, month, year] = [match[1], match[2], match[3]].map(Number);
    if (!day || !month || !year || month > 12)
        return null;
    const date = new CalendarDate(year, month, day);
    // CalendarDate constrains overflow (31.02 becomes 28.02); reject that.
    return date.day === day ? date : null;
};
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-theme date-picker-format" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-theme']} */ ;
    /** @type {__VLS_StyleScopedClasses['date-picker-format']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        for: "date-picker-format-appointment",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "date-picker-format__row" },
    });
    /** @type {__VLS_StyleScopedClasses['date-picker-format__row']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDatePicker | typeof GhostDatePicker} */
    GhostDatePicker;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(appointment, {})), locale: "en-GB", formatHint: "DD.MM.YYYY", today: (__VLS_unwrap(today, {})), parse: (__VLS_unwrap(parse, {})), format: (__VLS_unwrap(format, {})), validationMessage: ((error) => error.code === 'parse' ? 'Enter the date as DD.MM.YYYY' : error.message), name: "appointment",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(appointment, {})),
        locale: "en-GB",
        formatHint: "DD.MM.YYYY",
        today: (__VLS_unwrap(today, {})),
        parse: (__VLS_unwrap(parse, {})),
        format: (__VLS_unwrap(format, {})),
        validationMessage: ((error) => error.code === 'parse'
            ? 'Enter the date as DD.MM.YYYY'
            : error.message),
        name: "appointment",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostDatePickerInput} */
    GhostDatePickerInput;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        id: "date-picker-format-appointment",
    }));
    const __VLS_8 = __VLS_7({
        id: "date-picker-format-appointment",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    let __VLS_11;
    /** @ts-ignore @type { | typeof GhostDatePickerTrigger} */
    GhostDatePickerTrigger;
    // @ts-ignore
    const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
        // @ts-ignore
        'aria-label': "Choose appointment date",
    }));
    const __VLS_13 = __VLS_12({
        'aria-label': "Choose appointment date",
    }, ...__VLS_functionalComponentArgsRest(__VLS_12));
    let __VLS_16;
    /** @ts-ignore @type { | typeof GhostDatePickerContent} */
    GhostDatePickerContent;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        'aria-label': "Choose appointment date", closeLabel: "Close calendar",
    }));
    const __VLS_18 = __VLS_17({
        'aria-label': "Choose appointment date",
        closeLabel: "Close calendar",
    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
    // @ts-ignore
    [appointment, today, parse, format,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
