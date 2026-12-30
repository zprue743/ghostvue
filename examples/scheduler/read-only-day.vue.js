import { GhostScheduler, parseZonedDateTime, } from '@ghostvue/vue';
import '@ghostvue/themes/recipes/scheduler.css';
/*
 * A read-only day on an elapsed-time axis. Without requestReschedule no
 * event offers Reschedule; the timeline is still one Tab stop whose rows
 * read their title, times and overlaps. Overlapping events sit side by side
 * in lanes, and the app-supplied selected interval is drawn as a band and
 * described with the zone label. The opt-in scheduler recipe styles it
 * inside the theme scope.
 */
const zone = 'America/Chicago';
const at = (time) => parseZonedDateTime(`2027-06-08T${time}-05:00[${zone}]`);
const range = { start: at('08:00'), end: at('15:00') };
const events = [
    { id: 'workshop', title: 'Workshop', start: at('09:00'), end: at('10:00') },
    { id: 'standup', title: 'Standup', start: at('09:30'), end: at('09:45') },
    { id: 'interview', title: 'Interview', start: at('09:30'), end: at('10:30') },
    {
        id: 'review',
        title: 'Design review',
        start: at('11:00'),
        end: at('11:30'),
    },
    { id: 'lunch', title: 'Lunch', start: at('12:00'), end: at('13:00') },
    { id: 'call', title: 'Planning call', start: at('14:00'), end: at('14:45') },
];
// The app's selection: a free slot it is offering. Display only.
const selectedInterval = { start: at('10:30'), end: at('11:00') };
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "read-only-day ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['read-only-day']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        id: "read-only-day-heading",
        ...{ class: "read-only-day__heading" },
    });
    /** @type {__VLS_StyleScopedClasses['read-only-day__heading']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostScheduler} */
    GhostScheduler;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        'aria-labelledby': "read-only-day-heading", events: (__VLS_unwrap(events, {})), timeZone: (__VLS_unwrap(zone, {})), range: (__VLS_unwrap(range, {})), selectedInterval: (__VLS_unwrap(selectedInterval, {})),
    }));
    const __VLS_2 = __VLS_1({
        'aria-labelledby': "read-only-day-heading",
        events: (__VLS_unwrap(events, {})),
        timeZone: (__VLS_unwrap(zone, {})),
        range: (__VLS_unwrap(range, {})),
        selectedInterval: (__VLS_unwrap(selectedInterval, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    // @ts-ignore
    [events, zone, range, selectedInterval,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
