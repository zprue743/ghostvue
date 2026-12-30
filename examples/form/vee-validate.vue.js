import { useForm } from 'vee-validate';
import { nextTick, ref, useTemplateRef, watch } from 'vue';
import { GhostButton, GhostCard, GhostField, GhostInput, GhostNumberInput, GhostSelect, GhostSelectContent, GhostSelectOption, GhostSelectTrigger, GhostSelectValue, } from '@ghostvue/themes';
/** Stands in for the server, which rejects a person who is already a member. */
async function sendInvitation(values) {
    await new Promise((resolve) => setTimeout(resolve, 80));
    return values.email === 'taken@example.com'
        ? 'This person is already a member.'
        : undefined;
}
const form = useTemplateRef('form');
const status = ref('');
const { defineField, errors, handleSubmit, isSubmitting, resetForm, submitCount, } = useForm({
    initialValues: { email: '', role: undefined, spendingLimit: 50 },
    // Your own Zod, Valibot or Yup schema goes here in the same way.
    validationSchema: {
        email: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ||
            'Enter an address like name@example.com.',
        role: (value) => Boolean(value) || 'Choose a role.',
        spendingLimit: (value) => (value !== null && value <= 500) || 'Enter an amount up to $500.',
    },
});
// Say nothing while someone fills in the form for the first time. After a
// submit, each edit checks its field again.
const afterSubmit = () => ({
    validateOnModelUpdate: submitCount.value > 0,
});
const [email] = defineField('email', afterSubmit);
const [role] = defineField('role', afterSubmit);
const [spendingLimit] = defineField('spendingLimit', afterSubmit);
// The server's answer stays apart from `errors`: VeeValidate replaces those
// whenever any field is checked. It goes away with the address it is about.
const emailServerError = ref('');
watch(email, () => {
    emailServerError.value = '';
});
async function focusFirstInvalid() {
    await nextTick();
    form.value?.querySelector('[aria-invalid="true"]')?.focus();
}
const save = handleSubmit(async (values) => {
    emailServerError.value = '';
    status.value = '';
    const rejection = await sendInvitation(values);
    if (rejection) {
        // The fields stay editable during a save, so the answer may be about an
        // address that is no longer there.
        if (values.email !== email.value)
            return;
        emailServerError.value = rejection;
        await focusFirstInvalid();
        return;
    }
    status.value = `Invited ${values.email} as ${values.role ?? ''}.`;
}, () => void focusFirstInvalid());
function submit() {
    // Enter in a text field submits again even while the button is loading.
    if (!isSubmitting.value)
        void save();
}
function reset() {
    resetForm();
    emailServerError.value = '';
    status.value = '';
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(errors, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (submit) },
        ref: "form",
        ...{ class: "vee-validate-form" },
        'aria-labelledby': "vee-validate-form-title",
        novalidate: true,
    });
    /** @type {__VLS_StyleScopedClasses['vee-validate-form']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "vee-validate-form-title",
            ...{ class: "vee-validate-form__title" },
        });
        /** @type {__VLS_StyleScopedClasses['vee-validate-form__title']} */ ;
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "vee-validate-form__fields" },
    });
    /** @type {__VLS_StyleScopedClasses['vee-validate-form__fields']} */ ;
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        label: "Email", description: "Try taken@example.com for an answer from the server.", error: (errors.value.email || __VLS_unwrap(emailServerError, {})), required: true,
    }));
    const __VLS_9 = __VLS_8({
        label: "Email",
        description: "Try taken@example.com for an answer from the server.",
        error: (errors.value.email || __VLS_unwrap(emailServerError, {})),
        required: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    var __VLS_10;
    {
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        const [{ control }] = __VLS_vSlot(__VLS_nonNull(__VLS_12));
        let __VLS_13;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
            // @ts-ignore
            ...(control), modelValue: (__VLS_unwrap(email, {})), type: "email", name: "email", autocomplete: "off", block: true,
        }));
        const __VLS_15 = __VLS_14({
            ...(control),
            modelValue: (__VLS_unwrap(email, {})),
            type: "email",
            name: "email",
            autocomplete: "off",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_14));
        // @ts-ignore
        [errors, emailServerError, email,];
    }
    let __VLS_18;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
        // @ts-ignore
        label: "Role", error: (errors.value.role), required: true,
    }));
    const __VLS_20 = __VLS_19({
        label: "Role",
        error: (errors.value.role),
        required: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_19));
    var __VLS_21;
    {
        const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
        const [{ control }] = __VLS_vSlot(__VLS_nonNull(__VLS_23));
        let __VLS_24;
        /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
        GhostSelect;
        // @ts-ignore
        const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
            // @ts-ignore
            modelValue: (__VLS_unwrap(role, {})), name: "role", placeholder: "Choose a role",
        }));
        const __VLS_26 = __VLS_25({
            modelValue: (__VLS_unwrap(role, {})),
            name: "role",
            placeholder: "Choose a role",
        }, ...__VLS_functionalComponentArgsRest(__VLS_25));
        var __VLS_27;
        const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
        let __VLS_30;
        /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
        GhostSelectTrigger;
        // @ts-ignore
        const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
            // @ts-ignore
            ...(control),
        }));
        const __VLS_32 = __VLS_31({
            ...(control),
        }, ...__VLS_functionalComponentArgsRest(__VLS_31));
        var __VLS_33;
        const { default: __VLS_35 } = __VLS_nonNull(__VLS_33.slots);
        let __VLS_36;
        /** @ts-ignore @type { | typeof GhostSelectValue} */
        GhostSelectValue;
        // @ts-ignore
        const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
        // @ts-ignore
        }));
        const __VLS_38 = __VLS_37({}, ...__VLS_functionalComponentArgsRest(__VLS_37));
        // @ts-ignore
        [errors, role,];
        let __VLS_41;
        /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
        GhostSelectContent;
        // @ts-ignore
        const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
        // @ts-ignore
        }));
        const __VLS_43 = __VLS_42({}, ...__VLS_functionalComponentArgsRest(__VLS_42));
        var __VLS_44;
        const { default: __VLS_46 } = __VLS_nonNull(__VLS_44.slots);
        let __VLS_47;
        /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
        GhostSelectOption;
        // @ts-ignore
        const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
            // @ts-ignore
            value: "Editor",
        }));
        const __VLS_49 = __VLS_48({
            value: "Editor",
        }, ...__VLS_functionalComponentArgsRest(__VLS_48));
        var __VLS_50;
        const { default: __VLS_52 } = __VLS_nonNull(__VLS_50.slots);
        // @ts-ignore
        [];
        let __VLS_53;
        /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
        GhostSelectOption;
        // @ts-ignore
        const __VLS_54 = __VLS_asFunctionalComponent1(__VLS_53, new __VLS_53({
            // @ts-ignore
            value: "Viewer",
        }));
        const __VLS_55 = __VLS_54({
            value: "Viewer",
        }, ...__VLS_functionalComponentArgsRest(__VLS_54));
        var __VLS_56;
        const { default: __VLS_58 } = __VLS_nonNull(__VLS_56.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    let __VLS_59;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_60 = __VLS_asFunctionalComponent1(__VLS_59, new __VLS_59({
        // @ts-ignore
        label: "Monthly spending limit", error: (errors.value.spendingLimit), required: true,
    }));
    const __VLS_61 = __VLS_60({
        label: "Monthly spending limit",
        error: (errors.value.spendingLimit),
        required: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_60));
    var __VLS_62;
    {
        const { default: __VLS_64 } = __VLS_nonNull(__VLS_62.slots);
        const [{ control }] = __VLS_vSlot(__VLS_nonNull(__VLS_64));
        let __VLS_65;
        /** @ts-ignore @type { | typeof GhostNumberInput} */
        GhostNumberInput;
        // @ts-ignore
        const __VLS_66 = __VLS_asFunctionalComponent1(__VLS_65, new __VLS_65({
            // @ts-ignore
            ...(control), modelValue: (__VLS_unwrap(spendingLimit, {})), name: "spendingLimit", min: (0), formatOptions: ({ style: 'currency', currency: 'USD' }),
        }));
        const __VLS_67 = __VLS_66({
            ...(control),
            modelValue: (__VLS_unwrap(spendingLimit, {})),
            name: "spendingLimit",
            min: (0),
            formatOptions: ({ style: 'currency', currency: 'USD' }),
        }, ...__VLS_functionalComponentArgsRest(__VLS_66));
        // @ts-ignore
        [errors, spendingLimit,];
    }
    {
        const { footer: __VLS_70 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "vee-validate-form__actions" },
        });
        /** @type {__VLS_StyleScopedClasses['vee-validate-form__actions']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "vee-validate-form__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['vee-validate-form__status']} */ ;
        (__VLS_unwrap(status, {}));
        let __VLS_71;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_72 = __VLS_asFunctionalComponent1(__VLS_71, new __VLS_71({
            // @ts-ignore
            ...{ 'onClick': {} }, type: "button", variant: "ghost", tone: "neutral", disabled: (__VLS_unwrap(isSubmitting, {})),
        }));
        const __VLS_73 = __VLS_72({
            ...{ 'onClick': {} },
            type: "button",
            variant: "ghost",
            tone: "neutral",
            disabled: (__VLS_unwrap(isSubmitting, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_72));
        let __VLS_76;
        const __VLS_77 = {
            /** @type {typeof __VLS_76.click} */
            onClick: (reset),
        };
        void __VLS_77;
        var __VLS_74;
        var __VLS_75;
        const { default: __VLS_78 } = __VLS_nonNull(__VLS_74.slots);
        // @ts-ignore
        [status, isSubmitting,];
        let __VLS_79;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_80 = __VLS_asFunctionalComponent1(__VLS_79, new __VLS_79({
            // @ts-ignore
            type: "submit", loading: (__VLS_unwrap(isSubmitting, {})),
        }));
        const __VLS_81 = __VLS_80({
            type: "submit",
            loading: (__VLS_unwrap(isSubmitting, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_80));
        var __VLS_82;
        const { default: __VLS_84 } = __VLS_nonNull(__VLS_82.slots);
        // @ts-ignore
        [isSubmitting,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
