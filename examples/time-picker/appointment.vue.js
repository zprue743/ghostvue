import { shallowReactive, shallowRef } from 'vue';
import { GhostForm, } from '@ghostvue/vue';
import { GhostButton, GhostField, GhostFieldControl, GhostFieldError, GhostFieldLabel, GhostTimePicker, GhostTimePickerContent, GhostTimePickerInput, GhostTimePickerTrigger, parseTime, Time, } from '@ghostvue/themes';
const opens = new Time(9);
const closes = new Time(17);
const booked = ['09:15', '09:30', '10:00', '14:30'].map((time) => parseTime(time));
function isBooked(time) {
    return booked.some((other) => time.compare(other) === 0);
}
const values = shallowReactive({ time: null });
const confirmed = shallowRef('');
// The picker reports text that it cannot use, so the schema only has to ask
// for a time.
const schema = {
    '~standard': {
        version: 1,
        vendor: 'example',
        validate(input) {
            const { time } = input;
            return time
                ? { value: { time } }
                : { issues: [{ message: 'Choose a time.', path: ['time'] }] };
        },
    },
};
function book({ output }) {
    confirmed.value = output.time.toString().slice(0, 5);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(values, {});
    __VLS_withDotValue(confirmed, {});
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostForm | typeof GhostForm} */
    GhostForm;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onSubmit': {} }, ...{ class: "appointment" }, schema: (__VLS_unwrap(schema, {})), values: (values.value),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onSubmit': {} },
        ...{ class: "appointment" },
        schema: (__VLS_unwrap(schema, {})),
        values: (values.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.submit} */
        onSubmit: (book),
    };
    void __VLS_6;
    /** @type {__VLS_StyleScopedClasses['appointment']} */ ;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostTimePicker | typeof GhostTimePicker} */
    GhostTimePicker;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        modelValue: (values.value.time), name: "time", minValue: (__VLS_unwrap(opens, {})), maxValue: (__VLS_unwrap(closes, {})), step: (15), listStep: (15), isTimeDisabled: (isBooked), messages: ({ unavailable: 'This time is booked. Choose another one.' }), required: true,
    }));
    const __VLS_10 = __VLS_9({
        modelValue: (values.value.time),
        name: "time",
        minValue: (__VLS_unwrap(opens, {})),
        maxValue: (__VLS_unwrap(closes, {})),
        step: (15),
        listStep: (15),
        isTimeDisabled: (isBooked),
        messages: ({ unavailable: 'This time is booked. Choose another one.' }),
        required: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    var __VLS_11;
    const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
    let __VLS_14;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
        // @ts-ignore
        name: "time",
    }));
    const __VLS_16 = __VLS_15({
        name: "time",
    }, ...__VLS_functionalComponentArgsRest(__VLS_15));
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
    [schema, values, values, opens, closes,];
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
            ...{ class: "time-row" },
        });
        /** @type {__VLS_StyleScopedClasses['time-row']} */ ;
        let __VLS_32;
        /** @ts-ignore @type { | typeof GhostTimePickerInput} */
        GhostTimePickerInput;
        // @ts-ignore
        const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
            // @ts-ignore
            ...(field),
        }));
        const __VLS_34 = __VLS_33({
            ...(field),
        }, ...__VLS_functionalComponentArgsRest(__VLS_33));
        let __VLS_37;
        /** @ts-ignore @type { | typeof GhostTimePickerTrigger} */
        GhostTimePickerTrigger;
        // @ts-ignore
        const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
            // @ts-ignore
            'aria-label': "Show appointment times",
        }));
        const __VLS_39 = __VLS_38({
            'aria-label': "Show appointment times",
        }, ...__VLS_functionalComponentArgsRest(__VLS_38));
        let __VLS_42;
        /** @ts-ignore @type { | typeof GhostTimePickerContent | typeof GhostTimePickerContent} */
        GhostTimePickerContent;
        // @ts-ignore
        const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
        // @ts-ignore
        }));
        const __VLS_44 = __VLS_43({}, ...__VLS_functionalComponentArgsRest(__VLS_43));
        var __VLS_45;
        const { default: __VLS_47 } = __VLS_nonNull(__VLS_45.slots);
        {
            const { option: __VLS_48 } = __VLS_nonNull(__VLS_45.slots);
            const [{ text, disabled }] = __VLS_vSlot(__VLS_nonNull(__VLS_48));
            (text);
            if (disabled) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "booked" },
                });
                /** @type {__VLS_StyleScopedClasses['booked']} */ ;
            }
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    let __VLS_49;
    /** @ts-ignore @type { | typeof GhostFieldError} */
    GhostFieldError;
    // @ts-ignore
    const __VLS_50 = __VLS_asFunctionalComponent1(__VLS_49, new __VLS_49({
    // @ts-ignore
    }));
    const __VLS_51 = __VLS_50({}, ...__VLS_functionalComponentArgsRest(__VLS_50));
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_54;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_55 = __VLS_asFunctionalComponent1(__VLS_54, new __VLS_54({
        // @ts-ignore
        type: "submit",
    }));
    const __VLS_56 = __VLS_55({
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_55));
    var __VLS_57;
    const { default: __VLS_59 } = __VLS_nonNull(__VLS_57.slots);
    // @ts-ignore
    [];
    if (confirmed.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            role: "status",
        });
        (confirmed.value);
    }
    // @ts-ignore
    [confirmed, confirmed,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
