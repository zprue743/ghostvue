import { computed, shallowRef, useTemplateRef } from 'vue';
import { GhostSegmentedControl, GhostSegmentedControlItem, } from '@ghostvue/themes';
import { GhostScheduler, parseZonedDateTime, } from '@ghostvue/vue';
import '@ghostvue/themes/recipes/scheduler.css';
const zone = 'America/Chicago';
const at = (value) => parseZonedDateTime(`2027-03-14T${value}[${zone}]`);
const range = {
    start: at('00:00-06:00'),
    end: at('09:00-05:00'),
};
const rackNames = {
    'rack-a': 'Rack A',
    'rack-b': 'Rack B',
};
const jobs = shallowRef([
    {
        id: 'deploy',
        title: 'Night deploy',
        rack: 'rack-a',
        start: at('00:00-06:00'),
        end: at('01:30-06:00'),
        editable: true,
    },
    {
        id: 'backup',
        title: 'Backup',
        rack: 'rack-b',
        start: at('00:30-06:00'),
        end: at('01:30-06:00'),
        editable: true,
    },
    {
        id: 'reindex',
        title: 'Search reindex',
        rack: 'rack-a',
        start: at('04:00-05:00'),
        end: at('05:00-05:00'),
        editable: true,
    },
    {
        id: 'patching',
        title: 'Patching',
        rack: 'rack-b',
        start: at('06:00-05:00'),
        end: at('07:30-05:00'),
    },
]);
const view = shallowRef('timeline');
// The editor teleports here, inside the theme scope.
const portalHost = useTemplateRef('portalHost');
const ms = (value) => value.toDate().getTime();
/* Jobs on different racks never count as overlapping. */
const sameRack = (a, b) => a.rack === b.rack;
/* Page CSS gives each rack half of the event column. */
const rackAttrs = (job) => ({ 'data-rack': job.rack });
const clock = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: zone,
});
function requestReschedule(request) {
    const job = jobs.value.find((candidate) => candidate.id === request.eventId);
    if (!job)
        return { status: 'rejected', message: 'That job is gone.' };
    const conflict = jobs.value.find((other) => other.id !== job.id &&
        other.rack === job.rack &&
        ms(other.start) < ms(request.proposed.end) &&
        ms(request.proposed.start) < ms(other.end));
    if (conflict) {
        return {
            status: 'rejected',
            message: `${rackNames[job.rack]} runs ${conflict.title} from ${clock.format(conflict.start.toDate())}. ${job.title} was not changed.`,
        };
    }
    // Save the start and the end: with `resizable` the length can change too.
    jobs.value = jobs.value.map((candidate) => candidate.id === request.eventId
        ? {
            ...candidate,
            start: request.proposed.start,
            end: request.proposed.end,
        }
        : candidate);
    return { status: 'accepted' };
}
const savedRows = computed(() => jobs.value.map((job) => ({
    id: job.id,
    title: job.title,
    rack: rackNames[job.rack],
    start: job.start.toDate().toISOString(),
    end: job.end.toDate().toISOString(),
})));
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(portalHost, {});
    __VLS_withDotValue(rackNames, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "resize-events ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['resize-events']} */ ;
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
        id: "resize-events-heading",
        ...{ class: "resize-events__heading" },
    });
    /** @type {__VLS_StyleScopedClasses['resize-events__heading']} */ ;
    let __VLS_18;
    /** @ts-ignore @type { | typeof GhostScheduler | typeof GhostScheduler} */
    GhostScheduler;
    // @ts-ignore
    const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
        // @ts-ignore
        'aria-labelledby': "resize-events-heading", events: (__VLS_unwrap(jobs, {})), timeZone: (__VLS_unwrap(zone, {})), range: (__VLS_unwrap(range, {})), view: (__VLS_unwrap(view, {})), resizable: true, countsAsOverlap: (__VLS_unwrap(sameRack, {})), eventAttrs: (__VLS_unwrap(rackAttrs, {})), requestReschedule: (requestReschedule), portalTo: (portalHost.value ?? 'body'),
    }));
    const __VLS_20 = __VLS_19({
        'aria-labelledby': "resize-events-heading",
        events: (__VLS_unwrap(jobs, {})),
        timeZone: (__VLS_unwrap(zone, {})),
        range: (__VLS_unwrap(range, {})),
        view: (__VLS_unwrap(view, {})),
        resizable: true,
        countsAsOverlap: (__VLS_unwrap(sameRack, {})),
        eventAttrs: (__VLS_unwrap(rackAttrs, {})),
        requestReschedule: (requestReschedule),
        portalTo: (portalHost.value ?? 'body'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_19));
    var __VLS_21;
    const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
    {
        const { event: __VLS_24 } = __VLS_nonNull(__VLS_21.slots);
        const [{ event }] = __VLS_vSlot(__VLS_nonNull(__VLS_24));
        (event.title);
        (rackNames.value[event.rack]);
        // @ts-ignore
        [view, jobs, zone, range, sameRack, rackAttrs, portalHost, rackNames,];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
        ref: "portalHost",
        ...{ class: "ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "resize-events__scroll" },
        role: "region",
        'aria-label': "Saved jobs",
        tabindex: "0",
    });
    /** @type {__VLS_StyleScopedClasses['resize-events__scroll']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.table, __VLS_intrinsics.table)({
        ...{ class: "resize-events__saved" },
    });
    /** @type {__VLS_StyleScopedClasses['resize-events__saved']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.caption, __VLS_intrinsics.caption)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.thead, __VLS_intrinsics.thead)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
        scope: "col",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
        scope: "col",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
        scope: "col",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
        scope: "col",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.tbody, __VLS_intrinsics.tbody)({});
    const __VLS_25 = __VLS_tryAsConstant((__VLS_unwrap(savedRows, {})));
    for (const [row] of __VLS_vFor(__VLS_nonNull(__VLS_25))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({
            key: (row.id),
            'data-job': (row.id),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
            scope: "row",
        });
        (row.title);
        __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({});
        (row.rack);
        __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({
            'data-saved': "start",
        });
        (row.start);
        __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({
            'data-saved': "end",
        });
        (row.end);
        // @ts-ignore
        [savedRows,];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
