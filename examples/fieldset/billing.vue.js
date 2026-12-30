import { reactive, ref } from 'vue';
import { GhostForm } from '@ghostvue/vue';
import { GhostButton, GhostField, GhostFieldControl, GhostFieldError, GhostFieldLabel, GhostFieldset, GhostInput, } from '@ghostvue/themes';
const schema = {
    '~standard': {
        version: 1,
        vendor: 'example',
        validate(raw) {
            const value = raw;
            const { city, postcode } = value.billing;
            if (!city) {
                return {
                    issues: [{ message: 'Enter a city.', path: ['billing', 'city'] }],
                };
            }
            // A rule about both fields belongs to the group.
            if (city === 'Madison' && !postcode.startsWith('537')) {
                return {
                    issues: [
                        {
                            message: 'Check the city and postal code together.',
                            path: ['billing'],
                        },
                    ],
                };
            }
            return { value };
        },
    },
};
const values = reactive({
    billing: { city: 'Madison', postcode: '60601' },
});
const message = ref('');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(message, {});
    __VLS_withDotValue(values, {});
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostForm | typeof GhostForm} */
    GhostForm;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onSubmit': {} }, ...{ 'onInvalid': {} }, ...{ class: "order" }, values: values.value, schema: __VLS_unwrap(schema, {}),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onSubmit': {} },
        ...{ 'onInvalid': {} },
        ...{ class: "order" },
        values: values.value,
        schema: __VLS_unwrap(schema, {}),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.submit} */
        onSubmit: (...[$event]) => {
            void $event;
            return (message.value = 'Address saved.');
            // @ts-ignore
            [values, schema, message,];
        },
    };
    void __VLS_6;
    const __VLS_7 = {
        /** @type {typeof __VLS_5.invalid} */
        onInvalid: (...[$event]) => {
            void $event;
            return (message.value = '');
            // @ts-ignore
            [message,];
        },
    };
    void __VLS_7;
    /** @type {__VLS_StyleScopedClasses['order']} */ ;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_8 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_9;
    /** @ts-ignore @type { | typeof GhostFieldset | typeof GhostFieldset} */
    GhostFieldset;
    // @ts-ignore
    const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
        // @ts-ignore
        name: "billing",
    }));
    const __VLS_11 = __VLS_10({
        name: "billing",
    }, ...__VLS_functionalComponentArgsRest(__VLS_10));
    var __VLS_12;
    const { default: __VLS_14 } = __VLS_nonNull(__VLS_12.slots);
    {
        const { legend: __VLS_15 } = __VLS_nonNull(__VLS_12.slots);
        // @ts-ignore
        [];
    }
    {
        const { description: __VLS_16 } = __VLS_nonNull(__VLS_12.slots);
        // @ts-ignore
        [];
    }
    let __VLS_17;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
        // @ts-ignore
        name: "billing.city",
    }));
    const __VLS_19 = __VLS_18({
        name: "billing.city",
    }, ...__VLS_functionalComponentArgsRest(__VLS_18));
    var __VLS_20;
    const { default: __VLS_22 } = __VLS_nonNull(__VLS_20.slots);
    let __VLS_23;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
    // @ts-ignore
    }));
    const __VLS_25 = __VLS_24({}, ...__VLS_functionalComponentArgsRest(__VLS_24));
    var __VLS_26;
    const { default: __VLS_28 } = __VLS_nonNull(__VLS_26.slots);
    // @ts-ignore
    [];
    let __VLS_29;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
    // @ts-ignore
    }));
    const __VLS_31 = __VLS_30({}, ...__VLS_functionalComponentArgsRest(__VLS_30));
    var __VLS_32;
    {
        const { default: __VLS_34 } = __VLS_nonNull(__VLS_32.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_34));
        let __VLS_35;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
            // @ts-ignore
            ...(field), modelValue: (values.value.billing.city), name: "city", autocomplete: "billing address-level2", block: true,
        }));
        const __VLS_37 = __VLS_36({
            ...(field),
            modelValue: (values.value.billing.city),
            name: "city",
            autocomplete: "billing address-level2",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_36));
        // @ts-ignore
        [values,];
    }
    let __VLS_40;
    /** @ts-ignore @type { | typeof GhostFieldError} */
    GhostFieldError;
    // @ts-ignore
    const __VLS_41 = __VLS_asFunctionalComponent1(__VLS_40, new __VLS_40({
    // @ts-ignore
    }));
    const __VLS_42 = __VLS_41({}, ...__VLS_functionalComponentArgsRest(__VLS_41));
    // @ts-ignore
    [];
    let __VLS_45;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_46 = __VLS_asFunctionalComponent1(__VLS_45, new __VLS_45({
        // @ts-ignore
        name: "billing.postcode",
    }));
    const __VLS_47 = __VLS_46({
        name: "billing.postcode",
    }, ...__VLS_functionalComponentArgsRest(__VLS_46));
    var __VLS_48;
    const { default: __VLS_50 } = __VLS_nonNull(__VLS_48.slots);
    let __VLS_51;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_52 = __VLS_asFunctionalComponent1(__VLS_51, new __VLS_51({
    // @ts-ignore
    }));
    const __VLS_53 = __VLS_52({}, ...__VLS_functionalComponentArgsRest(__VLS_52));
    var __VLS_54;
    const { default: __VLS_56 } = __VLS_nonNull(__VLS_54.slots);
    // @ts-ignore
    [];
    let __VLS_57;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_58 = __VLS_asFunctionalComponent1(__VLS_57, new __VLS_57({
    // @ts-ignore
    }));
    const __VLS_59 = __VLS_58({}, ...__VLS_functionalComponentArgsRest(__VLS_58));
    var __VLS_60;
    {
        const { default: __VLS_62 } = __VLS_nonNull(__VLS_60.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_62));
        let __VLS_63;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_64 = __VLS_asFunctionalComponent1(__VLS_63, new __VLS_63({
            // @ts-ignore
            ...(field), modelValue: (values.value.billing.postcode), name: "postcode", autocomplete: "billing postal-code", block: true,
        }));
        const __VLS_65 = __VLS_64({
            ...(field),
            modelValue: (values.value.billing.postcode),
            name: "postcode",
            autocomplete: "billing postal-code",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_64));
        // @ts-ignore
        [values,];
    }
    let __VLS_68;
    /** @ts-ignore @type { | typeof GhostFieldError} */
    GhostFieldError;
    // @ts-ignore
    const __VLS_69 = __VLS_asFunctionalComponent1(__VLS_68, new __VLS_68({
    // @ts-ignore
    }));
    const __VLS_70 = __VLS_69({}, ...__VLS_functionalComponentArgsRest(__VLS_69));
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "order__actions" },
    });
    /** @type {__VLS_StyleScopedClasses['order__actions']} */ ;
    let __VLS_73;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_74 = __VLS_asFunctionalComponent1(__VLS_73, new __VLS_73({
        // @ts-ignore
        type: "submit",
    }));
    const __VLS_75 = __VLS_74({
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_74));
    var __VLS_76;
    const { default: __VLS_78 } = __VLS_nonNull(__VLS_76.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "order__message" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['order__message']} */ ;
    (message.value);
    // @ts-ignore
    [message,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
