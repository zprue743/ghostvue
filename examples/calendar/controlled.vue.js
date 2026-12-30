import { shallowRef } from 'vue';
import { CalendarDate, GhostCalendar, GhostCalendarGrid, GhostCalendarHeader, GhostCalendarHeading, GhostCalendarNextButton, GhostCalendarPrevButton, } from '@ghostvue/vue';
const selected = shallowRef(new CalendarDate(2024, 1, 31));
const month = shallowRef(new CalendarDate(2024, 1, 1));
const minValue = new CalendarDate(2024, 1, 1);
const maxValue = new CalendarDate(2024, 12, 31);
const today = new CalendarDate(2024, 1, 10);
function isDateDisabled(date) {
    return date.day === 12;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "calendar-demo" },
    });
    /** @type {__VLS_StyleScopedClasses['calendar-demo']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCalendar | typeof GhostCalendar} */
    GhostCalendar;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(selected, {})), visibleMonth: (__VLS_unwrap(month, {})), minValue: (__VLS_unwrap(minValue, {})), maxValue: (__VLS_unwrap(maxValue, {})), isDateDisabled: (isDateDisabled), today: (__VLS_unwrap(today, {})),
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(selected, {})),
        visibleMonth: (__VLS_unwrap(month, {})),
        minValue: (__VLS_unwrap(minValue, {})),
        maxValue: (__VLS_unwrap(maxValue, {})),
        isDateDisabled: (isDateDisabled),
        today: (__VLS_unwrap(today, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostCalendarHeader | typeof GhostCalendarHeader} */
    GhostCalendarHeader;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
    // @ts-ignore
    }));
    const __VLS_8 = __VLS_7({}, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostCalendarPrevButton} */
    GhostCalendarPrevButton;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    // @ts-ignore
    }));
    const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
    let __VLS_17;
    /** @ts-ignore @type { | typeof GhostCalendarHeading} */
    GhostCalendarHeading;
    // @ts-ignore
    const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
    // @ts-ignore
    }));
    const __VLS_19 = __VLS_18({}, ...__VLS_functionalComponentArgsRest(__VLS_18));
    let __VLS_22;
    /** @ts-ignore @type { | typeof GhostCalendarNextButton} */
    GhostCalendarNextButton;
    // @ts-ignore
    const __VLS_23 = __VLS_asFunctionalComponent1(__VLS_22, new __VLS_22({
    // @ts-ignore
    }));
    const __VLS_24 = __VLS_23({}, ...__VLS_functionalComponentArgsRest(__VLS_23));
    // @ts-ignore
    [selected, month, minValue, maxValue, today,];
    let __VLS_27;
    /** @ts-ignore @type { | typeof GhostCalendarGrid} */
    GhostCalendarGrid;
    // @ts-ignore
    const __VLS_28 = __VLS_asFunctionalComponent1(__VLS_27, new __VLS_27({
    // @ts-ignore
    }));
    const __VLS_29 = __VLS_28({}, ...__VLS_functionalComponentArgsRest(__VLS_28));
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
