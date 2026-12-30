import { shallowRef } from 'vue';
import { CalendarDate, GhostButton, GhostDatePicker, GhostDatePickerContent, GhostDatePickerInput, GhostDatePickerTrigger, } from '@ghostvue/themes';
const launch = shallowRef(new CalendarDate(2026, 12, 1));
const open = shallowRef(false);
const today = new CalendarDate(2026, 11, 17);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(open, {});
    __VLS_withDotValue(launch, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['date-picker-controlled']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-theme date-picker-controlled" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-theme']} */ ;
    /** @type {__VLS_StyleScopedClasses['date-picker-controlled']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        for: "date-picker-controlled-launch",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDatePicker | typeof GhostDatePicker} */
    GhostDatePicker;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (launch.value), open: (open.value), today: (__VLS_unwrap(today, {})),
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (launch.value),
        open: (open.value),
        today: (__VLS_unwrap(today, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    {
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        const [{ clear, pending }] = __VLS_vSlot(__VLS_nonNull(__VLS_5));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "date-picker-controlled__row" },
        });
        /** @type {__VLS_StyleScopedClasses['date-picker-controlled__row']} */ ;
        let __VLS_6;
        /** @ts-ignore @type { | typeof GhostDatePickerInput} */
        GhostDatePickerInput;
        // @ts-ignore
        const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
            // @ts-ignore
            id: "date-picker-controlled-launch",
        }));
        const __VLS_8 = __VLS_7({
            id: "date-picker-controlled-launch",
        }, ...__VLS_functionalComponentArgsRest(__VLS_7));
        let __VLS_11;
        /** @ts-ignore @type { | typeof GhostDatePickerTrigger} */
        GhostDatePickerTrigger;
        // @ts-ignore
        const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
        // @ts-ignore
        }));
        const __VLS_13 = __VLS_12({}, ...__VLS_functionalComponentArgsRest(__VLS_12));
        let __VLS_16;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
            // @ts-ignore
            ...{ 'onClick': {} }, type: "button",
        }));
        const __VLS_18 = __VLS_17({
            ...{ 'onClick': {} },
            type: "button",
        }, ...__VLS_functionalComponentArgsRest(__VLS_17));
        let __VLS_21;
        const __VLS_22 = {
            /** @type {typeof __VLS_21.click} */
            onClick: (clear),
        };
        void __VLS_22;
        var __VLS_19;
        var __VLS_20;
        const { default: __VLS_23 } = __VLS_nonNull(__VLS_19.slots);
        // @ts-ignore
        [launch, open, today,];
        let __VLS_24;
        /** @ts-ignore @type { | typeof GhostDatePickerContent} */
        GhostDatePickerContent;
        // @ts-ignore
        const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
        // @ts-ignore
        }));
        const __VLS_26 = __VLS_25({}, ...__VLS_functionalComponentArgsRest(__VLS_25));
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
        (open.value ? 'open' : 'closed');
        (pending ? ', unsaved text' : '');
        // @ts-ignore
        [open,];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.output, __VLS_intrinsics.output)({});
    (launch.value instanceof __VLS_unwrap(CalendarDate, {}) ? launch.value.toString() : 'No date');
    // @ts-ignore
    [launch, launch, CalendarDate,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
