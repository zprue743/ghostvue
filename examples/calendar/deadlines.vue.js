import { computed, shallowRef } from 'vue';
import { CalendarDate, GhostCalendar, GhostCalendarGrid, GhostCalendarHeader, GhostCalendarHeading, GhostCalendarNextButton, GhostCalendarPrevButton, GhostCard, } from '@ghostvue/themes';
// A fixed "today" keeps the demo, its tests, and its screenshots stable.
const today = new CalendarDate(2024, 6, 3);
const visibleMonth = new CalendarDate(2024, 6, 1);
// Deadlines keyed by ISO date, the same string `CalendarDate#toString` gives.
const deadlines = {
    '2024-06-07': ['Design review'],
    '2024-06-14': ['Copy freeze', 'Beta build'],
    '2024-06-21': ['Release notes'],
    '2024-06-28': ['Launch'],
};
function deadlinesOn(date) {
    return deadlines[date.toString()] ?? [];
}
const selected = shallowRef(new CalendarDate(2024, 6, 14));
const dayFormat = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
});
/*
 * The dot under a day is decorative, and each cell keeps its own accessible
 * name (the full date), so the deadlines are also written out here as text.
 * The status updates when a day is picked with the pointer or keyboard.
 */
const summary = computed(() => {
    const day = dayFormat.format(selected.value.toDate('UTC'));
    const due = deadlinesOn(selected.value);
    return due.length === 0
        ? `${day}: no deadlines.`
        : `${day}: ${due.join(', ')}.`;
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "release-deadlines" },
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "release-deadlines" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['release-deadlines']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "release-deadlines__header" },
        });
        /** @type {__VLS_StyleScopedClasses['release-deadlines__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            ...{ class: "release-deadlines__title" },
        });
        /** @type {__VLS_StyleScopedClasses['release-deadlines__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "release-deadlines__meta" },
        });
        /** @type {__VLS_StyleScopedClasses['release-deadlines__meta']} */ ;
    }
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostCalendar | typeof GhostCalendar} */
    GhostCalendar;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        modelValue: (__VLS_unwrap(selected, {})), defaultVisibleMonth: (__VLS_unwrap(visibleMonth, {})), today: (__VLS_unwrap(today, {})),
    }));
    const __VLS_9 = __VLS_8({
        modelValue: (__VLS_unwrap(selected, {})),
        defaultVisibleMonth: (__VLS_unwrap(visibleMonth, {})),
        today: (__VLS_unwrap(today, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    var __VLS_10;
    const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostCalendarHeader | typeof GhostCalendarHeader} */
    GhostCalendarHeader;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        ...{ class: "release-deadlines__nav" },
    }));
    const __VLS_15 = __VLS_14({
        ...{ class: "release-deadlines__nav" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_14));
    /** @type {__VLS_StyleScopedClasses['release-deadlines__nav']} */ ;
    var __VLS_16;
    const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
    let __VLS_19;
    /** @ts-ignore @type { | typeof GhostCalendarHeading} */
    GhostCalendarHeading;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
    // @ts-ignore
    }));
    const __VLS_21 = __VLS_20({}, ...__VLS_functionalComponentArgsRest(__VLS_20));
    let __VLS_24;
    /** @ts-ignore @type { | typeof GhostCalendarPrevButton} */
    GhostCalendarPrevButton;
    // @ts-ignore
    const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
    // @ts-ignore
    }));
    const __VLS_26 = __VLS_25({}, ...__VLS_functionalComponentArgsRest(__VLS_25));
    let __VLS_29;
    /** @ts-ignore @type { | typeof GhostCalendarNextButton} */
    GhostCalendarNextButton;
    // @ts-ignore
    const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
    // @ts-ignore
    }));
    const __VLS_31 = __VLS_30({}, ...__VLS_functionalComponentArgsRest(__VLS_30));
    // @ts-ignore
    [selected, visibleMonth, today,];
    let __VLS_34;
    /** @ts-ignore @type { | typeof GhostCalendarGrid | typeof GhostCalendarGrid} */
    GhostCalendarGrid;
    // @ts-ignore
    const __VLS_35 = __VLS_asFunctionalComponent1(__VLS_34, new __VLS_34({
    // @ts-ignore
    }));
    const __VLS_36 = __VLS_35({}, ...__VLS_functionalComponentArgsRest(__VLS_35));
    var __VLS_37;
    const { default: __VLS_39 } = __VLS_nonNull(__VLS_37.slots);
    {
        const { cell: __VLS_40 } = __VLS_nonNull(__VLS_37.slots);
        const [{ date }] = __VLS_vSlot(__VLS_nonNull(__VLS_40));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "release-deadlines__day" },
        });
        /** @type {__VLS_StyleScopedClasses['release-deadlines__day']} */ ;
        (date.day);
        if (deadlinesOn(date).length > 0) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
                ...{ class: "release-deadlines__marker" },
                'aria-hidden': "true",
            });
            /** @type {__VLS_StyleScopedClasses['release-deadlines__marker']} */ ;
        }
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    {
        const { footer: __VLS_41 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "release-deadlines__summary" },
            role: "status",
            'aria-live': "polite",
        });
        /** @type {__VLS_StyleScopedClasses['release-deadlines__summary']} */ ;
        (__VLS_unwrap(summary, {}));
        // @ts-ignore
        [summary,];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
