import { computed, onBeforeUnmount, onMounted, shallowRef, useTemplateRef, } from 'vue';
import { CalendarDate, GhostCalendar, GhostCalendarGrid, GhostCalendarHeader, GhostCalendarHeading, GhostCalendarNextButton, GhostCalendarPrevButton, } from '@ghostvue/themes';
const today = new CalendarDate(2027, 3, 10);
const month = shallowRef(new CalendarDate(2027, 3, 1));
const stay = shallowRef({
    start: new CalendarDate(2027, 3, 26),
    end: new CalendarDate(2027, 4, 4),
});
// Two grids of 44px touch targets fit from here. Below it one month is shown,
// and it is not rendered twice for a screen reader to find.
const TWO_GRIDS = 640;
const root = useTemplateRef('root');
const isWide = shallowRef(true);
let observer;
onMounted(() => {
    if (!root.value || !('ResizeObserver' in window)) {
        return;
    }
    observer = new ResizeObserver(([entry]) => {
        if (entry) {
            isWide.value = entry.contentRect.width >= TWO_GRIDS;
        }
    });
    observer.observe(root.value);
});
onBeforeUnmount(() => observer?.disconnect());
const dayFormat = new Intl.DateTimeFormat('en-US', {
    dateStyle: 'long',
    timeZone: 'UTC',
});
const summary = computed(() => {
    const [start, end] = [stay.value.start, stay.value.end].map((day) => dayFormat.format(day.toDate('UTC')));
    return `Cabin booked from ${start ?? ''} to ${end ?? ''}`;
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(isWide, {});
    __VLS_withDotValue(month, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['cabin-stay']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ref: "root",
        ...{ class: "cabin-stay" },
    });
    /** @type {__VLS_StyleScopedClasses['cabin-stay']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "cabin-stay__months" },
    });
    /** @type {__VLS_StyleScopedClasses['cabin-stay__months']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "cabin-stay__month" },
    });
    /** @type {__VLS_StyleScopedClasses['cabin-stay__month']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCalendar | typeof GhostCalendar} */
    GhostCalendar;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(stay, {})), visibleMonth: (month.value), selectionMode: "range", today: (__VLS_unwrap(today, {})),
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(stay, {})),
        visibleMonth: (month.value),
        selectionMode: "range",
        today: (__VLS_unwrap(today, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostCalendarHeader | typeof GhostCalendarHeader} */
    GhostCalendarHeader;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
    // @ts-ignore
    }));
    const __VLS_8 = __VLS_7({}, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostCalendarPrevButton} */
    GhostCalendarPrevButton;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    // @ts-ignore
    }));
    const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
    let __VLS_17;
    /** @ts-ignore @type { | typeof GhostCalendarHeading} */
    GhostCalendarHeading;
    // @ts-ignore
    const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
        // @ts-ignore
        ...{ class: ({ 'cabin-stay__heading--first': isWide.value }) },
    }));
    const __VLS_19 = __VLS_18({
        ...{ class: ({ 'cabin-stay__heading--first': isWide.value }) },
    }, ...__VLS_functionalComponentArgsRest(__VLS_18));
    /** @type {__VLS_StyleScopedClasses['cabin-stay__heading--first']} */ ;
    if (!isWide.value) {
        let __VLS_22;
        /** @ts-ignore @type { | typeof GhostCalendarNextButton} */
        GhostCalendarNextButton;
        // @ts-ignore
        const __VLS_23 = __VLS_asFunctionalComponent1(__VLS_22, new __VLS_22({
        // @ts-ignore
        }));
        const __VLS_24 = __VLS_23({}, ...__VLS_functionalComponentArgsRest(__VLS_23));
    }
    // @ts-ignore
    [stay, month, today, isWide, isWide,];
    let __VLS_27;
    /** @ts-ignore @type { | typeof GhostCalendarGrid} */
    GhostCalendarGrid;
    // @ts-ignore
    const __VLS_28 = __VLS_asFunctionalComponent1(__VLS_27, new __VLS_27({
    // @ts-ignore
    }));
    const __VLS_29 = __VLS_28({}, ...__VLS_functionalComponentArgsRest(__VLS_28));
    // @ts-ignore
    [];
    if (isWide.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "cabin-stay__month" },
        });
        /** @type {__VLS_StyleScopedClasses['cabin-stay__month']} */ ;
        let __VLS_32;
        /** @ts-ignore @type { | typeof GhostCalendar | typeof GhostCalendar} */
        GhostCalendar;
        // @ts-ignore
        const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
            // @ts-ignore
            ...{ 'onUpdate:visibleMonth': {} }, modelValue: (__VLS_unwrap(stay, {})), visibleMonth: (month.value.add({ months: 1 })), selectionMode: "range", today: (__VLS_unwrap(today, {})),
        }));
        const __VLS_34 = __VLS_33({
            ...{ 'onUpdate:visibleMonth': {} },
            modelValue: (__VLS_unwrap(stay, {})),
            visibleMonth: (month.value.add({ months: 1 })),
            selectionMode: "range",
            today: (__VLS_unwrap(today, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_33));
        let __VLS_37;
        const __VLS_38 = {
            /** @type {typeof __VLS_37.'update:visibleMonth'} */
            'onUpdate:visibleMonth': (...[$event]) => {
                void $event;
                if (!(isWide.value))
                    throw 0;
                return (month.value = $event.subtract({ months: 1 }));
                // @ts-ignore
                [stay, month, month, today, isWide,];
            },
        };
        void __VLS_38;
        var __VLS_35;
        var __VLS_36;
        const { default: __VLS_39 } = __VLS_nonNull(__VLS_35.slots);
        let __VLS_40;
        /** @ts-ignore @type { | typeof GhostCalendarHeader | typeof GhostCalendarHeader} */
        GhostCalendarHeader;
        // @ts-ignore
        const __VLS_41 = __VLS_asFunctionalComponent1(__VLS_40, new __VLS_40({
        // @ts-ignore
        }));
        const __VLS_42 = __VLS_41({}, ...__VLS_functionalComponentArgsRest(__VLS_41));
        var __VLS_43;
        const { default: __VLS_45 } = __VLS_nonNull(__VLS_43.slots);
        let __VLS_46;
        /** @ts-ignore @type { | typeof GhostCalendarHeading} */
        GhostCalendarHeading;
        // @ts-ignore
        const __VLS_47 = __VLS_asFunctionalComponent1(__VLS_46, new __VLS_46({
            // @ts-ignore
            ...{ class: "cabin-stay__heading--second" },
        }));
        const __VLS_48 = __VLS_47({
            ...{ class: "cabin-stay__heading--second" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_47));
        /** @type {__VLS_StyleScopedClasses['cabin-stay__heading--second']} */ ;
        let __VLS_51;
        /** @ts-ignore @type { | typeof GhostCalendarNextButton} */
        GhostCalendarNextButton;
        // @ts-ignore
        const __VLS_52 = __VLS_asFunctionalComponent1(__VLS_51, new __VLS_51({
        // @ts-ignore
        }));
        const __VLS_53 = __VLS_52({}, ...__VLS_functionalComponentArgsRest(__VLS_52));
        // @ts-ignore
        [];
        let __VLS_56;
        /** @ts-ignore @type { | typeof GhostCalendarGrid} */
        GhostCalendarGrid;
        // @ts-ignore
        const __VLS_57 = __VLS_asFunctionalComponent1(__VLS_56, new __VLS_56({
        // @ts-ignore
        }));
        const __VLS_58 = __VLS_57({}, ...__VLS_functionalComponentArgsRest(__VLS_57));
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "cabin-stay__summary" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['cabin-stay__summary']} */ ;
    (__VLS_unwrap(summary, {}));
    // @ts-ignore
    [summary,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
