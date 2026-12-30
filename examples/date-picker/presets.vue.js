import { computed, shallowRef, useTemplateRef } from 'vue';
import { CalendarDate, GhostButton, GhostDatePicker, GhostDatePickerCalendar, GhostDatePickerContent, GhostDatePickerInput, GhostDatePickerTrigger, } from '@ghostvue/themes';
const { defineProps, } = {};
const __VLS_props = defineProps();
const { today = new CalendarDate(2026, 11, 17) } = __VLS_props;
const period = shallowRef({
    start: new CalendarDate(2026, 11, 1),
    end: new CalendarDate(2026, 11, 14),
});
// Both ends count: seven days are today and the six before it.
const lastDays = (count) => ({
    start: today.subtract({ days: count - 1 }),
    end: today,
});
// The picker refuses a range that passes `max-value` and never shortens one,
// so the quarter ends today while it is still running.
const thisQuarter = () => ({
    start: today.set({ month: today.month - ((today.month - 1) % 3), day: 1 }),
    end: today,
});
const presets = [
    { label: 'Today', range: () => lastDays(1) },
    { label: 'Last 7 days', range: () => lastDays(7) },
    { label: 'Last 30 days', range: () => lastDays(30) },
    { label: 'This quarter', range: thisQuarter },
];
const startInput = useTemplateRef('start');
// The button disappears with the value, so focus needs a place to go.
function clearDates(clear) {
    clear();
    startInput.value?.focus();
}
const summary = computed(() => period.value
    ? `Showing ${period.value.start.toString()} to ${period.value.end.toString()}`
    : 'Showing all dates');
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['report-period__presets']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "report-period" },
    });
    /** @type {__VLS_StyleScopedClasses['report-period']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "report-period__fields" },
        role: "group",
        'aria-labelledby': "report-period-label",
    });
    /** @type {__VLS_StyleScopedClasses['report-period__fields']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: "report-period-label",
        ...{ class: "report-period__label" },
    });
    /** @type {__VLS_StyleScopedClasses['report-period__label']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDatePicker | typeof GhostDatePicker} */
    GhostDatePicker;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(period, {})), selectionMode: "range", today: (today), maxValue: (today),
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(period, {})),
        selectionMode: "range",
        today: (today),
        maxValue: (today),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    {
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        const [{ value, commit, clear }] = __VLS_vSlot(__VLS_nonNull(__VLS_5));
        let __VLS_6;
        /** @ts-ignore @type { | typeof GhostDatePickerInput} */
        GhostDatePickerInput;
        // @ts-ignore
        const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
            // @ts-ignore
            ref: "start", part: "start", 'aria-label': "First day", ...{ class: "report-period__input" },
        }));
        const __VLS_8 = __VLS_7({
            ref: "start",
            part: "start",
            'aria-label': "First day",
            ...{ class: "report-period__input" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_7));
        /** @type {__VLS_StyleScopedClasses['report-period__input']} */ ;
        let __VLS_11;
        /** @ts-ignore @type { | typeof GhostDatePickerInput} */
        GhostDatePickerInput;
        // @ts-ignore
        const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
            // @ts-ignore
            part: "end", 'aria-label': "Last day", ...{ class: "report-period__input" },
        }));
        const __VLS_13 = __VLS_12({
            part: "end",
            'aria-label': "Last day",
            ...{ class: "report-period__input" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_12));
        /** @type {__VLS_StyleScopedClasses['report-period__input']} */ ;
        let __VLS_16;
        /** @ts-ignore @type { | typeof GhostDatePickerTrigger} */
        GhostDatePickerTrigger;
        // @ts-ignore
        const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
            // @ts-ignore
            'aria-label': "Choose report period",
        }));
        const __VLS_18 = __VLS_17({
            'aria-label': "Choose report period",
        }, ...__VLS_functionalComponentArgsRest(__VLS_17));
        if (value) {
            let __VLS_21;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
                // @ts-ignore
                ...{ 'onClick': {} }, variant: "ghost", 'aria-label': "Clear dates",
            }));
            const __VLS_23 = __VLS_22({
                ...{ 'onClick': {} },
                variant: "ghost",
                'aria-label': "Clear dates",
            }, ...__VLS_functionalComponentArgsRest(__VLS_22));
            let __VLS_26;
            const __VLS_27 = {
                /** @type {typeof __VLS_26.click} */
                onClick: (...[$event]) => {
                    void $event;
                    if (!(value))
                        throw 0;
                    return (clearDates(clear));
                    // @ts-ignore
                    [period,];
                },
            };
            void __VLS_27;
            var __VLS_24;
            var __VLS_25;
            const { default: __VLS_28 } = __VLS_nonNull(__VLS_24.slots);
            // @ts-ignore
            [];
        }
        let __VLS_29;
        /** @ts-ignore @type { | typeof GhostDatePickerContent | typeof GhostDatePickerContent} */
        GhostDatePickerContent;
        // @ts-ignore
        const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
        // @ts-ignore
        }));
        const __VLS_31 = __VLS_30({}, ...__VLS_functionalComponentArgsRest(__VLS_30));
        var __VLS_32;
        const { default: __VLS_34 } = __VLS_nonNull(__VLS_32.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "report-period__presets" },
            role: "group",
            'aria-label': "Quick ranges",
        });
        /** @type {__VLS_StyleScopedClasses['report-period__presets']} */ ;
        const __VLS_35 = __VLS_tryAsConstant((__VLS_unwrap(presets, {})));
        for (const [preset] of __VLS_vFor(__VLS_nonNull(__VLS_35))) {
            let __VLS_36;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
                // @ts-ignore
                ...{ 'onClick': {} }, key: (preset.label), size: "sm", variant: "outline",
            }));
            const __VLS_38 = __VLS_37({
                ...{ 'onClick': {} },
                key: (preset.label),
                size: "sm",
                variant: "outline",
            }, ...__VLS_functionalComponentArgsRest(__VLS_37));
            let __VLS_41;
            const __VLS_42 = {
                /** @type {typeof __VLS_41.click} */
                onClick: (...[$event]) => {
                    void $event;
                    return (commit(preset.range()));
                    // @ts-ignore
                    [presets,];
                },
            };
            void __VLS_42;
            var __VLS_39;
            var __VLS_40;
            const { default: __VLS_43 } = __VLS_nonNull(__VLS_39.slots);
            (preset.label);
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        let __VLS_44;
        /** @ts-ignore @type { | typeof GhostDatePickerCalendar} */
        GhostDatePickerCalendar;
        // @ts-ignore
        const __VLS_45 = __VLS_asFunctionalComponent1(__VLS_44, new __VLS_44({
        // @ts-ignore
        }));
        const __VLS_46 = __VLS_45({}, ...__VLS_functionalComponentArgsRest(__VLS_45));
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "report-period__summary" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['report-period__summary']} */ ;
    (__VLS_unwrap(summary, {}));
    // @ts-ignore
    [summary,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
