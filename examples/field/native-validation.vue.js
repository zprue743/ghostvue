import { nextTick, reactive, ref } from 'vue';
import { GhostButton, GhostCard, GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldError, GhostFieldLabel, GhostInput, } from '@ghostvue/themes';
const name = ref('');
const email = ref('');
const errors = reactive({ name: '', email: '' });
// Errors stay hidden until the first submit, then follow each edit.
const attempted = ref(false);
const sent = ref('');
function isContactField(value) {
    return value === 'name' || value === 'email';
}
/*
 * Own copy for the failures these rules can produce. The browser's
 * `validationMessage` depends on its language and engine, so it is only the
 * fallback for a constraint this example does not set.
 */
function messageFor(field, control) {
    const { validity } = control;
    if (validity.valid)
        return '';
    if (validity.valueMissing) {
        return field === 'name' ? 'Enter your name.' : 'Enter your email address.';
    }
    if (validity.typeMismatch) {
        return 'Enter an email address like ada@example.com.';
    }
    return control.validationMessage;
}
/** Reads the browser's validity for every contact input in document order. */
function validate(form) {
    const invalid = [];
    for (const control of form.elements) {
        if (!(control instanceof HTMLInputElement))
            continue;
        const field = control.name;
        if (!isContactField(field))
            continue;
        errors[field] = messageFor(field, control);
        if (errors[field])
            invalid.push(control);
    }
    return invalid;
}
async function submit(event) {
    const form = event.currentTarget;
    if (!(form instanceof HTMLFormElement))
        return;
    attempted.value = true;
    const invalid = validate(form);
    if (invalid.length === 0) {
        sent.value = `Thanks, ${name.value.trim()}. We will reply to ${email.value}.`;
        return;
    }
    sent.value = '';
    const first = invalid[0];
    if (!first)
        return;
    await untilDescribedByError(first);
    first.focus();
}
/*
 * A newly shown GhostFieldError reports its content after it mounts, and the
 * field links it through `aria-describedby` on a later render. Focus waits for
 * that link so a screen reader announces the message with the field; the
 * bound only guards against a link that never comes.
 */
