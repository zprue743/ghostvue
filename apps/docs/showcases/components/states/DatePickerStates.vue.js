import { CalendarDate, GhostDatePicker, GhostDatePickerContent, GhostDatePickerInput, GhostDatePickerTrigger, GhostField, GhostFieldControl, GhostFieldError, GhostFieldLabel, } from '@ghostvue/themes';
import { controlStates } from './control-states';
const today = new CalendarDate(2026, 11, 18);
const renewal = new CalendarDate(2026, 12, 1);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "dates" },
    });
    /** @type {__VLS_StyleScopedClasses['dates']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(controlStates, {})));
    for (const [{ label, invalid, disabled }] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        let __VLS_1;
        /** @ts-ignore @type { | typeof GhostDatePicker | typeof GhostDatePicker} */
        GhostDatePicker;
        // @ts-ignore
        const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
            // @ts-ignore
            key: (label), defaultValue: (__VLS_unwrap(renewal, {})), today: (__VLS_unwrap(today, {})), invalid: (invalid), disabled: (disabled),
        }));
        const __VLS_3 = __VLS_2({
            key: (label),
            defaultValue: (__VLS_unwrap(renewal, {})),
            today: (__VLS_unwrap(today, {})),
            invalid: (invalid),
            disabled: (disabled),
        }, ...__VLS_functionalComponentArgsRest(__VLS_2));
        var __VLS_4;
        const { default: __VLS_6 } = __VLS_nonNull(__VLS_4.slots);
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            invalid: (invalid), disabled: (disabled),
        }));
        const __VLS_9 = __VLS_8({
            invalid: (invalid),
            disabled: (disabled),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        let __VLS_13;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        }));
        const __VLS_15 = __VLS_14({}, ...__VLS_functionalComponentArgsRest(__VLS_14));
        var __VLS_16;
        const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
        (label);
        // @ts-ignore
        [controlStates, renewal, today,];
        let __VLS_19;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
        // @ts-ignore
        }));
        const __VLS_21 = __VLS_20({}, ...__VLS_functionalComponentArgsRest(__VLS_20));
        var __VLS_22;
        {
            const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_24));
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "dates__row" },
            });
            /** @type {__VLS_StyleScopedClasses['dates__row']} */ ;
            let __VLS_25;
            /** @ts-ignore @type { | typeof GhostDatePickerInput} */
            GhostDatePickerInput;
            // @ts-ignore
            const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
                // @ts-ignore
                ...(field),
            }));
            const __VLS_27 = __VLS_26({
                ...(field),
            }, ...__VLS_functionalComponentArgsRest(__VLS_26));
            let __VLS_30;
            /** @ts-ignore @type { | typeof GhostDatePickerTrigger} */
            GhostDatePickerTrigger;
            // @ts-ignore
            const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
                // @ts-ignore
                'aria-label': (`Choose ${label.toLowerCase()} date`),
            }));
            const __VLS_32 = __VLS_31({
                'aria-label': (`Choose ${label.toLowerCase()} date`),
            }, ...__VLS_functionalComponentArgsRest(__VLS_31));
            // @ts-ignore
            [];
        }
        if (invalid) {
            let __VLS_35;
            /** @ts-ignore @type { | typeof GhostFieldError | typeof GhostFieldError} */
            GhostFieldError;
            // @ts-ignore
            const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
            // @ts-ignore
            }));
            const __VLS_37 = __VLS_36({}, ...__VLS_functionalComponentArgsRest(__VLS_36));
            var __VLS_38;
            const { default: __VLS_40 } = __VLS_nonNull(__VLS_38.slots);
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        let __VLS_41;
        /** @ts-ignore @type { | typeof GhostDatePickerContent} */
        GhostDatePickerContent;
        // @ts-ignore
        const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
        // @ts-ignore
        }));
        const __VLS_43 = __VLS_42({}, ...__VLS_functionalComponentArgsRest(__VLS_42));
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
