import { shallowRef, useTemplateRef } from 'vue';
import { GhostSegmentedControl, GhostSegmentedControlItem, } from '@ghostvue/themes';
import { GhostScheduler, parseZonedDateTime, } from '@ghostvue/vue';
import '@ghostvue/themes/recipes/scheduler.css';
/*
 * A working week in America/Chicago that ends on Sunday, November 7, 2027, when the
 * clocks go back at 2:00 AM. The axis gives every elapsed hour the same
 * height, so Sunday is 25 hours tall and 1:00 AM appears twice with its
 * offsets. Switching the display zone rewrites the text, hour labels and
 * agenda days, but never moves an event: its instant and its position on
 * the elapsed axis stay the same. Reschedule asks which 1:30 AM is meant
 * when a typed time occurs twice. The opt-in scheduler recipe draws the
 * timeline, the clock-change marker and the agenda; only the toolbar layout
 * is styled below.
 */
const range = {
    start: parseZonedDateTime('2027-11-01T07:00-05:00[America/Chicago]'),
    end: parseZonedDateTime('2027-11-08T00:00-06:00[America/Chicago]'),
};
const chicago = (value) => parseZonedDateTime(`${value}[America/Chicago]`);
const standups = [1, 2, 3, 4, 5].map((day) => ({
    id: `standup-${String(day)}`,
    title: 'Standup',
    start: chicago(`2027-11-0${String(day)}T09:30-05:00`),
    end: chicago(`2027-11-0${String(day)}T09:45-05:00`),
    editable: true,
}));
const events = shallowRef([
    ...standups,
    {
        id: 'release',
        title: 'Release',
        start: chicago('2027-11-06T10:00-05:00'),
        end: chicago('2027-11-06T11:00-05:00'),
        editable: true,
    },
    {
        id: 'backup',
        title: 'Backup',
        // The first 1:30 AM; it ends at the second 1:30 AM, one hour later.
        start: chicago('2027-11-07T01:30-05:00'),
        end: chicago('2027-11-07T01:30-06:00'),
        editable: true,
    },
    {
        id: 'reindex',
        title: 'Search reindex',
        // The second 1:30 AM, one elapsed hour after the backup starts.
        start: chicago('2027-11-07T01:30-06:00'),
        end: chicago('2027-11-07T02:00-06:00'),
        editable: true,
    },
    {
        id: 'handoff',
        title: 'On-call handoff',
        start: chicago('2027-11-07T09:00-06:00'),
        end: chicago('2027-11-07T09:30-06:00'),
    },
]);
const zones = [
    { value: 'America/Chicago', label: 'Chicago' },
    { value: 'Europe/London', label: 'London' },
    { value: 'Asia/Tokyo', label: 'Tokyo' },
];
const timeZone = shallowRef('America/Chicago');
const view = shallowRef('timeline');
const portalHost = useTemplateRef('portalHost');
function requestReschedule(request) {
    // The app stores whatever instant was proposed; offsets travel with it.
    events.value = events.value.map((event) => event.id === request.eventId
        ? { ...event, start: request.proposed.start, end: request.proposed.end }
        : event);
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
        ...{ class: "clock-change-week ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['clock-change-week']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "clock-change-week__toolbar" },
    });
    /** @type {__VLS_StyleScopedClasses['clock-change-week__toolbar']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostSegmentedControl | typeof GhostSegmentedControl} */
    GhostSegmentedControl;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(timeZone, {})), 'aria-label': "Display time zone", size: "sm",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(timeZone, {})),
        'aria-label': "Display time zone",
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_6 = __VLS_tryAsConstant((__VLS_unwrap(zones, {})));
    for (const [zone] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
        GhostSegmentedControlItem;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            key: (zone.value), value: (zone.value),
        }));
        const __VLS_9 = __VLS_8({
            key: (zone.value),
            value: (zone.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        (zone.label);
        // @ts-ignore
        [timeZone, zones,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostSegmentedControl | typeof GhostSegmentedControl} */
    GhostSegmentedControl;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        modelValue: (__VLS_unwrap(view, {})), 'aria-label': "View", size: "sm",
    }));
    const __VLS_15 = __VLS_14({
        modelValue: (__VLS_unwrap(view, {})),
        'aria-label': "View",
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_14));
    var __VLS_16;
    const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
    let __VLS_19;
    /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
    GhostSegmentedControlItem;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
        // @ts-ignore
        value: "timeline",
    }));
    const __VLS_21 = __VLS_20({
        value: "timeline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_20));
    var __VLS_22;
    const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
    // @ts-ignore
    [view,];
    let __VLS_25;
    /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
    GhostSegmentedControlItem;
    // @ts-ignore
    const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
        // @ts-ignore
        value: "agenda",
    }));
    const __VLS_27 = __VLS_26({
        value: "agenda",
    }, ...__VLS_functionalComponentArgsRest(__VLS_26));
    var __VLS_28;
    const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        id: "clock-change-week-heading",
        ...{ class: "clock-change-week__heading" },
    });
    /** @type {__VLS_StyleScopedClasses['clock-change-week__heading']} */ ;
    let __VLS_31;
    /** @ts-ignore @type { | typeof GhostScheduler} */
    GhostScheduler;
    // @ts-ignore
    const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
        // @ts-ignore
        'aria-labelledby': "clock-change-week-heading", events: (__VLS_unwrap(events, {})), timeZone: (__VLS_unwrap(timeZone, {})), range: (__VLS_unwrap(range, {})), view: (__VLS_unwrap(view, {})), requestReschedule: (requestReschedule), portalTo: (portalHost.value ?? 'body'),
    }));
    const __VLS_33 = __VLS_32({
        'aria-labelledby': "clock-change-week-heading",
        events: (__VLS_unwrap(events, {})),
        timeZone: (__VLS_unwrap(timeZone, {})),
        range: (__VLS_unwrap(range, {})),
        view: (__VLS_unwrap(view, {})),
        requestReschedule: (requestReschedule),
        portalTo: (portalHost.value ?? 'body'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_32));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
        ref: "portalHost",
        ...{ class: "ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    // @ts-ignore
    [timeZone, view, events, range, portalHost,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
