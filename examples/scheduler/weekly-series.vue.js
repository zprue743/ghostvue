import { computed, onMounted, shallowRef, useTemplateRef } from 'vue';
import { GhostButton, GhostDialog, GhostDialogContent, GhostDialogDescription, GhostDialogOverlay, GhostDialogTitle, GhostSegmentedControl, GhostSegmentedControlItem, } from '@ghostvue/themes';
import { CalendarDate, GhostScheduler, parseZonedDateTime, toZoned, } from '@ghostvue/vue';
import '@ghostvue/themes/recipes/scheduler.css';
/*
 * Two weekly appointments and one that happens once. The scheduler knows only
 * events, so this page makes an event for each week, with its own ID. When
 * one of them is moved, the page asks in its own dialog which weeks to change,
 * and saves the answer. "Never mind" is the `canceled` outcome: the editor
 * keeps its draft and nothing is announced.
 *
 * `start.add({ weeks: n })` keeps the local time when the clocks change: the
 * Monday after March 14, 2027 is still at 9:00 AM. It has two traps:
 *
 * - Always add to the first date, never to the previous one. With months,
 *   January 31 gives February 28, and from there every month gets the 28th.
 * - A time that the clocks skip moves on: 2:30 AM becomes 3:30 AM on that day.
 *
 * Rules with exceptions and end dates (RFC 5545) belong on your server, where
 * invitations and reminders need the same answer.
 */
const zone = 'America/Chicago';
const at = (value) => parseZonedDateTime(`${value}[${zone}]`);
const series = shallowRef([
    {
        id: 'sync',
        title: 'Weekly sync',
        weeks: 12,
        rules: [
            {
                from: 0,
                week: 0,
                start: at('2027-03-01T09:00'),
                end: at('2027-03-01T09:45'),
            },
        ],
        changes: new Map(),
    },
    {
        id: 'stock',
        title: 'Stock count',
        weeks: 12,
        rules: [
            {
                from: 0,
                week: 0,
                start: at('2027-03-04T16:00'),
                end: at('2027-03-04T17:30'),
            },
        ],
        changes: new Map(),
    },
]);
const single = shallowRef([
    {
        id: 'fire-drill',
        title: 'Fire drill',
        start: at('2027-03-10T14:00'),
        end: at('2027-03-10T14:30'),
        editable: true,
    },
]);
/* What a rule gives for one of its weeks, before or after its own `week`. */
function inWeek(rule, week) {
    const start = rule.start.add({ weeks: week - rule.week });
    // The length is elapsed time, as in the scheduler's own editor.
    const milliseconds = rule.end.compare(rule.start);
    return { start, end: start.add({ milliseconds }) };
}
/* Every week of a series. The ID says which week it is, so it is stable. */
function occurrencesOf(entry) {
    const { id, title, weeks, rules, changes } = entry;
    return rules.flatMap((rule, index) => {
        const until = rules[index + 1]?.from ?? weeks;
        return Array.from({ length: until - rule.from }, (_, offset) => {
            const week = rule.from + offset;
            return {
                id: `${id}-${String(week)}`,
                seriesId: id,
                week,
                title,
                editable: true,
                ...(changes.get(week) ?? inWeek(rule, week)),
            };
        });
    });
}
const monday = shallowRef(new CalendarDate(2027, 3, 8));
const range = computed(() => ({
    start: toZoned(monday.value, zone),
    end: toZoned(monday.value.add({ weeks: 1 }), zone),
}));
const occurrences = computed(() => series.value
    .flatMap(occurrencesOf)
    .filter(({ start, end }) => start.compare(range.value.end) < 0 &&
    range.value.start.compare(end) < 0));