async function untilDescribedByError(control) {
    for (let tick = 0; tick < 5; tick += 1) {
        await nextTick();
        const ids = control.getAttribute('aria-describedby')?.split(/\s+/) ?? [];
        const linked = ids.some((id) => control.ownerDocument.getElementById(id)?.dataset['part'] === 'error');
        if (linked)
            return;
    }
}
function revalidate(event) {
    sent.value = '';
    const control = event.target;
    if (!attempted.value || !(control instanceof HTMLInputElement))
        return;
    const field = control.name;
    if (isContactField(field))
        errors[field] = messageFor(field, control);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(errors, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['contact-form']} */ ;
    /** @type {__VLS_StyleScopedClasses['contact-form']} */ ;
    /** @type {__VLS_StyleScopedClasses['contact-form']} */ ;
    /** @type {__VLS_StyleScopedClasses['contact-form__actions']} */ ;
    /** @type {__VLS_StyleScopedClasses['contact-form__status']} */ ;
    /** @type {__VLS_StyleScopedClasses['contact-form']} */ ;
    /** @type {__VLS_StyleScopedClasses['contact-form__action']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (submit) },
        ...{ onInput: (revalidate) },
        ...{ class: "contact-form" },
        novalidate: true,
    });
    /** @type {__VLS_StyleScopedClasses['contact-form']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        as: "section", 'aria-labelledby': "field-contact-title",
    }));
    const __VLS_2 = __VLS_1({
        as: "section",
        'aria-labelledby': "field-contact-title",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "contact-form__header" },
        });
        /** @type {__VLS_StyleScopedClasses['contact-form__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "field-contact-title",
            ...{ class: "contact-form__title" },
        });
        /** @type {__VLS_StyleScopedClasses['contact-form__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "contact-form__lead" },
        });
        /** @type {__VLS_StyleScopedClasses['contact-form__lead']} */ ;
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "contact-form__fields" },
    });
    /** @type {__VLS_StyleScopedClasses['contact-form__fields']} */ ;
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        required: true, invalid: (errors.value.name !== ''),
    }));
    const __VLS_9 = __VLS_8({
        required: true,
        invalid: (errors.value.name !== ''),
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
    // @ts-ignore
    [errors,];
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
        let __VLS_25;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
            // @ts-ignore
            ...(field), modelValue: (__VLS_unwrap(name, {})), name: "name", autocomplete: "name", block: true,
        }));
        const __VLS_27 = __VLS_26({
            ...(field),
            modelValue: (__VLS_unwrap(name, {})),
            name: "name",
            autocomplete: "name",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_26));
        // @ts-ignore
        [name,];
    }
    if (errors.value.name) {
        let __VLS_30;
        /** @ts-ignore @type { | typeof GhostFieldError | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
        // @ts-ignore
        }));
        const __VLS_32 = __VLS_31({}, ...__VLS_functionalComponentArgsRest(__VLS_31));
        var __VLS_33;
        const { default: __VLS_35 } = __VLS_nonNull(__VLS_33.slots);
        (errors.value.name);
        // @ts-ignore
        [errors, errors,];
    }
    // @ts-ignore
    [];
    let __VLS_36;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
        // @ts-ignore
        required: true, invalid: (errors.value.email !== ''),
    }));
    const __VLS_38 = __VLS_37({
        required: true,
        invalid: (errors.value.email !== ''),
    }, ...__VLS_functionalComponentArgsRest(__VLS_37));
    var __VLS_39;
    const { default: __VLS_41 } = __VLS_nonNull(__VLS_39.slots);
    let __VLS_42;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
    // @ts-ignore
    }));
    const __VLS_44 = __VLS_43({}, ...__VLS_functionalComponentArgsRest(__VLS_43));
    var __VLS_45;
    const { default: __VLS_47 } = __VLS_nonNull(__VLS_45.slots);
    // @ts-ignore
    [errors,];
    let __VLS_48;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_49 = __VLS_asFunctionalComponent1(__VLS_48, new __VLS_48({
    // @ts-ignore
    }));
    const __VLS_50 = __VLS_49({}, ...__VLS_functionalComponentArgsRest(__VLS_49));
    var __VLS_51;
    const { default: __VLS_53 } = __VLS_nonNull(__VLS_51.slots);
    // @ts-ignore
    [];
    let __VLS_54;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_55 = __VLS_asFunctionalComponent1(__VLS_54, new __VLS_54({
    // @ts-ignore
    }));
    const __VLS_56 = __VLS_55({}, ...__VLS_functionalComponentArgsRest(__VLS_55));
    var __VLS_57;
    {
        const { default: __VLS_59 } = __VLS_nonNull(__VLS_57.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_59));
        let __VLS_60;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_61 = __VLS_asFunctionalComponent1(__VLS_60, new __VLS_60({
            // @ts-ignore
            ...(field), modelValue: (__VLS_unwrap(email, {})), type: "email", name: "email", autocomplete: "email", block: true,
        }));
        const __VLS_62 = __VLS_61({
            ...(field),
            modelValue: (__VLS_unwrap(email, {})),
            type: "email",
            name: "email",
            autocomplete: "email",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_61));
        // @ts-ignore
        [email,];
    }
    if (errors.value.email) {
        let __VLS_65;
        /** @ts-ignore @type { | typeof GhostFieldError | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_66 = __VLS_asFunctionalComponent1(__VLS_65, new __VLS_65({
        // @ts-ignore
        }));
        const __VLS_67 = __VLS_66({}, ...__VLS_functionalComponentArgsRest(__VLS_66));
        var __VLS_68;
        const { default: __VLS_70 } = __VLS_nonNull(__VLS_68.slots);
        (errors.value.email);
        // @ts-ignore
        [errors, errors,];
    }
    // @ts-ignore
    [];
    {
        const { footer: __VLS_71 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "contact-form__actions" },
        });
        /** @type {__VLS_StyleScopedClasses['contact-form__actions']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "contact-form__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['contact-form__status']} */ ;
        (__VLS_unwrap(sent, {}));
        let __VLS_72;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_73 = __VLS_asFunctionalComponent1(__VLS_72, new __VLS_72({
            // @ts-ignore
            type: "submit", ...{ class: "contact-form__action" },
        }));
        const __VLS_74 = __VLS_73({
            type: "submit",
            ...{ class: "contact-form__action" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_73));
        /** @type {__VLS_StyleScopedClasses['contact-form__action']} */ ;
        var __VLS_75;
        const { default: __VLS_77 } = __VLS_nonNull(__VLS_75.slots);
        // @ts-ignore
        [sent,];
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
