import { computed, shallowRef, useTemplateRef } from 'vue';
import { GhostCalendar, GhostCalendarGrid, GhostCalendarHeader, GhostCalendarHeading, GhostCalendarNextButton, GhostCalendarPrevButton, } from '@ghostvue/themes';
import { CalendarDate, GhostScheduler, parseZonedDateTime, toZoned, } from '@ghostvue/vue';
import '@ghostvue/themes/recipes/scheduler.css';
/*
 * A month of bookings for a community hall. The month is a `GhostCalendar`
 * whose `cell` slot shows the first titles of each day. Choosing a day sets
 * the `range` of the scheduler below, which lists that day as an agenda with
 * Reschedule. A booking that moves to another day takes both views with it.
 *
 * `cellText` puts the text that a day shows into its name, so a screen reader
 * reads it and "click Yoga" works by voice. Titles in a cell cannot be dragged
 * or focused: the status line says how many bookings the chosen day has, and
 * the agenda has everything else.
 */
const zone = 'America/Chicago';
const at = (value) => parseZonedDateTime(`${value}[${zone}]`);
function booking(id, title, start, end) {
    return { id, title, start: at(start), end: at(end), editable: true };
}
const bookings = shallowRef([
    booking('choir-1', 'Choir', '2027-12-01T18:30', '2027-12-01T20:00'),
    booking('market', 'Winter market', '2027-12-04T10:00', '2027-12-04T16:00'),
    booking('choir-2', 'Choir', '2027-12-08T18:30', '2027-12-08T20:00'),
    booking('first-aid', 'First aid', '2027-12-11T09:00', '2027-12-11T12:00'),
    booking('yoga', 'Yoga', '2027-12-15T08:00', '2027-12-15T09:00'),
    booking('lunch', 'Seniors lunch', '2027-12-15T11:30', '2027-12-15T13:30'),
    booking('council', 'Council', '2027-12-15T16:00', '2027-12-15T17:30'),
    booking('choir-3', 'Choir', '2027-12-15T18:30', '2027-12-15T20:00'),
    booking('concert', 'Concert', '2027-12-18T19:00', '2027-12-18T21:30'),
    booking('blood', 'Blood drive', '2027-12-21T09:00', '2027-12-21T15:00'),
    // Over midnight, so it belongs to two days, in two years.
    booking('party', 'New Year party', '2027-12-31T21:00', '2028-01-01T01:00'),
    booking('swap', 'Toy swap', '2028-01-08T10:00', '2028-01-08T13:00'),
]);
// A fixed "today" keeps the demo, its tests, and its screenshots stable.
const today = new CalendarDate(2027, 12, 14);
const day = shallowRef(new CalendarDate(2027, 12, 15));
const month = shallowRef(new CalendarDate(2027, 12, 1));
/*
 * Local midnight to the next one. `toZoned` finds both, so a day on which the
 * clocks change is 23 or 25 hours long here too.
 */
