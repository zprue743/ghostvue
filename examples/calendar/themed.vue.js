import { CalendarDate } from '@ghostvue/themes';
import { computed, shallowRef } from 'vue';
import { GhostButton, GhostCalendar, GhostCalendarGrid, GhostCalendarHeader, GhostCalendarHeading, GhostCalendarNextButton, GhostCalendarPrevButton, GhostCard, } from '@ghostvue/themes';
const today = new CalendarDate(2024, 6, 18);
const selected = shallowRef(today);
const visibleMonth = shallowRef(new CalendarDate(2024, 6, 1));
const formattedSelected = computed(() => selected.value.toString());
function resetToToday() {
    selected.value = today;
    visibleMonth.value = new CalendarDate(2024, 6, 1);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "release-calendar" },
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "release-calendar" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['release-calendar']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "release-calendar__title" },
        });
        /** @type {__VLS_StyleScopedClasses['release-calendar__title']} */ ;
    }
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostCalendar | typeof GhostCalendar} */
    GhostCalendar;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        modelValue: (__VLS_unwrap(selected, {})), visibleMonth: (__VLS_unwrap(visibleMonth, {})), today: (__VLS_unwrap(today, {})),
    }));
    const __VLS_9 = __VLS_8({
        modelValue: (__VLS_unwrap(selected, {})),
        visibleMonth: (__VLS_unwrap(visibleMonth, {})),
        today: (__VLS_unwrap(today, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    var __VLS_10;
    const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostCalendarHeader | typeof GhostCalendarHeader} */
    GhostCalendarHeader;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        ...{ class: "release-calendar__nav" },
    }));
    const __VLS_15 = __VLS_14({
        ...{ class: "release-calendar__nav" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_14));
    /** @type {__VLS_StyleScopedClasses['release-calendar__nav']} */ ;
    var __VLS_16;
    const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
    let __VLS_19;
    /** @ts-ignore @type { | typeof GhostCalendarHeading} */
    GhostCalendarHeading;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
    // @ts-ignore
    }));
    const __VLS_21 = __VLS_20({}, ...__VLS_functionalComponentArgsRest(__VLS_20));
    let __VLS_24;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
        // @ts-ignore
        ...{ 'onClick': {} }, variant: "outline", tone: "neutral", size: "sm",
    }));
    const __VLS_26 = __VLS_25({
        ...{ 'onClick': {} },
        variant: "outline",
        tone: "neutral",
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_25));
    let __VLS_29;
    const __VLS_30 = {
        /** @type {typeof __VLS_29.click} */
        onClick: (resetToToday),
    };
    void __VLS_30;
    var __VLS_27;
    var __VLS_28;
    const { default: __VLS_31 } = __VLS_nonNull(__VLS_27.slots);
    // @ts-ignore
    [selected, visibleMonth, today,];
    let __VLS_32;
    /** @ts-ignore @type { | typeof GhostCalendarPrevButton} */
    GhostCalendarPrevButton;
    // @ts-ignore
    const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
    // @ts-ignore
    }));
    const __VLS_34 = __VLS_33({}, ...__VLS_functionalComponentArgsRest(__VLS_33));
    let __VLS_37;
    /** @ts-ignore @type { | typeof GhostCalendarNextButton} */
    GhostCalendarNextButton;
    // @ts-ignore
    const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
    // @ts-ignore
    }));
    const __VLS_39 = __VLS_38({}, ...__VLS_functionalComponentArgsRest(__VLS_38));
    // @ts-ignore
    [];
    let __VLS_42;
    /** @ts-ignore @type { | typeof GhostCalendarGrid} */
    GhostCalendarGrid;
    // @ts-ignore
    const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
    // @ts-ignore
    }));
    const __VLS_44 = __VLS_43({}, ...__VLS_functionalComponentArgsRest(__VLS_43));
    // @ts-ignore
    [];
    {
        const { footer: __VLS_47 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "release-calendar__status" },
            role: "status",
            'aria-live': "polite",
        });
        /** @type {__VLS_StyleScopedClasses['release-calendar__status']} */ ;
        (__VLS_unwrap(formattedSelected, {}));
        // @ts-ignore
        [formattedSelected,];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