const events = computed(() => [
    ...occurrences.value,
    ...single.value,
]);
/* The series after its week `week` was moved to `moved`. */
function change(entry, week, moved, scope) {
    const { rules, changes } = entry;
    if (scope === 'one') {
        return { ...entry, changes: new Map(changes).set(week, moved) };
    }
    const from = scope === 'all' ? 0 : week;
    return {
        ...entry,
        rules: [
            ...rules.filter((rule) => rule.from < from),
            { ...moved, from, week },
        ],
        // Weeks that were moved on their own follow the new rule too.
        changes: new Map([...changes].filter(([changed]) => changed < from)),
    };
}
const asking = shallowRef(false);
const question = shallowRef({ title: '', from: '', to: '' });
let answer;
const timeFormat = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: zone,
});
/* Opens the dialog and waits for a button. Closing it gives `undefined`. */
function askScope(title, request) {
    question.value = {
        title,
        from: timeFormat.format(request.original.start.toDate()),
        to: timeFormat.format(request.proposed.start.toDate()),
    };
    asking.value = true;
    return new Promise((resolve) => {
        answer = resolve;
    });
}
function choose(scope) {
    asking.value = false;
    answer?.(scope);
    answer = undefined;
}
async function requestReschedule(request) {
    const { eventId, proposed } = request;
    const moved = occurrences.value.find(({ id }) => id === eventId);
    if (moved) {
        const scope = await askScope(moved.title, request);
        if (!scope)
            return { status: 'canceled' };
        series.value = series.value.map((entry) => entry.id === moved.seriesId
            ? change(entry, moved.week, proposed, scope)
            : entry);
    }
    else {
        single.value = single.value.map((event) => event.id === eventId ? { ...event, ...proposed } : event);
    }
    return { status: 'accepted' };
}
function showWeek(weeks) {
    monday.value = monday.value.add({ weeks });
}
const dayFormat = new Intl.DateTimeFormat('en-US', {
    dateStyle: 'long',
    timeZone: 'UTC',
});
const view = shallowRef('timeline');
// The timeline of a week starts at midnight, so go to the first morning.
const scheduler = useTemplateRef('scheduler');
onMounted(() => {
    scheduler.value?.scrollToTime(range.value.start.set({ hour: 8 }));
});
// Both dialogs teleport here, inside the theme scope.
const portalHost = useTemplateRef('portalHost');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(dayFormat, {});
    __VLS_withDotValue(monday, {});
    __VLS_withDotValue(portalHost, {});
    __VLS_withDotValue(question, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "weekly-series ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['weekly-series']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "weekly-series__toolbar" },
    });
    /** @type {__VLS_StyleScopedClasses['weekly-series__toolbar']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "weekly-series__weeks" },
    });
    /** @type {__VLS_StyleScopedClasses['weekly-series__weeks']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", tone: "neutral", variant: "outline",
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onClick': {} },
        size: "sm",
        tone: "neutral",
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.click} */
        onClick: (...[$event]) => {
            void $event;
            return (showWeek(-1));
        },
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", tone: "neutral", variant: "outline",
    }));
    const __VLS_10 = __VLS_9({
        ...{ 'onClick': {} },
        size: "sm",
        tone: "neutral",
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    let __VLS_13;
    const __VLS_14 = {
        /** @type {typeof __VLS_13.click} */
        onClick: (...[$event]) => {
            void $event;
            return (showWeek(1));
        },
    };
    void __VLS_14;
    var __VLS_11;
    var __VLS_12;
    const { default: __VLS_15 } = __VLS_nonNull(__VLS_11.slots);
    let __VLS_16;
    /** @ts-ignore @type { | typeof GhostSegmentedControl | typeof GhostSegmentedControl} */
    GhostSegmentedControl;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        modelValue: (__VLS_unwrap(view, {})), 'aria-label': "View", size: "sm",
    }));
    const __VLS_18 = __VLS_17({
        modelValue: (__VLS_unwrap(view, {})),
        'aria-label': "View",
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
    var __VLS_19;
    const { default: __VLS_21 } = __VLS_nonNull(__VLS_19.slots);
    let __VLS_22;
    /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
    GhostSegmentedControlItem;
    // @ts-ignore
    const __VLS_23 = __VLS_asFunctionalComponent1(__VLS_22, new __VLS_22({
        // @ts-ignore
        value: "timeline",
    }));
    const __VLS_24 = __VLS_23({
        value: "timeline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_23));
    var __VLS_25;
    const { default: __VLS_27 } = __VLS_nonNull(__VLS_25.slots);
    // @ts-ignore
    [view,];
    let __VLS_28;
    /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
    GhostSegmentedControlItem;
    // @ts-ignore
    const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new __VLS_28({
        // @ts-ignore
        value: "agenda",
    }));
    const __VLS_30 = __VLS_29({
        value: "agenda",
    }, ...__VLS_functionalComponentArgsRest(__VLS_29));
    var __VLS_31;
    const { default: __VLS_33 } = __VLS_nonNull(__VLS_31.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        role: "status",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        ...{ class: "weekly-series__heading" },
    });
    /** @type {__VLS_StyleScopedClasses['weekly-series__heading']} */ ;
    (dayFormat.value.format(monday.value.toDate('UTC')));
    let __VLS_34;
    /** @ts-ignore @type { | typeof GhostScheduler} */
    GhostScheduler;
    // @ts-ignore
    const __VLS_35 = __VLS_asFunctionalComponent1(__VLS_34, new __VLS_34({
        // @ts-ignore
        ref: "scheduler", 'aria-label': "Appointments of the week", events: (__VLS_unwrap(events, {})), timeZone: (__VLS_unwrap(zone, {})), range: (__VLS_unwrap(range, {})), view: (__VLS_unwrap(view, {})), requestReschedule: (requestReschedule), portalTo: (portalHost.value ?? 'body'),
    }));
    const __VLS_36 = __VLS_35({
        ref: "scheduler",
        'aria-label': "Appointments of the week",
        events: (__VLS_unwrap(events, {})),
        timeZone: (__VLS_unwrap(zone, {})),
        range: (__VLS_unwrap(range, {})),
        view: (__VLS_unwrap(view, {})),
        requestReschedule: (requestReschedule),
        portalTo: (portalHost.value ?? 'body'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_35));
    let __VLS_39;
    /** @ts-ignore @type { | typeof GhostDialog | typeof GhostDialog} */
    GhostDialog;
    // @ts-ignore
    const __VLS_40 = __VLS_asFunctionalComponent1(__VLS_39, new __VLS_39({
        // @ts-ignore
        ...{ 'onUpdate:open': {} }, open: (__VLS_unwrap(asking, {})),
    }));
    const __VLS_41 = __VLS_40({
        ...{ 'onUpdate:open': {} },
        open: (__VLS_unwrap(asking, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_40));
    let __VLS_44;
    const __VLS_45 = {
        /** @type {typeof __VLS_44.'update:open'} */
        'onUpdate:open': (...[$event]) => {
            void $event;
            return (choose());
            // @ts-ignore
            [view, dayFormat, monday, events, zone, range, portalHost, asking,];
        },
    };
    void __VLS_45;
    var __VLS_42;
    var __VLS_43;
    const { default: __VLS_46 } = __VLS_nonNull(__VLS_42.slots);
    let __VLS_47;
    /** @ts-ignore @type { | typeof GhostDialogOverlay} */
    GhostDialogOverlay;
    // @ts-ignore
    const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
        // @ts-ignore
        portalTo: (portalHost.value ?? 'body'),
    }));
    const __VLS_49 = __VLS_48({
        portalTo: (portalHost.value ?? 'body'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_48));
    let __VLS_52;
    /** @ts-ignore @type { | typeof GhostDialogContent | typeof GhostDialogContent} */
    GhostDialogContent;
    // @ts-ignore
    const __VLS_53 = __VLS_asFunctionalComponent1(__VLS_52, new __VLS_52({
        // @ts-ignore
        portalTo: (portalHost.value ?? 'body'),
    }));
    const __VLS_54 = __VLS_53({
        portalTo: (portalHost.value ?? 'body'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_53));
    var __VLS_55;
    const { default: __VLS_57 } = __VLS_nonNull(__VLS_55.slots);
    let __VLS_58;
    /** @ts-ignore @type { | typeof GhostDialogTitle | typeof GhostDialogTitle} */
    GhostDialogTitle;
    // @ts-ignore
    const __VLS_59 = __VLS_asFunctionalComponent1(__VLS_58, new __VLS_58({
    // @ts-ignore
    }));
    const __VLS_60 = __VLS_59({}, ...__VLS_functionalComponentArgsRest(__VLS_59));
    var __VLS_61;
    const { default: __VLS_63 } = __VLS_nonNull(__VLS_61.slots);
    (question.value.title);
    // @ts-ignore
    [portalHost, portalHost, question,];
    let __VLS_64;
    /** @ts-ignore @type { | typeof GhostDialogDescription | typeof GhostDialogDescription} */
    GhostDialogDescription;
    // @ts-ignore
    const __VLS_65 = __VLS_asFunctionalComponent1(__VLS_64, new __VLS_64({
    // @ts-ignore
    }));
    const __VLS_66 = __VLS_65({}, ...__VLS_functionalComponentArgsRest(__VLS_65));
    var __VLS_67;
    const { default: __VLS_69 } = __VLS_nonNull(__VLS_67.slots);
    (question.value.from);
    (question.value.to);
    // @ts-ignore
    [question, question,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "weekly-series__scopes" },
    });
    /** @type {__VLS_StyleScopedClasses['weekly-series__scopes']} */ ;
    let __VLS_70;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_71 = __VLS_asFunctionalComponent1(__VLS_70, new __VLS_70({
        // @ts-ignore
        ...{ 'onClick': {} },
    }));
    const __VLS_72 = __VLS_71({
        ...{ 'onClick': {} },
    }, ...__VLS_functionalComponentArgsRest(__VLS_71));
    let __VLS_75;
    const __VLS_76 = {
        /** @type {typeof __VLS_75.click} */
        onClick: (...[$event]) => {
            void $event;
            return (choose('one'));
            // @ts-ignore
            [];
        },
    };
    void __VLS_76;
    var __VLS_73;
    var __VLS_74;
    const { default: __VLS_77 } = __VLS_nonNull(__VLS_73.slots);
    // @ts-ignore
    [];
    let __VLS_78;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_79 = __VLS_asFunctionalComponent1(__VLS_78, new __VLS_78({
        // @ts-ignore
        ...{ 'onClick': {} }, variant: "outline",
    }));
    const __VLS_80 = __VLS_79({
        ...{ 'onClick': {} },
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_79));
    let __VLS_83;
    const __VLS_84 = {
        /** @type {typeof __VLS_83.click} */
        onClick: (...[$event]) => {
            void $event;
            return (choose('following'));
            // @ts-ignore
            [];
        },
    };
    void __VLS_84;
    var __VLS_81;
    var __VLS_82;
    const { default: __VLS_85 } = __VLS_nonNull(__VLS_81.slots);
    // @ts-ignore
    [];
    let __VLS_86;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_87 = __VLS_asFunctionalComponent1(__VLS_86, new __VLS_86({
        // @ts-ignore
        ...{ 'onClick': {} }, variant: "outline",
    }));
    const __VLS_88 = __VLS_87({
        ...{ 'onClick': {} },
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_87));
    let __VLS_91;
    const __VLS_92 = {
        /** @type {typeof __VLS_91.click} */
        onClick: (...[$event]) => {
            void $event;
            return (choose('all'));
            // @ts-ignore
            [];
        },
    };
    void __VLS_92;
    var __VLS_89;
    var __VLS_90;
    const { default: __VLS_93 } = __VLS_nonNull(__VLS_89.slots);
    // @ts-ignore
    [];
    let __VLS_94;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_95 = __VLS_asFunctionalComponent1(__VLS_94, new __VLS_94({
        // @ts-ignore
        ...{ 'onClick': {} }, tone: "neutral", variant: "ghost",
    }));
    const __VLS_96 = __VLS_95({
        ...{ 'onClick': {} },
        tone: "neutral",
        variant: "ghost",
    }, ...__VLS_functionalComponentArgsRest(__VLS_95));
    let __VLS_99;
    const __VLS_100 = {
        /** @type {typeof __VLS_99.click} */
        onClick: (...[$event]) => {
            void $event;
            return (choose());
            // @ts-ignore
            [];
        },
    };
    void __VLS_100;
    var __VLS_97;
    var __VLS_98;
    const { default: __VLS_101 } = __VLS_nonNull(__VLS_97.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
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