function wholeDay(date) {
    return {
        start: toZoned(date, zone),
        end: toZoned(date.add({ days: 1 }), zone),
    };
}
const range = computed(() => wholeDay(day.value));
function bookingsOn(date) {
    const { start, end } = wholeDay(date);
    return bookings.value
        .filter((entry) => entry.start.compare(end) < 0 && start.compare(entry.end) < 0)
        .sort((a, b) => a.start.compare(b.start));
}
/* The parts of the text that a day shows, and that its name has too. */
function partsOf(date) {
    const titles = bookingsOn(date).map((entry) => entry.title);
    if (titles.length === 0)
        return [];
    const more = titles.length > 2 ? [`${String(titles.length - 2)} more`] : [];
    return [String(date.day), ...titles.slice(0, 2), ...more];
}
const dayFormat = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
});
const summary = computed(() => {
    const count = bookingsOn(day.value).length;
    const text = count === 0
        ? 'no bookings'
        : count === 1
            ? '1 booking'
            : `${String(count)} bookings`;
    return `${dayFormat.format(day.value.toDate('UTC'))}: ${text}.`;
});
function requestReschedule(request) {
    const { start, end } = request.proposed;
    bookings.value = bookings.value.map((entry) => entry.id === request.eventId ? { ...entry, start, end } : entry);
    // Follow the booking, so that focus can go to it on its new day.
    day.value = new CalendarDate(start.year, start.month, start.day);
    month.value = day.value.set({ day: 1 });
    return { status: 'accepted' };
}
// The editor and its date picker teleport here, inside the theme scope.
const portalHost = useTemplateRef('portalHost');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(portalHost, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "month-overview-frame ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['month-overview-frame']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "month-overview" },
    });
    /** @type {__VLS_StyleScopedClasses['month-overview']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCalendar | typeof GhostCalendar} */
    GhostCalendar;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(day, {})), visibleMonth: (__VLS_unwrap(month, {})), ...{ class: "month-overview__calendar" }, today: (__VLS_unwrap(today, {})),
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(day, {})),
        visibleMonth: (__VLS_unwrap(month, {})),
        ...{ class: "month-overview__calendar" },
        today: (__VLS_unwrap(today, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['month-overview__calendar']} */ ;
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
    /** @ts-ignore @type { | typeof GhostCalendarHeading} */
    GhostCalendarHeading;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    // @ts-ignore
    }));
    const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
    let __VLS_17;
    /** @ts-ignore @type { | typeof GhostCalendarPrevButton} */
    GhostCalendarPrevButton;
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
    [day, month, today,];
    let __VLS_27;
    /** @ts-ignore @type { | typeof GhostCalendarGrid | typeof GhostCalendarGrid} */
    GhostCalendarGrid;
    // @ts-ignore
    const __VLS_28 = __VLS_asFunctionalComponent1(__VLS_27, new __VLS_27({
        // @ts-ignore
        cellText: (({ date }) => partsOf(date).join(' ')),
    }));
    const __VLS_29 = __VLS_28({
        cellText: (({ date }) => partsOf(date).join(' ')),
    }, ...__VLS_functionalComponentArgsRest(__VLS_28));
    var __VLS_30;
    const { default: __VLS_32 } = __VLS_nonNull(__VLS_30.slots);
    {
        const { cell: __VLS_33 } = __VLS_nonNull(__VLS_30.slots);
        const [{ date }] = __VLS_vSlot(__VLS_nonNull(__VLS_33));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "month-overview__day" },
            'aria-hidden': "true",
        });
        /** @type {__VLS_StyleScopedClasses['month-overview__day']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        (date.day);
        const __VLS_34 = __VLS_tryAsConstant((partsOf(date).slice(1)));
        for (const [part, index] of __VLS_vFor(__VLS_nonNull(__VLS_34))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                key: (index),
            });
            (' ');
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "month-overview__title" },
            });
            /** @type {__VLS_StyleScopedClasses['month-overview__title']} */ ;
            (part);
            // @ts-ignore
            [];
        }
        if (partsOf(date).length > 0) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
                ...{ class: "month-overview__mark" },
            });
            /** @type {__VLS_StyleScopedClasses['month-overview__mark']} */ ;
        }
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "month-overview__summary" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['month-overview__summary']} */ ;
    (__VLS_unwrap(summary, {}));
    let __VLS_35;
    /** @ts-ignore @type { | typeof GhostScheduler} */
    GhostScheduler;
    // @ts-ignore
    const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
        // @ts-ignore
        'aria-label': "Bookings of the chosen day", view: "agenda", events: (__VLS_unwrap(bookings, {})), timeZone: (__VLS_unwrap(zone, {})), range: (__VLS_unwrap(range, {})), requestReschedule: (requestReschedule), portalTo: (portalHost.value ?? 'body'),
    }));
    const __VLS_37 = __VLS_36({
        'aria-label': "Bookings of the chosen day",
        view: "agenda",
        events: (__VLS_unwrap(bookings, {})),
        timeZone: (__VLS_unwrap(zone, {})),
        range: (__VLS_unwrap(range, {})),
        requestReschedule: (requestReschedule),
        portalTo: (portalHost.value ?? 'body'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_36));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
        ref: "portalHost",
        ...{ class: "ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    // @ts-ignore
    [summary, bookings, zone, range, portalHost,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
