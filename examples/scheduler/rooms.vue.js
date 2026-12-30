import { shallowRef, useTemplateRef } from 'vue';
import { GhostSegmentedControl, GhostSegmentedControlItem, } from '@ghostvue/themes';
import { GhostScheduler, parseZonedDateTime, } from '@ghostvue/vue';
import '@ghostvue/themes/recipes/scheduler.css';
const zone = 'America/Chicago';
const at = (time) => parseZonedDateTime(`2027-06-08T${time}[${zone}]`);
const range = { start: at('08:00'), end: at('17:00') };
const rooms = [
    { id: 'a', title: 'Room A' },
    { id: 'b', title: 'Room B' },
    { id: 'c', title: 'Room C' },
];
const booking = (id, room, title, start, end) => ({
    id,
    room,
    title,
    start: at(start),
    end: at(end),
    editable: true,
});
const bookings = shallowRef([
    booking('workshop', 'a', 'Workshop', '09:00', '11:00'),
    booking('interview', 'a', 'Interview', '13:00', '14:00'),
    booking('standup', 'b', 'Standup', '09:30', '10:00'),
    booking('review', 'b', 'Design review', '10:30', '12:00'),
    booking('demo', 'c', 'Demo', '14:00', '15:30'),
]);
/* Without a `resourceId` it would be shaded in every room. */
const cleaning = {
    label: 'Cleaning',
    start: at('11:00'),
    end: at('13:00'),
    resourceId: 'c',
};
const roomOf = (item) => item.room;
const view = shallowRef('timeline');
const reject = (message) => ({
    status: 'rejected',
    message,
});
function requestReschedule({ eventId, proposed, resource, }) {
    // Always present here, because `resources` is supplied.
    const room = resource?.proposed ?? '';
    const meets = (other) => proposed.start.compare(other.end) < 0 &&
        other.start.compare(proposed.end) < 0;
    if (room === cleaning.resourceId && meets(cleaning)) {
        return reject('Room C is being cleaned at that time.');
    }
    const taken = bookings.value.find((other) => other.id !== eventId && other.room === room && meets(other));
    if (taken)
        return reject(`${taken.title} has that room then.`);
    // The room is saved with the times.
    bookings.value = bookings.value.map((item) => item.id === eventId ? { ...item, ...proposed, room } : item);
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
        ...{ class: "rooms ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['rooms']} */ ;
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
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
    GhostSegmentedControlItem;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        value: "timeline",
    }));
    const __VLS_8 = __VLS_7({
        value: "timeline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    // @ts-ignore
    [view,];
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
    GhostSegmentedControlItem;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
        // @ts-ignore
        value: "agenda",
    }));
    const __VLS_14 = __VLS_13({
        value: "agenda",
    }, ...__VLS_functionalComponentArgsRest(__VLS_13));
    var __VLS_15;
    const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        id: "rooms-heading",
        ...{ class: "rooms__heading" },
    });
    /** @type {__VLS_StyleScopedClasses['rooms__heading']} */ ;
    let __VLS_18;
    /** @ts-ignore @type { | typeof GhostScheduler} */
    GhostScheduler;
    // @ts-ignore
    const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
        // @ts-ignore
        'aria-labelledby': "rooms-heading", events: (__VLS_unwrap(bookings, {})), timeZone: (__VLS_unwrap(zone, {})), range: (__VLS_unwrap(range, {})), view: (__VLS_unwrap(view, {})), resources: (__VLS_unwrap(rooms, {})), eventResource: (__VLS_unwrap(roomOf, {})), reassignable: true, shadedIntervals: ([__VLS_unwrap(cleaning, {})]), requestReschedule: (requestReschedule), portalTo: (portalHost.value ?? 'body'),
    }));
    const __VLS_20 = __VLS_19({
        'aria-labelledby': "rooms-heading",
        events: (__VLS_unwrap(bookings, {})),
        timeZone: (__VLS_unwrap(zone, {})),
        range: (__VLS_unwrap(range, {})),
        view: (__VLS_unwrap(view, {})),
        resources: (__VLS_unwrap(rooms, {})),
        eventResource: (__VLS_unwrap(roomOf, {})),
        reassignable: true,
        shadedIntervals: ([__VLS_unwrap(cleaning, {})]),
        requestReschedule: (requestReschedule),
        portalTo: (portalHost.value ?? 'body'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_19));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
        ref: "portalHost",
        ...{ class: "ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    // @ts-ignore
    [view, bookings, zone, range, rooms, roomOf, cleaning, portalHost,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
