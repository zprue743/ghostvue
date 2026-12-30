import { shallowRef, useTemplateRef } from 'vue';
import { GhostSegmentedControl, GhostSegmentedControlItem, } from '@ghostvue/themes';
import { GhostScheduler, parseZonedDateTime, } from '@ghostvue/vue';
import '@ghostvue/themes/recipes/scheduler.css';
const zone = 'America/Chicago';
const at = (time) => parseZonedDateTime(`2027-06-08T${time}-05:00[${zone}]`);
const range = {
    start: at('07:00'),
    end: at('18:00'),
};
const meetings = shallowRef([
    {
        id: 'workshop',
        title: 'Workshop',
        room: 'Room 4',
        start: at('09:00'),
        end: at('10:00'),
        editable: true,
    },
    {
        id: 'standup',
        title: 'Standup',
        room: 'Room 2',
        start: at('09:30'),
        end: at('09:45'),
        editable: true,
    },
    {
        id: 'review',
        title: 'Design review',
        room: 'Room 4',
        start: at('11:00'),
        end: at('11:30'),
        editable: true,
    },
    {
        id: 'lunch',
        title: 'Lunch',
        room: 'Cafe',
        start: at('12:00'),
        end: at('13:00'),
    },
    {
        id: 'call',
        title: 'Planning call',
        room: 'Room 4',
        // Stored in UTC by the server; shown at 2:00 PM Chicago time.
        start: parseZonedDateTime('2027-06-08T19:00+00:00[UTC]'),
        end: parseZonedDateTime('2027-06-08T19:45+00:00[UTC]'),
        editable: true,
    },
]);
const policy = shallowRef('team');
const view = shallowRef('timeline');
// The editor and its date picker teleport here, inside the theme scope.
const portalHost = useTemplateRef('portalHost');
const ms = (value) => value.toDate().getTime();
/* The room booking's rule: one meeting per room at a time. */
function roomConflict(request) {
    const moving = meetings.value.find((meeting) => meeting.id === request.eventId);
    if (!moving)
        return undefined;
    return meetings.value.find((meeting) => meeting.id !== moving.id &&
        meeting.room === moving.room &&
        ms(meeting.start) < ms(request.proposed.end) &&
        ms(request.proposed.start) < ms(meeting.end));
}
const timeFormat = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: zone,
});
async function requestReschedule(request) {
    // Stand-in for a network save.
    await new Promise((resolve) => setTimeout(resolve, 400));
    const conflict = policy.value === 'rooms' ? roomConflict(request) : undefined;
    if (conflict) {
        return {
            status: 'rejected',
            message: `${conflict.room} is booked from ${timeFormat.format(conflict.start.toDate())} to ${timeFormat.format(conflict.end.toDate())} for ${conflict.title}.`,
        };
    }
    // Apply the move before answering, so the scheduler reads the new times.
    meetings.value = meetings.value.map((meeting) => meeting.id === request.eventId
        ? { ...meeting, start: request.proposed.start, end: request.proposed.end }
        : meeting);
    return { status: 'accepted' };
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(portalHost, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "team-calendar ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['team-calendar']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "team-calendar__toolbar" },
    });
    /** @type {__VLS_StyleScopedClasses['team-calendar__toolbar']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostSegmentedControl | typeof GhostSegmentedControl} */
    GhostSegmentedControl;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(policy, {})), 'aria-label': "Booking rule", size: "sm",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(policy, {})),
        'aria-label': "Booking rule",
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
        value: "team",
    }));
    const __VLS_8 = __VLS_7({
        value: "team",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    // @ts-ignore
    [policy,];
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
    GhostSegmentedControlItem;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
        // @ts-ignore
        value: "rooms",
    }));
    const __VLS_14 = __VLS_13({
        value: "rooms",
    }, ...__VLS_functionalComponentArgsRest(__VLS_13));
    var __VLS_15;
    const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_18;
    /** @ts-ignore @type { | typeof GhostSegmentedControl | typeof GhostSegmentedControl} */
    GhostSegmentedControl;
    // @ts-ignore
    const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
        // @ts-ignore
        modelValue: (__VLS_unwrap(view, {})), 'aria-label': "View", size: "sm",
    }));
    const __VLS_20 = __VLS_19({
        modelValue: (__VLS_unwrap(view, {})),
        'aria-label': "View",
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_19));
    var __VLS_21;
    const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
    let __VLS_24;
    /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
    GhostSegmentedControlItem;
    // @ts-ignore
    const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
        // @ts-ignore
        value: "timeline",
    }));
    const __VLS_26 = __VLS_25({
        value: "timeline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_25));
    var __VLS_27;
    const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
    // @ts-ignore
    [view,];
    let __VLS_30;
    /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
    GhostSegmentedControlItem;
    // @ts-ignore
    const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
        // @ts-ignore
        value: "agenda",
    }));
    const __VLS_32 = __VLS_31({
        value: "agenda",
    }, ...__VLS_functionalComponentArgsRest(__VLS_31));
    var __VLS_33;
    const { default: __VLS_35 } = __VLS_nonNull(__VLS_33.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        id: "team-calendar-heading",
        ...{ class: "team-calendar__heading" },
    });
    /** @type {__VLS_StyleScopedClasses['team-calendar__heading']} */ ;
    let __VLS_36;
    /** @ts-ignore @type { | typeof GhostScheduler | typeof GhostScheduler} */
    GhostScheduler;
    // @ts-ignore
    const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
        // @ts-ignore
        'aria-labelledby': "team-calendar-heading", events: (__VLS_unwrap(meetings, {})), timeZone: (__VLS_unwrap(zone, {})), range: (__VLS_unwrap(range, {})), view: (__VLS_unwrap(view, {})), requestReschedule: (requestReschedule), portalTo: (portalHost.value ?? 'body'),
    }));
    const __VLS_38 = __VLS_37({
        'aria-labelledby': "team-calendar-heading",
        events: (__VLS_unwrap(meetings, {})),
        timeZone: (__VLS_unwrap(zone, {})),
        range: (__VLS_unwrap(range, {})),
        view: (__VLS_unwrap(view, {})),
        requestReschedule: (requestReschedule),
        portalTo: (portalHost.value ?? 'body'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_37));
    var __VLS_39;
    const { default: __VLS_41 } = __VLS_nonNull(__VLS_39.slots);
    {
        const { event: __VLS_42 } = __VLS_nonNull(__VLS_39.slots);
        const [{ event }] = __VLS_vSlot(__VLS_nonNull(__VLS_42));
        (event.title);
        (' ');
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "team-calendar__room" },
        });
        /** @type {__VLS_StyleScopedClasses['team-calendar__room']} */ ;
        (event.room);
        // @ts-ignore
        [view, meetings, zone, range, portalHost,];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
        ref: "portalHost",
        ...{ class: "ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
