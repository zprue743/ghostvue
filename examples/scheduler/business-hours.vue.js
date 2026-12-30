import { computed, onMounted, shallowRef, useTemplateRef } from 'vue';
import { GhostButton, GhostSegmentedControl, GhostSegmentedControlItem, GhostSelect, GhostSelectContent, GhostSelectOption, GhostSelectTrigger, GhostSelectValue, } from '@ghostvue/themes';
import { GhostScheduler, parseZonedDateTime, } from '@ghostvue/vue';
import '@ghostvue/themes/recipes/scheduler.css';
/*
 * A support desk in Chicago that is open from 8 AM to 6 PM on weekdays, in
 * the week the clocks go forward (Sunday, March 14, 2027). The page works
 * out each closed time in the desk's own zone and passes the instants as
 * `shadedIntervals`. Choosing another display zone rewrites the text, but
 * the shading, the calls and the scroll position stay where they are,
 * because they are instants. The page calls `scrollToTime` when it mounts,
 * so it opens shortly before the first opening. The scheduler has no booking
 * rules: this page rejects a call while the desk is closed.
 */
const deskZone = 'America/Chicago';
/** A wall-clock time in Chicago; the parser finds its offset. */
const desk = (value) => parseZonedDateTime(`${value}[${deskZone}]`);
const range = { start: desk('2027-03-11T00:00'), end: desk('2027-03-18T00:00') };
/*
 * `add` and `set` keep the wall clock of the desk's zone, so 8 AM stays 8 AM
 * after the clocks change. The elapsed time from one opening to the next
 * does not stay the same.
 */
const days = Array.from({ length: 7 }, (_, index) => range.start.add({ days: index }));
const isWeekend = (day) => {
    const weekday = new Date(Date.UTC(day.year, day.month - 1, day.day));
    return weekday.getUTCDay() % 6 === 0;
};
const openings = days
    .filter((day) => !isWeekend(day))
    .map((day) => ({ start: day.set({ hour: 8 }), end: day.set({ hour: 18 }) }));
