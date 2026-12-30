import { computed, onMounted, shallowRef, useTemplateRef, watch } from 'vue';
import { GhostSegmentedControl, GhostSegmentedControlItem, } from '@ghostvue/themes';
import { GhostScheduler, parseZonedDateTime, } from '@ghostvue/vue';
import '@ghostvue/themes/recipes/scheduler.css';
/*
 * One column for each day. The scheduler shows the days of `range`, so a day,
 * a work week and a week are three ranges from the page, and so would be
 * "next week". All columns share one clock axis: 9:00 AM is at one height.
 *
 * The week is the one in which the clocks go forward in Chicago, on Sunday,
 * March 14. Choose Week: 2:00 to 3:00 AM is hatched in that column. An event
 * moved to it keeps its clock time and its length. Maintenance and On call go
 * past midnight; each is one event that is drawn in two columns.
 */
const zone = 'America/Chicago';
const at = (date, time) => parseZonedDateTime(`2027-03-${String(date).padStart(2, '0')}T${time}[${zone}]`);
const event = (id, title, start, end) => ({ id, title, start, end, editable: true });
const events = shallowRef([
    event('planning', 'Planning', at(8, '09:00'), at(8, '10:30')),
    event('interview', 'Interview', at(8, '10:00'), at(8, '11:00')),
    event('review', 'Design review', at(9, '11:00'), at(9, '12:00')),
    event('workshop', 'Workshop', at(10, '09:00'), at(10, '12:00')),
    event('maintenance', 'Maintenance', at(10, '22:00'), at(11, '10:00')),
    event('support', 'Support hours', at(11, '13:00'), at(11, '15:00')),
    event('demo', 'Demo', at(12, '10:00'), at(12, '11:00')),
    event('on-call', 'On call', at(13, '20:00'), at(14, '12:00')),
]);
/* The first date, and how many days from there. */
const spans = {
    day: { name: 'Day', first: 9, days: 1 },
    'work-week': { name: 'Work week', first: 8, days: 5 },
    week: { name: 'Week', first: 8, days: 7 },
};
const shown = shallowRef('work-week');
const range = computed(() => {
    const { first, days } = spans[shown.value];
    const start = at(first, '00:00');
    // Days, not hours: the day of a clock change has 23 or 25 of them.
    return { start, end: start.add({ days }) };
});
/* Open at 8 AM. Midnight would show a page of empty hours. */
const scheduler = useTemplateRef('scheduler');
const scrollToMorning = () => {
    scheduler.value?.scrollToTime(range.value.start.set({ hour: 8 }));
};
onMounted(scrollToMorning);
watch(shown, scrollToMorning, { flush: 'post' });
function requestReschedule({ eventId, proposed, }) {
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
        ...{ class: "work-week ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['work-week']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostSegmentedControl | typeof GhostSegmentedControl} */
    GhostSegmentedControl;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(shown, {})), 'aria-label': "Days shown", size: "sm",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(shown, {})),
        'aria-label': "Days shown",
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_6 = __VLS_tryAsConstant((__VLS_unwrap(spans, {})));
    for (const [span, value] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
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
        (span.name);
        // @ts-ignore
        [shown, spans,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        id: "work-week-heading",
        ...{ class: "work-week__heading" },
    });
    /** @type {__VLS_StyleScopedClasses['work-week__heading']} */ ;
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostScheduler} */
    GhostScheduler;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        ref: "scheduler", view: "days", 'aria-labelledby': "work-week-heading", events: (__VLS_unwrap(events, {})), timeZone: (__VLS_unwrap(zone, {})), range: (__VLS_unwrap(range, {})), now: (__VLS_unwrap(at, {})(9, '09:40')), requestReschedule: (requestReschedule), portalTo: (portalHost.value ?? 'body'),
    }));
    const __VLS_15 = __VLS_14({
        ref: "scheduler",
        view: "days",
        'aria-labelledby': "work-week-heading",
        events: (__VLS_unwrap(events, {})),
        timeZone: (__VLS_unwrap(zone, {})),
        range: (__VLS_unwrap(range, {})),
        now: (__VLS_unwrap(at, {})(9, '09:40')),
        requestReschedule: (requestReschedule),
        portalTo: (portalHost.value ?? 'body'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_14));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
        ref: "portalHost",
        ...{ class: "ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    // @ts-ignore
    [events, zone, range, at, portalHost,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
