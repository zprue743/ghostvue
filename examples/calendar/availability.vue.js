import { computed, shallowRef, useTemplateRef } from 'vue';
import { CalendarDate, GhostButton, GhostCalendar, GhostCalendarGrid, GhostCalendarHeader, GhostCalendarHeading, GhostCalendarNextButton, GhostCalendarPrevButton, GhostCard, } from '@ghostvue/themes';
// A fixed "today" keeps the demo, its tests, and its screenshots stable.
const today = new CalendarDate(2024, 6, 3);
const visibleMonth = new CalendarDate(2024, 6, 1);
// Days another team already holds. They render struck through and cannot be
// picked, but a range may still be dragged across them, so the summary
// checks for overlap before the request can be sent.
const booked = [
    new CalendarDate(2024, 6, 12),
    new CalendarDate(2024, 6, 13),
    new CalendarDate(2024, 6, 24),
    new CalendarDate(2024, 6, 25),
    new CalendarDate(2024, 6, 26),
];
function isBooked(date) {
    return booked.some((day) => day.compare(date) === 0);
}
const range = shallowRef({
    start: new CalendarDate(2024, 6, 17),
    end: new CalendarDate(2024, 6, 20),
});
/*
 * The calendar treats any one-day value as an open start, so after a
 * finished one-day booking its next proposal would extend that day instead
 * of starting a new booking. The example tracks the open start itself:
 * `select` fires after `update:modelValue` for every accepted click, so a
 * click with no open start replaces the proposal with a fresh one-day start,
 * and the next click completes it (the same day twice is a one-day booking).
 */
