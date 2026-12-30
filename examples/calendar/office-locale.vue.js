import { computed, shallowRef } from 'vue';
import { CalendarDate, GhostCalendar, GhostCalendarGrid, GhostCalendarHeader, GhostCalendarHeading, GhostCalendarNextButton, GhostCalendarPrevButton, GhostCard, GhostSegmentedControl, GhostSegmentedControlItem, } from '@ghostvue/themes';
const offices = {
    austin: { label: 'Austin', locale: 'en-US', weekStartsOn: 0 },
    london: { label: 'London', locale: 'en-GB', weekStartsOn: 1 },
};
const officeId = shallowRef('london');
const office = computed(() => offices[officeId.value]);
const today = new CalendarDate(2024, 6, 3);
const visibleMonth = new CalendarDate(2024, 6, 1);
// A `CalendarDate` carries no locale: switching offices relabels the grid,
// but the selected day and the value sent to your API stay the same.
const reviewDay = shallowRef(new CalendarDate(2024, 6, 14));
const localDate = computed(() => new Intl.DateTimeFormat(office.value.locale, {
    dateStyle: 'full',
    timeZone: 'UTC',
}).format(reviewDay.value.toDate('UTC')));
function isOfficeId(value) {
    return value !== undefined && Object.hasOwn(offices, value);
}
function selectOffice(value) {
    // The segmented control reports `undefined` when its value is cleared;
    // keep the current office so the calendar always has a locale.
    if (isOfficeId(value))
        officeId.value = value;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(office, {});
    __VLS_withDotValue(reviewDay, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['office-review__summary']} */ ;
    /** @type {__VLS_StyleScopedClasses['office-review__summary']} */ ;
    /** @type {__VLS_StyleScopedClasses['office-review__summary']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "office-review" },
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "office-review" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['office-review']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "office-review__header" },
        });
        /** @type {__VLS_StyleScopedClasses['office-review__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            ...{ class: "office-review__title" },
        });
        /** @type {__VLS_StyleScopedClasses['office-review__title']} */ ;
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostSegmentedControl | typeof GhostSegmentedControl} */
        GhostSegmentedControl;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, modelValue: (__VLS_unwrap(officeId, {})), 'aria-label': "Office calendar",
        }));
        const __VLS_9 = __VLS_8({
            ...{ 'onUpdate:modelValue': {} },
            modelValue: (__VLS_unwrap(officeId, {})),
            'aria-label': "Office calendar",
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        let __VLS_12;
        const __VLS_13 = {
            /** @type {typeof __VLS_12.'update:modelValue'} */
            'onUpdate:modelValue': (selectOffice),
        };
        void __VLS_13;
        var __VLS_10;
        var __VLS_11;
        const { default: __VLS_14 } = __VLS_nonNull(__VLS_10.slots);
        const __VLS_15 = __VLS_tryAsConstant((__VLS_unwrap(offices, {})));
        for (const [entry, id] of __VLS_vFor(__VLS_nonNull(__VLS_15))) {
            let __VLS_16;
            /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
            GhostSegmentedControlItem;
            // @ts-ignore
            const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
                // @ts-ignore
                key: (id), value: (id),
            }));
            const __VLS_18 = __VLS_17({
                key: (id),
                value: (id),
            }, ...__VLS_functionalComponentArgsRest(__VLS_17));
            var __VLS_19;
            const { default: __VLS_21 } = __VLS_nonNull(__VLS_19.slots);
            (entry.label);
            // @ts-ignore
            [officeId, offices,];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        lang: (office.value.locale),
    });
    let __VLS_22;
    /** @ts-ignore @type { | typeof GhostCalendar | typeof GhostCalendar} */
    GhostCalendar;
    // @ts-ignore
    const __VLS_23 = __VLS_asFunctionalComponent1(__VLS_22, new __VLS_22({
        // @ts-ignore
        modelValue: (reviewDay.value), locale: (office.value.locale), weekStartsOn: (office.value.weekStartsOn), defaultVisibleMonth: (__VLS_unwrap(visibleMonth, {})), today: (__VLS_unwrap(today, {})),
    }));
    const __VLS_24 = __VLS_23({
        modelValue: (reviewDay.value),
        locale: (office.value.locale),
        weekStartsOn: (office.value.weekStartsOn),
        defaultVisibleMonth: (__VLS_unwrap(visibleMonth, {})),
        today: (__VLS_unwrap(today, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_23));
    var __VLS_25;
    const { default: __VLS_27 } = __VLS_nonNull(__VLS_25.slots);
    let __VLS_28;
    /** @ts-ignore @type { | typeof GhostCalendarHeader | typeof GhostCalendarHeader} */
    GhostCalendarHeader;
    // @ts-ignore
    const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new __VLS_28({
        // @ts-ignore
        ...{ class: "office-review__nav" },
    }));
    const __VLS_30 = __VLS_29({
        ...{ class: "office-review__nav" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_29));
    /** @type {__VLS_StyleScopedClasses['office-review__nav']} */ ;
    var __VLS_31;
    const { default: __VLS_33 } = __VLS_nonNull(__VLS_31.slots);
    let __VLS_34;
    /** @ts-ignore @type { | typeof GhostCalendarHeading} */
    GhostCalendarHeading;
    // @ts-ignore
    const __VLS_35 = __VLS_asFunctionalComponent1(__VLS_34, new __VLS_34({
    // @ts-ignore
    }));
    const __VLS_36 = __VLS_35({}, ...__VLS_functionalComponentArgsRest(__VLS_35));
    let __VLS_39;
    /** @ts-ignore @type { | typeof GhostCalendarPrevButton} */
    GhostCalendarPrevButton;
    // @ts-ignore
    const __VLS_40 = __VLS_asFunctionalComponent1(__VLS_39, new __VLS_39({
    // @ts-ignore
    }));
    const __VLS_41 = __VLS_40({}, ...__VLS_functionalComponentArgsRest(__VLS_40));
    let __VLS_44;
    /** @ts-ignore @type { | typeof GhostCalendarNextButton} */
    GhostCalendarNextButton;
    // @ts-ignore
    const __VLS_45 = __VLS_asFunctionalComponent1(__VLS_44, new __VLS_44({
    // @ts-ignore
    }));
    const __VLS_46 = __VLS_45({}, ...__VLS_functionalComponentArgsRest(__VLS_45));
    // @ts-ignore
    [office, office, office, reviewDay, visibleMonth, today,];
    let __VLS_49;
    /** @ts-ignore @type { | typeof GhostCalendarGrid} */
    GhostCalendarGrid;
    // @ts-ignore
    const __VLS_50 = __VLS_asFunctionalComponent1(__VLS_49, new __VLS_49({
    // @ts-ignore
    }));
    const __VLS_51 = __VLS_50({}, ...__VLS_functionalComponentArgsRest(__VLS_50));
    // @ts-ignore
    [];
    {
        const { footer: __VLS_54 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "office-review__status" },
            role: "status",
            'aria-live': "polite",
        });
        /** @type {__VLS_StyleScopedClasses['office-review__status']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.dl, __VLS_intrinsics.dl)({
            ...{ class: "office-review__summary" },
        });
        /** @type {__VLS_StyleScopedClasses['office-review__summary']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
        (office.value.label);
        __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({
            lang: (office.value.locale),
        });
        (__VLS_unwrap(localDate, {}));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.code, __VLS_intrinsics.code)({});
        (reviewDay.value.toString());
        // @ts-ignore
        [office, office, reviewDay, localDate,];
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
