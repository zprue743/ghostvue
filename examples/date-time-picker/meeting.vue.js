import { shallowReactive, shallowRef } from 'vue';
import { GhostForm, } from '@ghostvue/vue';
import { GhostButton, GhostDatePickerContent, GhostDatePickerInput, GhostDatePickerTrigger, GhostDateTimePicker, GhostDateTimePickerOccurrence, GhostField, GhostFieldControl, GhostFieldError, GhostFieldLabel, GhostFieldset, GhostTimePickerContent, GhostTimePickerInput, GhostTimePickerTrigger, parseZonedDateTime, } from '@ghostvue/themes';
const opens = parseZonedDateTime('2027-06-07T08:00[America/Chicago]');
const closes = parseZonedDateTime('2027-12-17T18:00[America/Chicago]');
const values = shallowReactive({ starts: null });
const saved = shallowRef('');
// The picker reports what it cannot use, so the schema only has to ask for a
// value.
const schema = {
    '~standard': {
        version: 1,
        vendor: 'example',
        validate(input) {
            const { starts } = input;
            return starts
                ? { value: { starts } }
                : {
                    issues: [{ message: 'Enter a date and time.', path: ['starts'] }],
                };
        },
    },
};
function save({ output }) {
    saved.value = output.starts.toAbsoluteString();
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(values, {});
    __VLS_withDotValue(saved, {});
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostForm | typeof GhostForm} */
    GhostForm;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onSubmit': {} }, ...{ class: "meeting" }, schema: (__VLS_unwrap(schema, {})), values: (values.value),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onSubmit': {} },
        ...{ class: "meeting" },
        schema: (__VLS_unwrap(schema, {})),
        values: (values.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.submit} */
        onSubmit: (save),
    };
    void __VLS_6;
    /** @type {__VLS_StyleScopedClasses['meeting']} */ ;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostDateTimePicker | typeof GhostDateTimePicker} */
    GhostDateTimePicker;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        modelValue: (values.value.starts), timeZone: "America/Chicago", name: "starts", minValue: (__VLS_unwrap(opens, {})), maxValue: (__VLS_unwrap(closes, {})), step: (15), required: true,
    }));
    const __VLS_10 = __VLS_9({
        modelValue: (values.value.starts),
        timeZone: "America/Chicago",
        name: "starts",
        minValue: (__VLS_unwrap(opens, {})),
        maxValue: (__VLS_unwrap(closes, {})),
        step: (15),
        required: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    var __VLS_11;
    const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
    let __VLS_14;
    /** @ts-ignore @type { | typeof GhostFieldset | typeof GhostFieldset} */
    GhostFieldset;
    // @ts-ignore
    const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
    // @ts-ignore
    }));
    const __VLS_16 = __VLS_15({}, ...__VLS_functionalComponentArgsRest(__VLS_15));
    var __VLS_17;
    const { default: __VLS_19 } = __VLS_nonNull(__VLS_17.slots);
    {
        const { legend: __VLS_20 } = __VLS_nonNull(__VLS_17.slots);
        // @ts-ignore
        [schema, values, values, opens, closes,];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "halves" },
    });
    /** @type {__VLS_StyleScopedClasses['halves']} */ ;
    let __VLS_21;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
        // @ts-ignore
        name: "starts",
    }));
    const __VLS_23 = __VLS_22({
        name: "starts",
    }, ...__VLS_functionalComponentArgsRest(__VLS_22));
    var __VLS_24;
    const { default: __VLS_26 } = __VLS_nonNull(__VLS_24.slots);
    let __VLS_27;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_28 = __VLS_asFunctionalComponent1(__VLS_27, new __VLS_27({
    // @ts-ignore
    }));
    const __VLS_29 = __VLS_28({}, ...__VLS_functionalComponentArgsRest(__VLS_28));
    var __VLS_30;
    const { default: __VLS_32 } = __VLS_nonNull(__VLS_30.slots);
    // @ts-ignore
    [];
    let __VLS_33;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_34 = __VLS_asFunctionalComponent1(__VLS_33, new __VLS_33({
    // @ts-ignore
    }));
    const __VLS_35 = __VLS_34({}, ...__VLS_functionalComponentArgsRest(__VLS_34));
    var __VLS_36;
    {
        const { default: __VLS_38 } = __VLS_nonNull(__VLS_36.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_38));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "half" },
        });
        /** @type {__VLS_StyleScopedClasses['half']} */ ;
        let __VLS_39;
        /** @ts-ignore @type { | typeof GhostDatePickerInput} */
        GhostDatePickerInput;
        // @ts-ignore
        const __VLS_40 = __VLS_asFunctionalComponent1(__VLS_39, new __VLS_39({
            // @ts-ignore
            ...(field),
        }));
        const __VLS_41 = __VLS_40({
            ...(field),
        }, ...__VLS_functionalComponentArgsRest(__VLS_40));
        let __VLS_44;
        /** @ts-ignore @type { | typeof GhostDatePickerTrigger} */
        GhostDatePickerTrigger;
        // @ts-ignore
        const __VLS_45 = __VLS_asFunctionalComponent1(__VLS_44, new __VLS_44({
        // @ts-ignore
        }));
        const __VLS_46 = __VLS_45({}, ...__VLS_functionalComponentArgsRest(__VLS_45));
        let __VLS_49;
        /** @ts-ignore @type { | typeof GhostDatePickerContent} */
        GhostDatePickerContent;
        // @ts-ignore
        const __VLS_50 = __VLS_asFunctionalComponent1(__VLS_49, new __VLS_49({
        // @ts-ignore
        }));
        const __VLS_51 = __VLS_50({}, ...__VLS_functionalComponentArgsRest(__VLS_50));
        // @ts-ignore
        [];
    }
    let __VLS_54;
    /** @ts-ignore @type { | typeof GhostFieldError} */
    GhostFieldError;
    // @ts-ignore
    const __VLS_55 = __VLS_asFunctionalComponent1(__VLS_54, new __VLS_54({
    // @ts-ignore
    }));
    const __VLS_56 = __VLS_55({}, ...__VLS_functionalComponentArgsRest(__VLS_55));
    // @ts-ignore
    [];
    let __VLS_59;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_60 = __VLS_asFunctionalComponent1(__VLS_59, new __VLS_59({
        // @ts-ignore
        name: "startsTime",
    }));
    const __VLS_61 = __VLS_60({
        name: "startsTime",
    }, ...__VLS_functionalComponentArgsRest(__VLS_60));
    var __VLS_62;
    const { default: __VLS_64 } = __VLS_nonNull(__VLS_62.slots);
    let __VLS_65;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_66 = __VLS_asFunctionalComponent1(__VLS_65, new __VLS_65({
    // @ts-ignore
    }));
    const __VLS_67 = __VLS_66({}, ...__VLS_functionalComponentArgsRest(__VLS_66));
    var __VLS_68;
    const { default: __VLS_70 } = __VLS_nonNull(__VLS_68.slots);
    // @ts-ignore
    [];
    let __VLS_71;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_72 = __VLS_asFunctionalComponent1(__VLS_71, new __VLS_71({
    // @ts-ignore
    }));
    const __VLS_73 = __VLS_72({}, ...__VLS_functionalComponentArgsRest(__VLS_72));
    var __VLS_74;
    {
        const { default: __VLS_76 } = __VLS_nonNull(__VLS_74.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_76));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "half" },
        });
        /** @type {__VLS_StyleScopedClasses['half']} */ ;
        let __VLS_77;
        /** @ts-ignore @type { | typeof GhostTimePickerInput} */
        GhostTimePickerInput;
        // @ts-ignore
        const __VLS_78 = __VLS_asFunctionalComponent1(__VLS_77, new __VLS_77({
            // @ts-ignore
            ...(field),
        }));
        const __VLS_79 = __VLS_78({
            ...(field),
        }, ...__VLS_functionalComponentArgsRest(__VLS_78));
        let __VLS_82;
        /** @ts-ignore @type { | typeof GhostTimePickerTrigger} */
        GhostTimePickerTrigger;
        // @ts-ignore
        const __VLS_83 = __VLS_asFunctionalComponent1(__VLS_82, new __VLS_82({
        // @ts-ignore
        }));
        const __VLS_84 = __VLS_83({}, ...__VLS_functionalComponentArgsRest(__VLS_83));
        let __VLS_87;
        /** @ts-ignore @type { | typeof GhostTimePickerContent} */
        GhostTimePickerContent;
        // @ts-ignore
        const __VLS_88 = __VLS_asFunctionalComponent1(__VLS_87, new __VLS_87({
        // @ts-ignore
        }));
        const __VLS_89 = __VLS_88({}, ...__VLS_functionalComponentArgsRest(__VLS_88));
        // @ts-ignore
        [];
    }
    let __VLS_92;
    /** @ts-ignore @type { | typeof GhostFieldError} */
    GhostFieldError;
    // @ts-ignore
    const __VLS_93 = __VLS_asFunctionalComponent1(__VLS_92, new __VLS_92({
    // @ts-ignore
    }));
    const __VLS_94 = __VLS_93({}, ...__VLS_functionalComponentArgsRest(__VLS_93));
    // @ts-ignore
    [];
    let __VLS_97;
    /** @ts-ignore @type { | typeof GhostDateTimePickerOccurrence} */
    GhostDateTimePickerOccurrence;
    // @ts-ignore
    const __VLS_98 = __VLS_asFunctionalComponent1(__VLS_97, new __VLS_97({
    // @ts-ignore
    }));
    const __VLS_99 = __VLS_98({}, ...__VLS_functionalComponentArgsRest(__VLS_98));
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_102;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_103 = __VLS_asFunctionalComponent1(__VLS_102, new __VLS_102({
        // @ts-ignore
        type: "submit",
    }));
    const __VLS_104 = __VLS_103({
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_103));
    var __VLS_105;
    const { default: __VLS_107 } = __VLS_nonNull(__VLS_105.slots);
    // @ts-ignore
    [];
    if (saved.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "saved" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['saved']} */ ;
        (saved.value);
    }
    // @ts-ignore
    [saved, saved,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