const awaitingEnd = shallowRef(false);
function onSelect(date) {
    if (awaitingEnd.value) {
        awaitingEnd.value = false;
        return;
    }
    range.value = { start: date, end: date };
    awaitingEnd.value = true;
}
const grid = useTemplateRef('grid');
function clear() {
    // `null` keeps the calendar controlled while empty and drops a pending start.
    range.value = null;
    awaitingEnd.value = false;
    // The button turns itself off, so focus moves to the calendar.
    grid.value?.focus();
}
const dayFormat = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
});
function formatDay(date) {
    return dayFormat.format(date.toDate('UTC'));
}
const conflict = computed(() => {
    const value = range.value;
    if (!value || awaitingEnd.value)
        return false;
    return booked.some((day) => day.compare(value.start) >= 0 && day.compare(value.end) <= 0);
});
const summary = computed(() => {
    const value = range.value;
    if (!value)
        return 'Choose the first day of your booking.';
    if (awaitingEnd.value) {
        return `Starts ${formatDay(value.start)}. Choose the last day.`;
    }
    if (conflict.value) {
        return 'This range includes booked days. Choose dates without a strikethrough.';
    }
    // `end` is inclusive, so a one-day booking still counts as one day.
    const days = value.end.compare(value.start) + 1;
    const dates = days === 1
        ? formatDay(value.start)
        : `${formatDay(value.start)} – ${formatDay(value.end)}`;
    return `${dates} · ${String(days)} ${days === 1 ? 'day' : 'days'}`;
});
const canRequest = computed(() => range.value !== null && !awaitingEnd.value && !conflict.value);
const requested = shallowRef(null);
function request() {
    requested.value = summary.value;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(conflict, {});
    __VLS_withDotValue(range, {});
    __VLS_withDotValue(canRequest, {});
    __VLS_withDotValue(requested, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['studio-booking__summary']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "studio-booking" },
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "studio-booking" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['studio-booking']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "studio-booking__header" },
        });
        /** @type {__VLS_StyleScopedClasses['studio-booking__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            ...{ class: "studio-booking__title" },
        });
        /** @type {__VLS_StyleScopedClasses['studio-booking__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "studio-booking__meta" },
        });
        /** @type {__VLS_StyleScopedClasses['studio-booking__meta']} */ ;
    }
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostCalendar | typeof GhostCalendar} */
    GhostCalendar;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        ...{ 'onSelect': {} }, modelValue: (range.value), selectionMode: "range", defaultVisibleMonth: (__VLS_unwrap(visibleMonth, {})), today: (__VLS_unwrap(today, {})), minValue: (__VLS_unwrap(today, {})), isDateDisabled: (isBooked),
    }));
    const __VLS_9 = __VLS_8({
        ...{ 'onSelect': {} },
        modelValue: (range.value),
        selectionMode: "range",
        defaultVisibleMonth: (__VLS_unwrap(visibleMonth, {})),
        today: (__VLS_unwrap(today, {})),
        minValue: (__VLS_unwrap(today, {})),
        isDateDisabled: (isBooked),
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    let __VLS_12;
    const __VLS_13 = {
        /** @type {typeof __VLS_12.select} */
        onSelect: (onSelect),
    };
    void __VLS_13;
    var __VLS_10;
    var __VLS_11;
    const { default: __VLS_14 } = __VLS_nonNull(__VLS_10.slots);
    let __VLS_15;
    /** @ts-ignore @type { | typeof GhostCalendarHeader | typeof GhostCalendarHeader} */
    GhostCalendarHeader;
    // @ts-ignore
    const __VLS_16 = __VLS_asFunctionalComponent1(__VLS_15, new __VLS_15({
        // @ts-ignore
        ...{ class: "studio-booking__nav" },
    }));
    const __VLS_17 = __VLS_16({
        ...{ class: "studio-booking__nav" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_16));
    /** @type {__VLS_StyleScopedClasses['studio-booking__nav']} */ ;
    var __VLS_18;
    const { default: __VLS_20 } = __VLS_nonNull(__VLS_18.slots);
    let __VLS_21;
    /** @ts-ignore @type { | typeof GhostCalendarHeading} */
    GhostCalendarHeading;
    // @ts-ignore
    const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
    // @ts-ignore
    }));
    const __VLS_23 = __VLS_22({}, ...__VLS_functionalComponentArgsRest(__VLS_22));
    let __VLS_26;
    /** @ts-ignore @type { | typeof GhostCalendarPrevButton} */
    GhostCalendarPrevButton;
    // @ts-ignore
    const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
    // @ts-ignore
    }));
    const __VLS_28 = __VLS_27({}, ...__VLS_functionalComponentArgsRest(__VLS_27));
    let __VLS_31;
    /** @ts-ignore @type { | typeof GhostCalendarNextButton} */
    GhostCalendarNextButton;
    // @ts-ignore
    const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
    // @ts-ignore
    }));
    const __VLS_33 = __VLS_32({}, ...__VLS_functionalComponentArgsRest(__VLS_32));
    // @ts-ignore
    [range, visibleMonth, today, today,];
    let __VLS_36;
    /** @ts-ignore @type { | typeof GhostCalendarGrid} */
    GhostCalendarGrid;
    // @ts-ignore
    const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
        // @ts-ignore
        ref: "grid",
    }));
    const __VLS_38 = __VLS_37({
        ref: "grid",
    }, ...__VLS_functionalComponentArgsRest(__VLS_37));
    // @ts-ignore
    [];
    {
        const { footer: __VLS_41 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "studio-booking__footer" },
        });
        /** @type {__VLS_StyleScopedClasses['studio-booking__footer']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "studio-booking__summary" },
            'data-conflict': (conflict.value || undefined),
            role: "status",
            'aria-live': "polite",
        });
        /** @type {__VLS_StyleScopedClasses['studio-booking__summary']} */ ;
        (__VLS_unwrap(summary, {}));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "studio-booking__actions" },
        });
        /** @type {__VLS_StyleScopedClasses['studio-booking__actions']} */ ;
        let __VLS_42;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
            // @ts-ignore
            ...{ 'onClick': {} }, variant: "outline", tone: "neutral", size: "sm", disabled: (range.value === null),
        }));
        const __VLS_44 = __VLS_43({
            ...{ 'onClick': {} },
            variant: "outline",
            tone: "neutral",
            size: "sm",
            disabled: (range.value === null),
        }, ...__VLS_functionalComponentArgsRest(__VLS_43));
        let __VLS_47;
        const __VLS_48 = {
            /** @type {typeof __VLS_47.click} */
            onClick: (clear),
        };
        void __VLS_48;
        var __VLS_45;
        var __VLS_46;
        const { default: __VLS_49 } = __VLS_nonNull(__VLS_45.slots);
        // @ts-ignore
        [range, conflict, summary,];
        let __VLS_50;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_51 = __VLS_asFunctionalComponent1(__VLS_50, new __VLS_50({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", disabled: (!canRequest.value),
        }));
        const __VLS_52 = __VLS_51({
            ...{ 'onClick': {} },
            size: "sm",
            disabled: (!canRequest.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_51));
        let __VLS_55;
        const __VLS_56 = {
            /** @type {typeof __VLS_55.click} */
            onClick: (request),
        };
        void __VLS_56;
        var __VLS_53;
        var __VLS_54;
        const { default: __VLS_57 } = __VLS_nonNull(__VLS_53.slots);
        // @ts-ignore
        [canRequest,];
        if (requested.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "studio-booking__requested" },
            });
            /** @type {__VLS_StyleScopedClasses['studio-booking__requested']} */ ;
            (requested.value);
        }
        // @ts-ignore
        [requested, requested,];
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
