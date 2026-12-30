import { inject } from 'vue';
import { DatePickerCalendarBridge } from './date-picker-calendar-bridge';
import { ghostDatePickerContextKey } from './ghost-date-picker';
import GhostCalendar from './GhostCalendar.vue';
import GhostCalendarGrid from './GhostCalendarGrid.vue';
import GhostCalendarHeader from './GhostCalendarHeader.vue';
import GhostCalendarHeading from './GhostCalendarHeading.vue';
import GhostCalendarNextButton from './GhostCalendarNextButton.vue';
import GhostCalendarPrevButton from './GhostCalendarPrevButton.vue';
const { defineSlots, } = {};
const __VLS_slots = defineSlots();
void __VLS_slots;
const injected = inject(ghostDatePickerContextKey);
if (!injected) {
    throw new Error('GhostDatePickerCalendar must be used inside GhostDatePicker');
}
const context = injected;
// The calendar is display-only for the committed value: it shows the
// committed value (or the pending range anchor) through a controlled
// `modelValue` and its `update:modelValue` proposals are ignored. Only
// `select` activations change picker state, so a new range always starts
// cleanly, even over a committed one-day range.
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(context, {});
    const __VLS_0 = GhostCalendar || GhostCalendar;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onSelect': {} }, modelValue: (context.value.calendarValue.value), selectionMode: (context.value.selectionMode.value), minValue: (context.value.minValue.value), maxValue: (context.value.maxValue.value), isDateDisabled: (context.value.isDateDisabled.value), locale: (context.value.locale.value), weekStartsOn: (context.value.weekStartsOn.value), today: (context.value.today.value), defaultVisibleMonth: (context.value.initialVisibleMonth.value), disabled: (context.value.hasConfigurationError.value),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onSelect': {} },
        modelValue: (context.value.calendarValue.value),
        selectionMode: (context.value.selectionMode.value),
        minValue: (context.value.minValue.value),
        maxValue: (context.value.maxValue.value),
        isDateDisabled: (context.value.isDateDisabled.value),
        locale: (context.value.locale.value),
        weekStartsOn: (context.value.weekStartsOn.value),
        today: (context.value.today.value),
        defaultVisibleMonth: (context.value.initialVisibleMonth.value),
        disabled: (context.value.hasConfigurationError.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.select} */
        onSelect: (context.value.selectCalendarDate),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_8;
    /** @ts-ignore @type { | typeof DatePickerCalendarBridge} */
    DatePickerCalendarBridge;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        focusDate: (context.value.initialFocusDate.value),
    }));
    const __VLS_10 = __VLS_9({
        focusDate: (context.value.initialFocusDate.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    const __VLS_14 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_14({});
    const __VLS_15 = GhostCalendarHeader || GhostCalendarHeader;
    // @ts-ignore
    const __VLS_16 = __VLS_asFunctionalComponent1(__VLS_15, new __VLS_15({
    // @ts-ignore
    }));
    const __VLS_17 = __VLS_16({}, ...__VLS_functionalComponentArgsRest(__VLS_16));
    var __VLS_18;
    const { default: __VLS_20 } = __VLS_nonNull(__VLS_18.slots);
    const __VLS_21 = GhostCalendarPrevButton;
    // @ts-ignore
    const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
    // @ts-ignore
    }));
    const __VLS_23 = __VLS_22({}, ...__VLS_functionalComponentArgsRest(__VLS_22));
    const __VLS_26 = GhostCalendarHeading;
    // @ts-ignore
    const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
    // @ts-ignore
    }));
    const __VLS_28 = __VLS_27({}, ...__VLS_functionalComponentArgsRest(__VLS_27));
    const __VLS_31 = GhostCalendarNextButton;
    // @ts-ignore
    const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
    // @ts-ignore
    }));
    const __VLS_33 = __VLS_32({}, ...__VLS_functionalComponentArgsRest(__VLS_32));
    // @ts-ignore
    [context, context, context, context, context, context, context, context, context, context, context, context,];
    const __VLS_36 = GhostCalendarGrid;
    // @ts-ignore
    const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
    // @ts-ignore
    }));
    const __VLS_38 = __VLS_37({}, ...__VLS_functionalComponentArgsRest(__VLS_37));
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({});
const __VLS_export = {};
export default {};
