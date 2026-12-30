import { reactive, ref, useTemplateRef } from 'vue';
import { GhostForm, } from '@ghostvue/vue';
import { GhostButton, GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldError, GhostFieldLabel, GhostPinInput, } from '@ghostvue/themes';
const schema = {
    '~standard': {
        version: 1,
        vendor: 'example',
        validate(raw) {
            const value = raw;
            return value.code.length === 6
                ? { value }
                : { issues: [{ message: 'Enter all 6 digits.', path: ['code'] }] };
        },
    },
};
const values = reactive({ code: '' });
const message = ref('');
const form = useTemplateRef('form');
function signIn() {
    message.value = 'Signed in.';
}
// The code is already in `values` when `complete` fires.
function sendForm() {
    void form.value?.submit();
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(values, {});
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostForm | typeof GhostForm} */
    GhostForm;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onSubmit': {} }, ref: "form", ...{ class: "sign-in-code" }, values: values.value, schema: __VLS_unwrap(schema, {}),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onSubmit': {} },
        ref: "form",
        ...{ class: "sign-in-code" },
        values: values.value,
        schema: __VLS_unwrap(schema, {}),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.submit} */
        onSubmit: (signIn),
    };
    void __VLS_6;
    /** @type {__VLS_StyleScopedClasses['sign-in-code']} */ ;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        name: "code", required: true,
    }));
    const __VLS_10 = __VLS_9({
        name: "code",
        required: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    var __VLS_11;
    const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
    let __VLS_14;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
    // @ts-ignore
    }));
    const __VLS_16 = __VLS_15({}, ...__VLS_functionalComponentArgsRest(__VLS_15));
    var __VLS_17;
    const { default: __VLS_19 } = __VLS_nonNull(__VLS_17.slots);
    // @ts-ignore
    [values, schema,];
    let __VLS_20;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
    // @ts-ignore
    }));
    const __VLS_22 = __VLS_21({}, ...__VLS_functionalComponentArgsRest(__VLS_21));
    var __VLS_23;
    {
        const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_25));
        let __VLS_26;
        /** @ts-ignore @type { | typeof GhostPinInput} */
        GhostPinInput;
        // @ts-ignore
        const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
            // @ts-ignore
            ...{ 'onComplete': {} }, ...(field), modelValue: (values.value.code), name: "code",
        }));
        const __VLS_28 = __VLS_27({
            ...{ 'onComplete': {} },
            ...(field),
            modelValue: (values.value.code),
            name: "code",
        }, ...__VLS_functionalComponentArgsRest(__VLS_27));
        let __VLS_31;
        const __VLS_32 = {
            /** @type {typeof __VLS_31.complete} */
            onComplete: (sendForm),
        };
        void __VLS_32;
        var __VLS_29;
        var __VLS_30;
        // @ts-ignore
        [values,];
    }
    let __VLS_33;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_34 = __VLS_asFunctionalComponent1(__VLS_33, new __VLS_33({
    // @ts-ignore
    }));
    const __VLS_35 = __VLS_34({}, ...__VLS_functionalComponentArgsRest(__VLS_34));
    var __VLS_36;
    const { default: __VLS_38 } = __VLS_nonNull(__VLS_36.slots);
    // @ts-ignore
    [];
    let __VLS_39;
    /** @ts-ignore @type { | typeof GhostFieldError} */
    GhostFieldError;
    // @ts-ignore
    const __VLS_40 = __VLS_asFunctionalComponent1(__VLS_39, new __VLS_39({
    // @ts-ignore
    }));
    const __VLS_41 = __VLS_40({}, ...__VLS_functionalComponentArgsRest(__VLS_40));
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "sign-in-code__actions" },
    });
    /** @type {__VLS_StyleScopedClasses['sign-in-code__actions']} */ ;
    let __VLS_44;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_45 = __VLS_asFunctionalComponent1(__VLS_44, new __VLS_44({
        // @ts-ignore
        type: "submit",
    }));
    const __VLS_46 = __VLS_45({
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_45));
    var __VLS_47;
    const { default: __VLS_49 } = __VLS_nonNull(__VLS_47.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "sign-in-code__message" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['sign-in-code__message']} */ ;
    (__VLS_unwrap(message, {}));
    // @ts-ignore
    [message,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
