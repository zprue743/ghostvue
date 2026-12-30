import { reactive, ref } from 'vue';
import { GhostButton, GhostField, GhostFieldControl, GhostFieldError, GhostFieldLabel, GhostInput, useGhostForm, } from '@ghostvue/vue';
const inviteSchema = {
    '~standard': {
        version: 1,
        vendor: 'example',
        validate(raw) {
            const data = raw;
            const email = data.email.trim().toLowerCase();
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                return {
                    issues: [
                        {
                            message: 'Enter a valid teammate email address.',
                            path: ['email'],
                        },
                    ],
                };
            }
            return { value: { email } };
        },
    },
};
const values = reactive({ email: '' });
const invitedEmail = ref('');
const form = useGhostForm({
    schema: inviteSchema,
    values,
    onSubmit({ output }) {
        invitedEmail.value = output.email;
    },
    onReset() {
        values.email = '';
        invitedEmail.value = '';
    },
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(form, {});
    __VLS_withDotValue(values, {});
    __VLS_withDotValue(invitedEmail, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['headless-form__input']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ class: "headless-form" },
        ...(form.value.formProps.value),
    });
    /** @type {__VLS_StyleScopedClasses['headless-form']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        name: "email", required: true, ...{ class: "headless-form__field" },
    }));
    const __VLS_2 = __VLS_1({
        name: "email",
        required: true,
        ...{ class: "headless-form__field" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['headless-form__field']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        ...{ class: "headless-form__label" },
    }));
    const __VLS_8 = __VLS_7({
        ...{ class: "headless-form__label" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    /** @type {__VLS_StyleScopedClasses['headless-form__label']} */ ;
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    // @ts-ignore
    [form,];
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    // @ts-ignore
    }));
    const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
    var __VLS_15;
    {
        const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_17));
        let __VLS_18;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
            // @ts-ignore
            ...(field), modelValue: (values.value.email), type: "email", name: "email", ...{ class: "headless-form__input" },
        }));
        const __VLS_20 = __VLS_19({
            ...(field),
            modelValue: (values.value.email),
            type: "email",
            name: "email",
            ...{ class: "headless-form__input" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_19));
        /** @type {__VLS_StyleScopedClasses['headless-form__input']} */ ;
        // @ts-ignore
        [values,];
    }
    let __VLS_23;
    /** @ts-ignore @type { | typeof GhostFieldError} */
    GhostFieldError;
    // @ts-ignore
    const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
        // @ts-ignore
        ...{ class: "headless-form__error" },
    }));
    const __VLS_25 = __VLS_24({
        ...{ class: "headless-form__error" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_24));
    /** @type {__VLS_StyleScopedClasses['headless-form__error']} */ ;
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "headless-form__actions" },
    });
    /** @type {__VLS_StyleScopedClasses['headless-form__actions']} */ ;
    let __VLS_28;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new __VLS_28({
        // @ts-ignore
        type: "submit", ...{ class: "headless-form__button" },
    }));
    const __VLS_30 = __VLS_29({
        type: "submit",
        ...{ class: "headless-form__button" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_29));
    /** @type {__VLS_StyleScopedClasses['headless-form__button']} */ ;
    var __VLS_31;
    const { default: __VLS_33 } = __VLS_nonNull(__VLS_31.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "headless-form__status" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['headless-form__status']} */ ;
    (invitedEmail.value ? `Invited ${invitedEmail.value}` : '');
    // @ts-ignore
    [invitedEmail, invitedEmail,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