/* The time between two openings, and before the first and after the last. */
const closed = [
    range.start,
    ...openings.map((opening) => opening.end),
].map((start, index) => ({
    label: 'Desk closed',
    start,
    end: openings[index]?.start ?? range.end,
}));
const calls = shallowRef([
    {
        id: 'onboarding',
        title: 'Onboarding call',
        start: desk('2027-03-11T09:00'),
        end: desk('2027-03-11T10:00'),
        editable: true,
    },
    {
        id: 'renewal',
        title: 'Renewal review',
        start: desk('2027-03-12T08:30'),
        end: desk('2027-03-12T10:00'),
        editable: true,
    },
    {
        id: 'patch',
        title: 'Emergency patch',
        start: desk('2027-03-14T00:30'),
        end: desk('2027-03-14T04:00'),
    },
    {
        id: 'planning',
        title: 'Weekly planning',
        start: desk('2027-03-15T08:30'),
        end: desk('2027-03-15T09:30'),
        editable: true,
    },
]);
const zones = [
    { value: 'America/Chicago', label: 'Chicago' },
    { value: 'Europe/London', label: 'London' },
    { value: 'Asia/Kolkata', label: 'Kolkata' },
    { value: 'Asia/Tokyo', label: 'Tokyo' },
];
const timeZone = shallowRef(deskZone);
const zoneLabel = computed(() => zones.find((zone) => zone.value === timeZone.value)?.label);
const view = shallowRef('timeline');
const scheduler = useTemplateRef('scheduler');
// The editor teleports here, inside the theme scope.
const portalHost = useTemplateRef('portalHost');
function goTo(value) {
    scheduler.value?.scrollToTime(desk(value));
}
onMounted(() => {
    goTo('2027-03-11T06:00');
});
function requestReschedule(request) {
    const { start, end } = request.proposed;
    const open = openings.some((opening) => opening.start.compare(start) <= 0 && end.compare(opening.end) <= 0);
    if (!open) {
        return { status: 'rejected', message: 'The desk is closed at that time.' };
    }
    calls.value = calls.value.map((call) => call.id === request.eventId ? { ...call, start, end } : call);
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
        ...{ class: "business-hours ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['business-hours']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "business-hours__toolbar" },
    });
    /** @type {__VLS_StyleScopedClasses['business-hours__toolbar']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
    GhostSelect;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(timeZone, {})),
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(timeZone, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
    GhostSelectTrigger;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        size: "sm", 'aria-label': (`Display time zone: ${__VLS_unwrap(zoneLabel, {})}`),
    }));
    const __VLS_8 = __VLS_7({
        size: "sm",
        'aria-label': (`Display time zone: ${__VLS_unwrap(zoneLabel, {})}`),
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostSelectValue} */
    GhostSelectValue;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    // @ts-ignore
    }));
    const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
    // @ts-ignore
    [timeZone, zoneLabel,];
    let __VLS_17;
    /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
    GhostSelectContent;
    // @ts-ignore
    const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
    // @ts-ignore
    }));
    const __VLS_19 = __VLS_18({}, ...__VLS_functionalComponentArgsRest(__VLS_18));
    var __VLS_20;
    const { default: __VLS_22 } = __VLS_nonNull(__VLS_20.slots);
    const __VLS_23 = __VLS_tryAsConstant((__VLS_unwrap(zones, {})));
    for (const [zone] of __VLS_vFor(__VLS_nonNull(__VLS_23))) {
        let __VLS_24;
        /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
        GhostSelectOption;
        // @ts-ignore
        const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
            // @ts-ignore
            key: (zone.value), value: (zone.value),
        }));
        const __VLS_26 = __VLS_25({
            key: (zone.value),
            value: (zone.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_25));
        var __VLS_27;
        const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
        (zone.label);
        // @ts-ignore
        [zones,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_30;
    /** @ts-ignore @type { | typeof GhostSegmentedControl | typeof GhostSegmentedControl} */
    GhostSegmentedControl;
    // @ts-ignore
    const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
        // @ts-ignore
        modelValue: (__VLS_unwrap(view, {})), 'aria-label': "View", size: "sm",
    }));
    const __VLS_32 = __VLS_31({
        modelValue: (__VLS_unwrap(view, {})),
        'aria-label': "View",
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_31));
    var __VLS_33;
    const { default: __VLS_35 } = __VLS_nonNull(__VLS_33.slots);
    let __VLS_36;
    /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
    GhostSegmentedControlItem;
    // @ts-ignore
    const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
        // @ts-ignore
        value: "timeline",
    }));
    const __VLS_38 = __VLS_37({
        value: "timeline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_37));
    var __VLS_39;
    const { default: __VLS_41 } = __VLS_nonNull(__VLS_39.slots);
    // @ts-ignore
    [view,];
    let __VLS_42;
    /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
    GhostSegmentedControlItem;
    // @ts-ignore
    const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
        // @ts-ignore
        value: "agenda",
    }));
    const __VLS_44 = __VLS_43({
        value: "agenda",
    }, ...__VLS_functionalComponentArgsRest(__VLS_43));
    var __VLS_45;
    const { default: __VLS_47 } = __VLS_nonNull(__VLS_45.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_48;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_49 = __VLS_asFunctionalComponent1(__VLS_48, new __VLS_48({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", tone: "neutral", variant: "outline",
    }));
    const __VLS_50 = __VLS_49({
        ...{ 'onClick': {} },
        size: "sm",
        tone: "neutral",
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_49));
    let __VLS_53;
    const __VLS_54 = {
        /** @type {typeof __VLS_53.click} */
        onClick: (...[$event]) => {
            void $event;
            return (goTo('2027-03-12T06:00'));
            // @ts-ignore
            [];
        },
    };
    void __VLS_54;
    var __VLS_51;
    var __VLS_52;
    const { default: __VLS_55 } = __VLS_nonNull(__VLS_51.slots);
    // @ts-ignore
    [];
    let __VLS_56;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_57 = __VLS_asFunctionalComponent1(__VLS_56, new __VLS_56({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", tone: "neutral", variant: "outline",
    }));
    const __VLS_58 = __VLS_57({
        ...{ 'onClick': {} },
        size: "sm",
        tone: "neutral",
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_57));
    let __VLS_61;
    const __VLS_62 = {
        /** @type {typeof __VLS_61.click} */
        onClick: (...[$event]) => {
            void $event;
            return (goTo('2027-03-15T06:00'));
            // @ts-ignore
            [];
        },
    };
    void __VLS_62;
    var __VLS_59;
    var __VLS_60;
    const { default: __VLS_63 } = __VLS_nonNull(__VLS_59.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        id: "business-hours-heading",
        ...{ class: "business-hours__heading" },
    });
    /** @type {__VLS_StyleScopedClasses['business-hours__heading']} */ ;
    let __VLS_64;
    /** @ts-ignore @type { | typeof GhostScheduler} */
    GhostScheduler;
    // @ts-ignore
    const __VLS_65 = __VLS_asFunctionalComponent1(__VLS_64, new __VLS_64({
        // @ts-ignore
        ref: "scheduler", 'aria-labelledby': "business-hours-heading", events: (__VLS_unwrap(calls, {})), timeZone: (__VLS_unwrap(timeZone, {})), range: (__VLS_unwrap(range, {})), view: (__VLS_unwrap(view, {})), shadedIntervals: (__VLS_unwrap(closed, {})), requestReschedule: (requestReschedule), portalTo: (portalHost.value ?? 'body'),
    }));
    const __VLS_66 = __VLS_65({
        ref: "scheduler",
        'aria-labelledby': "business-hours-heading",
        events: (__VLS_unwrap(calls, {})),
        timeZone: (__VLS_unwrap(timeZone, {})),
        range: (__VLS_unwrap(range, {})),
        view: (__VLS_unwrap(view, {})),
        shadedIntervals: (__VLS_unwrap(closed, {})),
        requestReschedule: (requestReschedule),
        portalTo: (portalHost.value ?? 'body'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_65));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
        ref: "portalHost",
        ...{ class: "ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    // @ts-ignore
    [timeZone, view, calls, range, closed, portalHost,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
