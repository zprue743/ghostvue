import { computed, onMounted, shallowRef, useTemplateRef, watch } from 'vue';
import { GhostSegmentedControl, GhostSegmentedControlItem, } from '@ghostvue/themes';
import { GhostScheduler, parseDate, parseZonedDateTime, } from '@ghostvue/vue';
import '@ghostvue/themes/recipes/scheduler.css';
/*
 * All-day events have dates and no times, so they are a list of their own.
 * Each date counts, the last one too: the conference is on three days. In day
 * columns they are banners over their dates, on the timeline a list above the
 * hours, and in the agenda the first item of each date.
 *
 * They are for reading. The scheduler lets a meeting move onto the holiday,
 * and this page is what refuses it.
 */
const zone = 'America/Chicago';
const at = (date, time) => parseZonedDateTime(`2027-06-${String(date).padStart(2, '0')}T${time}[${zone}]`);
const allDayEvents = [
    {
        // It began the week before, so its banner is open at the start.
        id: 'move',
        title: 'Office move',
        start: parseDate('2027-06-03'),
        end: parseDate('2027-06-07'),
    },
    {
        id: 'conference',
        title: 'Conference',
        start: parseDate('2027-06-08'),
        end: parseDate('2027-06-10'),
    },
    {
        id: 'inventory',
        title: 'Inventory',
        start: parseDate('2027-06-09'),
        end: parseDate('2027-06-09'),
    },
    {
        id: 'holiday',
        title: 'Company holiday',
        start: parseDate('2027-06-11'),
        end: parseDate('2027-06-11'),
    },
];
/* The holiday in this office's zone, for the answer to a move. */
const closed = { start: at(11, '00:00'), end: at(12, '00:00') };
const event = (id, title, start, end) => ({ id, title, start, end, editable: true });
const events = shallowRef([
    event('planning', 'Planning', at(7, '09:00'), at(7, '10:30')),
    event('keynote', 'Keynote', at(8, '09:00'), at(8, '10:00')),
    event('interview', 'Interview', at(8, '11:00'), at(8, '12:00')),
    event('workshop', 'Workshop', at(9, '09:30'), at(9, '12:00')),
    event('review', 'Design review', at(10, '10:00'), at(10, '11:00')),
]);
const views = {
    days: 'Week',
    timeline: 'Tuesday',
    agenda: 'Agenda',
};
const view = shallowRef('days');
const range = computed(() => view.value === 'timeline'
    ? { start: at(8, '08:00'), end: at(8, '18:00') }
    : { start: at(7, '00:00'), end: at(12, '00:00') });
/* Open at 8 AM. Midnight would show a page of empty hours. */
const scheduler = useTemplateRef('scheduler');
const scrollToMorning = () => {
    scheduler.value?.scrollToTime(range.value.start.set({ hour: 8 }));
};
onMounted(scrollToMorning);
watch(view, scrollToMorning, { flush: 'post' });
function requestReschedule({ eventId, proposed, }) {
    if (proposed.end.compare(closed.start) > 0 &&
        proposed.start.compare(closed.end) < 0) {
        return { status: 'rejected', message: 'The office is closed on Friday.' };
    }
    events.value = events.value.map((candidate) => candidate.id === eventId ? { ...candidate, ...proposed } : candidate);
    return { status: 'accepted' };
}
// The editor teleports here, inside the theme scope.
const portalHost = useTemplateRef('portalHost');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(portalHost, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "all-day ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['all-day']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostSegmentedControl | typeof GhostSegmentedControl} */
    GhostSegmentedControl;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(view, {})), 'aria-label': "View", size: "sm",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(view, {})),
        'aria-label': "View",
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_6 = __VLS_tryAsConstant((__VLS_unwrap(views, {})));
    for (const [name, value] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
        GhostSegmentedControlItem;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            key: (value), value: (value),
        }));
        const __VLS_9 = __VLS_8({
            key: (value),
            value: (value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        (name);
        // @ts-ignore
        [view, views,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        id: "all-day-heading",
        ...{ class: "all-day__heading" },
    });
    /** @type {__VLS_StyleScopedClasses['all-day__heading']} */ ;
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostScheduler} */
    GhostScheduler;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        ref: "scheduler", 'aria-labelledby': "all-day-heading", allDayEvents: (__VLS_unwrap(allDayEvents, {})), events: (__VLS_unwrap(events, {})), timeZone: (__VLS_unwrap(zone, {})), range: (__VLS_unwrap(range, {})), view: (__VLS_unwrap(view, {})), requestReschedule: (requestReschedule), portalTo: (portalHost.value ?? 'body'),
    }));
    const __VLS_15 = __VLS_14({
        ref: "scheduler",
        'aria-labelledby': "all-day-heading",
        allDayEvents: (__VLS_unwrap(allDayEvents, {})),
        events: (__VLS_unwrap(events, {})),
        timeZone: (__VLS_unwrap(zone, {})),
        range: (__VLS_unwrap(range, {})),
        view: (__VLS_unwrap(view, {})),
        requestReschedule: (requestReschedule),
        portalTo: (portalHost.value ?? 'body'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_14));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
        ref: "portalHost",
        ...{ class: "ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    // @ts-ignore
    [view, allDayEvents, events, zone, range, portalHost,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
