import { computed, shallowRef } from 'vue';
import { CalendarDate, GhostCalendar, GhostCalendarGrid, GhostCalendarHeader, GhostCalendarHeading, GhostCalendarNextButton, GhostCalendarPrevButton, GhostCard, } from '@ghostvue/themes';
const LIMIT = 5;
const today = new CalendarDate(2026, 11, 17);
const days = shallowRef([
    new CalendarDate(2026, 11, 19),
    new CalendarDate(2026, 11, 24),
    new CalendarDate(2026, 12, 3),
]);
const refused = shallowRef(false);
// The calendar has no limit of its own. Not applying an update refuses it.
function updateDays(next) {
    refused.value = next.length > LIMIT;
    if (!refused.value) {
        days.value = next;
    }
}
const dayFormat = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
});
const summary = computed(() => {
    const list = days.value.map((day) => dayFormat.format(day.toDate('UTC')));
    const count = `${String(list.length)} of ${String(LIMIT)} days`;
    return list.length > 0 ? `${count}: ${list.join(', ')}` : count;
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(refused, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['workshop-days__summary']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "workshop-days" },
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "workshop-days" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['workshop-days']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            ...{ class: "workshop-days__title" },
        });
        /** @type {__VLS_StyleScopedClasses['workshop-days__title']} */ ;
    }
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostCalendar | typeof GhostCalendar} */
    GhostCalendar;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        ...{ 'onUpdate:modelValue': {} }, modelValue: (__VLS_unwrap(days, {})), selectionMode: "multiple", minValue: (__VLS_unwrap(today, {})), today: (__VLS_unwrap(today, {})),
    }));
    const __VLS_9 = __VLS_8({
        ...{ 'onUpdate:modelValue': {} },
        modelValue: (__VLS_unwrap(days, {})),
        selectionMode: "multiple",
        minValue: (__VLS_unwrap(today, {})),
        today: (__VLS_unwrap(today, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    let __VLS_12;
    const __VLS_13 = {
        /** @type {typeof __VLS_12.'update:modelValue'} */
        'onUpdate:modelValue': (updateDays),
    };
    void __VLS_13;
    var __VLS_10;
    var __VLS_11;
    const { default: __VLS_14 } = __VLS_nonNull(__VLS_10.slots);
    let __VLS_15;
    /** @ts-ignore @type { | typeof GhostCalendarHeader | typeof GhostCalendarHeader} */
    GhostCalendarHeader;
    // @ts-ignore
    const __VLS_16 = __VLS_asFunctionalComponent1(__VLS_15, new __VLS_15({
    // @ts-ignore
    }));
    const __VLS_17 = __VLS_16({}, ...__VLS_functionalComponentArgsRest(__VLS_16));
    var __VLS_18;
    const { default: __VLS_20 } = __VLS_nonNull(__VLS_18.slots);
    let __VLS_21;
    /** @ts-ignore @type { | typeof GhostCalendarPrevButton} */
    GhostCalendarPrevButton;
    // @ts-ignore
    const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
    // @ts-ignore
    }));
    const __VLS_23 = __VLS_22({}, ...__VLS_functionalComponentArgsRest(__VLS_22));
    let __VLS_26;
    /** @ts-ignore @type { | typeof GhostCalendarHeading} */
    GhostCalendarHeading;
    // @ts-ignore
    const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
        // @ts-ignore
        as: "h3",
    }));
    const __VLS_28 = __VLS_27({
        as: "h3",
    }, ...__VLS_functionalComponentArgsRest(__VLS_27));
    let __VLS_31;
    /** @ts-ignore @type { | typeof GhostCalendarNextButton} */
    GhostCalendarNextButton;
    // @ts-ignore
    const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
    // @ts-ignore
    }));
    const __VLS_33 = __VLS_32({}, ...__VLS_functionalComponentArgsRest(__VLS_32));
    // @ts-ignore
    [days, today, today,];
    let __VLS_36;
    /** @ts-ignore @type { | typeof GhostCalendarGrid} */
    GhostCalendarGrid;
    // @ts-ignore
    const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
    // @ts-ignore
    }));
    const __VLS_38 = __VLS_37({}, ...__VLS_functionalComponentArgsRest(__VLS_37));
    // @ts-ignore
    [];
    {
        const { footer: __VLS_41 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "workshop-days__summary" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['workshop-days__summary']} */ ;
        (__VLS_unwrap(summary, {}));
        if (refused.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
        }
        // @ts-ignore
        [summary, refused,];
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
