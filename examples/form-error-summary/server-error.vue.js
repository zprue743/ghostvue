import { reactive, ref } from 'vue';
import { GhostForm, } from '@ghostvue/vue';
import { GhostButton, GhostField, GhostFieldControl, GhostFieldError, GhostFieldLabel, GhostFormErrorSummary, GhostInput, } from '@ghostvue/themes';
const schema = {
    '~standard': {
        version: 1,
        vendor: 'example',
        validate(raw) {
            const value = raw;
            return value.address
                ? { value }
                : { issues: [{ message: 'Enter an address.', path: ['address'] }] };
        },
    },
};
const values = reactive({ address: 'acme' });
const message = ref('');
/** Stands in for your server: "acme" is taken, and "offline" fails. */
async function createWorkspace(address) {
    await new Promise((resolve) => setTimeout(resolve, 400));
    if (address === 'offline')
        return { form: 'The service is not available.' };
    if (address === 'acme')
        return { address: 'This address is taken.' };
    return {};
}
function save({ output, waitUntil, setFieldErrors, setFormErrors, }) {
    message.value = 'Creating the workspace…';
    waitUntil(createWorkspace(output.address).then((problem) => {
        if (problem.form)
            setFormErrors([problem.form]);
        if (problem.address)
            setFieldErrors('address', [problem.address]);
        message.value =
            problem.form || problem.address ? '' : 'Workspace created.';
    }));
}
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
        ...{ 'onSubmit': {} }, ...{ 'onInvalid': {} }, ...{ class: "workspace" }, values: values.value, schema: __VLS_unwrap(schema, {}),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onSubmit': {} },
        ...{ 'onInvalid': {} },
        ...{ class: "workspace" },
        values: values.value,
        schema: __VLS_unwrap(schema, {}),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.submit} */
        onSubmit: (save),
    };
    void __VLS_6;
    const __VLS_7 = {
        /** @type {typeof __VLS_5.invalid} */
        onInvalid: (...[$event]) => {
            void $event;
            return (message.value = '');
            // @ts-ignore
            [values, schema, message,];
        },
    };
    void __VLS_7;
    /** @type {__VLS_StyleScopedClasses['workspace']} */ ;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_8 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_9;
    /** @ts-ignore @type { | typeof GhostFormErrorSummary} */
    GhostFormErrorSummary;
    // @ts-ignore
    const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
    // @ts-ignore
    }));
    const __VLS_11 = __VLS_10({}, ...__VLS_functionalComponentArgsRest(__VLS_10));
    let __VLS_14;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
        // @ts-ignore
        name: "address",
    }));
    const __VLS_16 = __VLS_15({
        name: "address",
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
        let __VLS_32;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
            // @ts-ignore
            ...(field), modelValue: (values.value.address), name: "address", autocomplete: "off", block: true,
        }));
        const __VLS_34 = __VLS_33({
            ...(field),
            modelValue: (values.value.address),
            name: "address",
            autocomplete: "off",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_33));
        // @ts-ignore
        [values,];
    }
    let __VLS_37;
    /** @ts-ignore @type { | typeof GhostFieldError} */
    GhostFieldError;
    // @ts-ignore
    const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
    // @ts-ignore
    }));
    const __VLS_39 = __VLS_38({}, ...__VLS_functionalComponentArgsRest(__VLS_38));
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "workspace__actions" },
    });
    /** @type {__VLS_StyleScopedClasses['workspace__actions']} */ ;
    let __VLS_42;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
        // @ts-ignore
        type: "submit",
    }));
    const __VLS_44 = __VLS_43({
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_43));
    var __VLS_45;
    const { default: __VLS_47 } = __VLS_nonNull(__VLS_45.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "workspace__message" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['workspace__message']} */ ;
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
