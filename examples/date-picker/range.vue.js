import { shallowRef } from 'vue';
import { CalendarDate, GhostDatePicker, GhostDatePickerContent, GhostDatePickerInput, GhostDatePickerTrigger, } from '@ghostvue/vue';
const stay = shallowRef({
    start: new CalendarDate(2026, 11, 20),
    end: new CalendarDate(2026, 11, 23),
});
const today = new CalendarDate(2026, 11, 17);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "date-picker-range" },
        role: "group",
        'aria-labelledby': "date-picker-range-legend",
    });
    /** @type {__VLS_StyleScopedClasses['date-picker-range']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: "date-picker-range-legend",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDatePicker | typeof GhostDatePicker} */
    GhostDatePicker;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(stay, {})), selectionMode: "range", today: (__VLS_unwrap(today, {})), name: "stay",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(stay, {})),
        selectionMode: "range",
        today: (__VLS_unwrap(today, {})),
        name: "stay",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        for: "date-picker-range-start",
    });
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostDatePickerInput} */
    GhostDatePickerInput;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        id: "date-picker-range-start", ...{ class: "date-picker-demo__input" }, part: "start",
    }));
    const __VLS_8 = __VLS_7({
        id: "date-picker-range-start",
        ...{ class: "date-picker-demo__input" },
        part: "start",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    /** @type {__VLS_StyleScopedClasses['date-picker-demo__input']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        for: "date-picker-range-end",
    });
    let __VLS_11;
    /** @ts-ignore @type { | typeof GhostDatePickerInput} */
    GhostDatePickerInput;
    // @ts-ignore
    const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
        // @ts-ignore
        id: "date-picker-range-end", ...{ class: "date-picker-demo__input" }, part: "end",
    }));
    const __VLS_13 = __VLS_12({
        id: "date-picker-range-end",
        ...{ class: "date-picker-demo__input" },
        part: "end",
    }, ...__VLS_functionalComponentArgsRest(__VLS_12));
    /** @type {__VLS_StyleScopedClasses['date-picker-demo__input']} */ ;
    let __VLS_16;
    /** @ts-ignore @type { | typeof GhostDatePickerTrigger} */
    GhostDatePickerTrigger;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        ...{ class: "date-picker-demo__button" },
    }));
    const __VLS_18 = __VLS_17({
        ...{ class: "date-picker-demo__button" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
    /** @type {__VLS_StyleScopedClasses['date-picker-demo__button']} */ ;
    let __VLS_21;
    /** @ts-ignore @type { | typeof GhostDatePickerContent} */
    GhostDatePickerContent;
    // @ts-ignore
    const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
        // @ts-ignore
        ...{ class: "date-picker-demo__popup" },
    }));
    const __VLS_23 = __VLS_22({
        ...{ class: "date-picker-demo__popup" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_22));
    /** @type {__VLS_StyleScopedClasses['date-picker-demo__popup']} */ ;
    // @ts-ignore
    [stay, today,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
