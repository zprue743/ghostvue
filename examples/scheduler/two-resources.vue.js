import { shallowRef, useTemplateRef } from 'vue';
import { GhostScheduler, GhostSegmentedControl, GhostSegmentedControlItem, parseZonedDateTime, } from '@ghostvue/vue';
import '@ghostvue/themes/recipes/scheduler.css';
const zone = 'America/Chicago';
const at = (time) => parseZonedDateTime(`2027-06-08T${time}-05:00[${zone}]`);
const range = { start: at('08:00'), end: at('14:00') };
const sessions = shallowRef([
    {
        id: 'n1',
        title: 'North deep field',
        telescope: 'north',
        start: at('09:00'),
        end: at('11:00'),
        editable: true,
    },
    {
        id: 's1',
        title: 'South comet watch',
        telescope: 'south',
        start: at('09:30'),
        end: at('10:30'),
        editable: true,
    },
    {
        id: 'n2',
        title: 'North calibration',
        telescope: 'north',
        start: at('10:30'),
        end: at('11:30'),
        editable: true,
    },
    {
        id: 's2',
        title: 'South survey',
        telescope: 'south',
        start: at('11:00'),
        end: at('12:00'),
        editable: true,
    },
]);
// Defined once: a new function on every render lays the events out again.
const sameTelescope = (a, b) => a.telescope === b.telescope;
const sessionAttrs = (session) => ({
    'data-telescope': session.telescope,
});
const view = shallowRef('timeline');
// The editor and its date picker teleport here, inside the theme scope.
const portalHost = useTemplateRef('portalHost');
async function requestReschedule(request) {
    // Stand-in for a network save.
    await new Promise((resolve) => setTimeout(resolve, 400));
    // Apply the move before answering, so the scheduler reads the new times.
    sessions.value = sessions.value.map((session) => session.id === request.eventId
        ? { ...session, start: request.proposed.start, end: request.proposed.end }
        : session);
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
        ...{ class: "two-resources ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['two-resources']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "two-resources__toolbar" },
    });
    /** @type {__VLS_StyleScopedClasses['two-resources__toolbar']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostSegmentedControl | typeof GhostSegmentedControl} */
    GhostSegmentedControl;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(view, {})), 'aria-label': "View",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(view, {})),
        'aria-label': "View",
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
        id: "two-resources-heading",
        ...{ class: "two-resources__heading" },
    });
    /** @type {__VLS_StyleScopedClasses['two-resources__heading']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "two-resources__legend" },
        'aria-label': "Telescopes",
    });
    /** @type {__VLS_StyleScopedClasses['two-resources__legend']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
        'data-telescope': "north",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
        'data-telescope': "south",
    });
    let __VLS_18;
    /** @ts-ignore @type { | typeof GhostScheduler} */
    GhostScheduler;
    // @ts-ignore
    const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
        // @ts-ignore
        'aria-labelledby': "two-resources-heading", events: (__VLS_unwrap(sessions, {})), timeZone: (__VLS_unwrap(zone, {})), range: (__VLS_unwrap(range, {})), view: (__VLS_unwrap(view, {})), countsAsOverlap: (__VLS_unwrap(sameTelescope, {})), eventAttrs: (__VLS_unwrap(sessionAttrs, {})), requestReschedule: (requestReschedule), portalTo: (portalHost.value ?? 'body'),
    }));
    const __VLS_20 = __VLS_19({
        'aria-labelledby': "two-resources-heading",
        events: (__VLS_unwrap(sessions, {})),
        timeZone: (__VLS_unwrap(zone, {})),
        range: (__VLS_unwrap(range, {})),
        view: (__VLS_unwrap(view, {})),
        countsAsOverlap: (__VLS_unwrap(sameTelescope, {})),
        eventAttrs: (__VLS_unwrap(sessionAttrs, {})),
        requestReschedule: (requestReschedule),
        portalTo: (portalHost.value ?? 'body'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_19));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
        ref: "portalHost",
        ...{ class: "ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    // @ts-ignore
    [view, sessions, zone, range, sameTelescope, sessionAttrs, portalHost,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
