import { shallowRef, useTemplateRef } from 'vue';
import { GhostScheduler, parseZonedDateTime, } from '@ghostvue/vue';
import '@ghostvue/themes/recipes/scheduler.css';
/*
 * An overnight timeline, 6:00 PM to 6:00 AM. Changing only Start time keeps
 * the draft's date, so moving the 1:15 AM Batch run to 10:15 PM proposes
 * 10:15 PM on the next evening, after the timeline ends. The editor notes
 * that the start is outside the times shown and leaves the decision to the
 * planner. This page accepts every move and never extends `range`, so a move
 * outside it leaves the view.
 */
const zone = 'America/Chicago';
const at = (local) => parseZonedDateTime(`${local}-05:00[${zone}]`);
const range = {
    start: at('2027-06-08T18:00'),
    end: at('2027-06-09T06:00'),
};
const jobs = shallowRef([
    {
        id: 'batch',
        title: 'Batch run',
        start: at('2027-06-09T01:15'),
        end: at('2027-06-09T02:15'),
        editable: true,
    },
    {
        id: 'handover',
        title: 'Handover',
        start: at('2027-06-09T05:30'),
        end: at('2027-06-09T06:00'),
    },
]);
// The editor and its date picker teleport here, inside the theme scope.
const portalHost = useTemplateRef('portalHost');
async function requestReschedule(request) {
    // Stand-in for a network save.
    await new Promise((resolve) => setTimeout(resolve, 400));
    // Apply the move before answering, so the scheduler reads the new times.
    jobs.value = jobs.value.map((job) => job.id === request.eventId
        ? { ...job, start: request.proposed.start, end: request.proposed.end }
        : job);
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
        ...{ class: "overnight-shift ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['overnight-shift']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        id: "overnight-shift-heading",
        ...{ class: "overnight-shift__heading" },
    });
    /** @type {__VLS_StyleScopedClasses['overnight-shift__heading']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostScheduler} */
    GhostScheduler;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        'aria-labelledby': "overnight-shift-heading", events: (__VLS_unwrap(jobs, {})), timeZone: (__VLS_unwrap(zone, {})), range: (__VLS_unwrap(range, {})), requestReschedule: (requestReschedule), portalTo: (portalHost.value ?? 'body'),
    }));
    const __VLS_2 = __VLS_1({
        'aria-labelledby': "overnight-shift-heading",
        events: (__VLS_unwrap(jobs, {})),
        timeZone: (__VLS_unwrap(zone, {})),
        range: (__VLS_unwrap(range, {})),
        requestReschedule: (requestReschedule),
        portalTo: (portalHost.value ?? 'body'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
        ref: "portalHost",
        ...{ class: "ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    // @ts-ignore
    [jobs, zone, range, portalHost,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
