import { shallowRef } from 'vue';
import { GhostDatePickerContent, GhostDatePickerInput, GhostDatePickerTrigger, GhostDateTimePicker, GhostDateTimePickerOccurrence, GhostField, GhostFieldControl, GhostFieldError, GhostFieldLabel, GhostFieldset, GhostTimePickerContent, GhostTimePickerInput, GhostTimePickerTrigger, parseZonedDateTime, } from '@ghostvue/themes';
const shift = shallowRef(
// The second 1:30 AM of that night, after the clocks went back.
parseZonedDateTime('2027-11-07T01:30:00-06:00[America/Chicago]'));
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDateTimePicker | typeof GhostDateTimePicker} */
    GhostDateTimePicker;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(shift, {})), timeZone: "America/Chicago",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(shift, {})),
        timeZone: "America/Chicago",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    {
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        const [{ value }] = __VLS_vSlot(__VLS_nonNull(__VLS_5));
        let __VLS_6;
        /** @ts-ignore @type { | typeof GhostFieldset | typeof GhostFieldset} */
        GhostFieldset;
        // @ts-ignore
        const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        }));
        const __VLS_8 = __VLS_7({}, ...__VLS_functionalComponentArgsRest(__VLS_7));
        var __VLS_9;
        const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
        {
            const { legend: __VLS_12 } = __VLS_nonNull(__VLS_9.slots);
            // @ts-ignore
            [shift,];
        }
        {
            const { description: __VLS_13 } = __VLS_nonNull(__VLS_9.slots);
            // @ts-ignore
            [];
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "halves" },
        });
        /** @type {__VLS_StyleScopedClasses['halves']} */ ;
        let __VLS_14;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
        // @ts-ignore
        }));
        const __VLS_16 = __VLS_15({}, ...__VLS_functionalComponentArgsRest(__VLS_15));
        var __VLS_17;
        const { default: __VLS_19 } = __VLS_nonNull(__VLS_17.slots);
        let __VLS_20;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
        // @ts-ignore
        }));
        const __VLS_22 = __VLS_21({}, ...__VLS_functionalComponentArgsRest(__VLS_21));
        var __VLS_23;
        const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
        // @ts-ignore
        [];
        let __VLS_26;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
        // @ts-ignore
        }));
        const __VLS_28 = __VLS_27({}, ...__VLS_functionalComponentArgsRest(__VLS_27));
        var __VLS_29;
        {
            const { default: __VLS_31 } = __VLS_nonNull(__VLS_29.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_31));
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "half" },
            });
            /** @type {__VLS_StyleScopedClasses['half']} */ ;
            let __VLS_32;
            /** @ts-ignore @type { | typeof GhostDatePickerInput} */
            GhostDatePickerInput;
            // @ts-ignore
            const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
                // @ts-ignore
                ...(field),
            }));
            const __VLS_34 = __VLS_33({
                ...(field),
            }, ...__VLS_functionalComponentArgsRest(__VLS_33));
            let __VLS_37;
            /** @ts-ignore @type { | typeof GhostDatePickerTrigger} */
            GhostDatePickerTrigger;
            // @ts-ignore
            const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
            // @ts-ignore
            }));
            const __VLS_39 = __VLS_38({}, ...__VLS_functionalComponentArgsRest(__VLS_38));
            let __VLS_42;
            /** @ts-ignore @type { | typeof GhostDatePickerContent} */
            GhostDatePickerContent;
            // @ts-ignore
            const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
            // @ts-ignore
            }));
            const __VLS_44 = __VLS_43({}, ...__VLS_functionalComponentArgsRest(__VLS_43));
            // @ts-ignore
            [];
        }
        let __VLS_47;
        /** @ts-ignore @type { | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
        // @ts-ignore
        }));
        const __VLS_49 = __VLS_48({}, ...__VLS_functionalComponentArgsRest(__VLS_48));
        // @ts-ignore
        [];
        let __VLS_52;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_53 = __VLS_asFunctionalComponent1(__VLS_52, new __VLS_52({
        // @ts-ignore
        }));
        const __VLS_54 = __VLS_53({}, ...__VLS_functionalComponentArgsRest(__VLS_53));
        var __VLS_55;
        const { default: __VLS_57 } = __VLS_nonNull(__VLS_55.slots);
        let __VLS_58;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_59 = __VLS_asFunctionalComponent1(__VLS_58, new __VLS_58({
        // @ts-ignore
        }));
        const __VLS_60 = __VLS_59({}, ...__VLS_functionalComponentArgsRest(__VLS_59));
        var __VLS_61;
        const { default: __VLS_63 } = __VLS_nonNull(__VLS_61.slots);
        // @ts-ignore
        [];
        let __VLS_64;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_65 = __VLS_asFunctionalComponent1(__VLS_64, new __VLS_64({
        // @ts-ignore
        }));
        const __VLS_66 = __VLS_65({}, ...__VLS_functionalComponentArgsRest(__VLS_65));
        var __VLS_67;
        {
            const { default: __VLS_69 } = __VLS_nonNull(__VLS_67.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_69));
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "half" },
            });
            /** @type {__VLS_StyleScopedClasses['half']} */ ;
            let __VLS_70;
            /** @ts-ignore @type { | typeof GhostTimePickerInput} */
            GhostTimePickerInput;
            // @ts-ignore
            const __VLS_71 = __VLS_asFunctionalComponent1(__VLS_70, new __VLS_70({
                // @ts-ignore
                ...(field),
            }));
            const __VLS_72 = __VLS_71({
                ...(field),
            }, ...__VLS_functionalComponentArgsRest(__VLS_71));
            let __VLS_75;
            /** @ts-ignore @type { | typeof GhostTimePickerTrigger} */
            GhostTimePickerTrigger;
            // @ts-ignore
            const __VLS_76 = __VLS_asFunctionalComponent1(__VLS_75, new __VLS_75({
            // @ts-ignore
            }));
            const __VLS_77 = __VLS_76({}, ...__VLS_functionalComponentArgsRest(__VLS_76));
            let __VLS_80;
            /** @ts-ignore @type { | typeof GhostTimePickerContent} */
            GhostTimePickerContent;
            // @ts-ignore
            const __VLS_81 = __VLS_asFunctionalComponent1(__VLS_80, new __VLS_80({
            // @ts-ignore
            }));
            const __VLS_82 = __VLS_81({}, ...__VLS_functionalComponentArgsRest(__VLS_81));
            // @ts-ignore
            [];
        }
        let __VLS_85;
        /** @ts-ignore @type { | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_86 = __VLS_asFunctionalComponent1(__VLS_85, new __VLS_85({
        // @ts-ignore
        }));
        const __VLS_87 = __VLS_86({}, ...__VLS_functionalComponentArgsRest(__VLS_86));
        // @ts-ignore
        [];
        let __VLS_90;
        /** @ts-ignore @type { | typeof GhostDateTimePickerOccurrence} */
        GhostDateTimePickerOccurrence;
        // @ts-ignore
        const __VLS_91 = __VLS_asFunctionalComponent1(__VLS_90, new __VLS_90({
        // @ts-ignore
        }));
        const __VLS_92 = __VLS_91({}, ...__VLS_functionalComponentArgsRest(__VLS_91));
        // @ts-ignore
        [];
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "moment" },
        });
        /** @type {__VLS_StyleScopedClasses['moment']} */ ;
        (value?.toAbsoluteString() ?? 'none');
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
