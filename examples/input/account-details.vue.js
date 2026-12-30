import { computed, ref } from 'vue';
import { GhostButton, GhostCard, GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldError, GhostFieldLabel, GhostInput, } from '@ghostvue/themes';
/*
 * Deterministic seed data. The work email starts without a top-level domain
 * so the invalid state is visible on first render; fixing it clears the
 * error without a submit.
 */
const firstName = ref('Ada');
const lastName = ref('Lovelace');
const email = ref('ada@analytical-engines');
const workspaceUrl = 'https://app.example.com/workspaces/analytical-engines-research-and-development';
const billingContact = 'finance@analytical-engines.example';
const saved = ref(false);
// A deliberately small check: the browser still runs native email validation.
const emailInvalid = computed(() => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value));
const nameInvalid = computed(() => firstName.value.trim() === '');
function save(event) {
    saved.value = !emailInvalid.value && !nameInvalid.value;
    if (saved.value)
        return;
    // Move focus to the first field that needs attention.
    const form = event.currentTarget;
    if (!(form instanceof HTMLFormElement))
        return;
    form.querySelector('[aria-invalid="true"]')?.focus();
}
function resetSaved() {
    saved.value = false;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(nameInvalid, {});
    __VLS_withDotValue(emailInvalid, {});
    __VLS_withDotValue(saved, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['account']} */ ;
    /** @type {__VLS_StyleScopedClasses['account']} */ ;
    /** @type {__VLS_StyleScopedClasses['account']} */ ;
    /** @type {__VLS_StyleScopedClasses['account__status']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (save) },
        ...{ onInput: (resetSaved) },
        ...{ class: "account" },
        novalidate: true,
    });
    /** @type {__VLS_StyleScopedClasses['account']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        as: "section", 'aria-labelledby': "account-title",
    }));
    const __VLS_2 = __VLS_1({
        as: "section",
        'aria-labelledby': "account-title",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "account__header" },
        });
        /** @type {__VLS_StyleScopedClasses['account__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "account-title",
            ...{ class: "account__title" },
        });
        /** @type {__VLS_StyleScopedClasses['account__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "account__lead" },
        });
        /** @type {__VLS_StyleScopedClasses['account__lead']} */ ;
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "account__fields" },
    });
    /** @type {__VLS_StyleScopedClasses['account__fields']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "account__row" },
    });
    /** @type {__VLS_StyleScopedClasses['account__row']} */ ;
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        required: true, invalid: (nameInvalid.value),
    }));
    const __VLS_9 = __VLS_8({
        required: true,
        invalid: (nameInvalid.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    var __VLS_10;
    const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        required: true,
    }));
    const __VLS_15 = __VLS_14({
        required: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_14));
    var __VLS_16;
    const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
    // @ts-ignore
    [nameInvalid,];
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
            ...(field), modelValue: (__VLS_unwrap(firstName, {})), name: "given-name", autocomplete: "given-name", block: true,
        }));
        const __VLS_27 = __VLS_26({
            ...(field),
            modelValue: (__VLS_unwrap(firstName, {})),
            name: "given-name",
            autocomplete: "given-name",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_26));
        // @ts-ignore
        [firstName,];
    }
    if (nameInvalid.value) {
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
        // @ts-ignore
        [nameInvalid,];
    }
    // @ts-ignore
    [];
    let __VLS_36;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
    // @ts-ignore
    }));
    const __VLS_38 = __VLS_37({}, ...__VLS_functionalComponentArgsRest(__VLS_37));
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
    [];
    let __VLS_48;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_49 = __VLS_asFunctionalComponent1(__VLS_48, new __VLS_48({
    // @ts-ignore
    }));
    const __VLS_50 = __VLS_49({}, ...__VLS_functionalComponentArgsRest(__VLS_49));
    var __VLS_51;
    {
        const { default: __VLS_53 } = __VLS_nonNull(__VLS_51.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_53));
        let __VLS_54;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_55 = __VLS_asFunctionalComponent1(__VLS_54, new __VLS_54({
            // @ts-ignore
            ...(field), modelValue: (__VLS_unwrap(lastName, {})), name: "family-name", autocomplete: "family-name", block: true,
        }));
        const __VLS_56 = __VLS_55({
            ...(field),
            modelValue: (__VLS_unwrap(lastName, {})),
            name: "family-name",
            autocomplete: "family-name",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_55));
        // @ts-ignore
        [lastName,];
    }
    // @ts-ignore
    [];
    let __VLS_59;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_60 = __VLS_asFunctionalComponent1(__VLS_59, new __VLS_59({
        // @ts-ignore
        required: true, invalid: (emailInvalid.value),
    }));
    const __VLS_61 = __VLS_60({
        required: true,
        invalid: (emailInvalid.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_60));
    var __VLS_62;
    const { default: __VLS_64 } = __VLS_nonNull(__VLS_62.slots);
    let __VLS_65;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_66 = __VLS_asFunctionalComponent1(__VLS_65, new __VLS_65({
        // @ts-ignore
        required: true,
    }));
    const __VLS_67 = __VLS_66({
        required: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_66));
    var __VLS_68;
    const { default: __VLS_70 } = __VLS_nonNull(__VLS_68.slots);
    // @ts-ignore
    [emailInvalid,];
    let __VLS_71;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_72 = __VLS_asFunctionalComponent1(__VLS_71, new __VLS_71({
    // @ts-ignore
    }));
    const __VLS_73 = __VLS_72({}, ...__VLS_functionalComponentArgsRest(__VLS_72));
    var __VLS_74;
    const { default: __VLS_76 } = __VLS_nonNull(__VLS_74.slots);
    // @ts-ignore
    [];
    let __VLS_77;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_78 = __VLS_asFunctionalComponent1(__VLS_77, new __VLS_77({
    // @ts-ignore
    }));
    const __VLS_79 = __VLS_78({}, ...__VLS_functionalComponentArgsRest(__VLS_78));
    var __VLS_80;
    {
        const { default: __VLS_82 } = __VLS_nonNull(__VLS_80.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_82));
        let __VLS_83;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_84 = __VLS_asFunctionalComponent1(__VLS_83, new __VLS_83({
            // @ts-ignore
            ...(field), modelValue: (__VLS_unwrap(email, {})), type: "email", name: "email", autocomplete: "email", block: true,
        }));
        const __VLS_85 = __VLS_84({
            ...(field),
            modelValue: (__VLS_unwrap(email, {})),
            type: "email",
            name: "email",
            autocomplete: "email",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_84));
        // @ts-ignore
        [email,];
    }
    if (emailInvalid.value) {
        let __VLS_88;
        /** @ts-ignore @type { | typeof GhostFieldError | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_89 = __VLS_asFunctionalComponent1(__VLS_88, new __VLS_88({
        // @ts-ignore
        }));
        const __VLS_90 = __VLS_89({}, ...__VLS_functionalComponentArgsRest(__VLS_89));
        var __VLS_91;
        const { default: __VLS_93 } = __VLS_nonNull(__VLS_91.slots);
        // @ts-ignore
        [emailInvalid,];
    }
    // @ts-ignore
    [];
    let __VLS_94;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_95 = __VLS_asFunctionalComponent1(__VLS_94, new __VLS_94({
    // @ts-ignore
    }));
    const __VLS_96 = __VLS_95({}, ...__VLS_functionalComponentArgsRest(__VLS_95));
    var __VLS_97;
    const { default: __VLS_99 } = __VLS_nonNull(__VLS_97.slots);
    let __VLS_100;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_101 = __VLS_asFunctionalComponent1(__VLS_100, new __VLS_100({
    // @ts-ignore
    }));
    const __VLS_102 = __VLS_101({}, ...__VLS_functionalComponentArgsRest(__VLS_101));
    var __VLS_103;
    const { default: __VLS_105 } = __VLS_nonNull(__VLS_103.slots);
    // @ts-ignore
    [];
    let __VLS_106;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_107 = __VLS_asFunctionalComponent1(__VLS_106, new __VLS_106({
    // @ts-ignore
    }));
    const __VLS_108 = __VLS_107({}, ...__VLS_functionalComponentArgsRest(__VLS_107));
    var __VLS_109;
    const { default: __VLS_111 } = __VLS_nonNull(__VLS_109.slots);
    // @ts-ignore
    [];
    let __VLS_112;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_113 = __VLS_asFunctionalComponent1(__VLS_112, new __VLS_112({
    // @ts-ignore
    }));
    const __VLS_114 = __VLS_113({}, ...__VLS_functionalComponentArgsRest(__VLS_113));
    var __VLS_115;
    {
        const { default: __VLS_117 } = __VLS_nonNull(__VLS_115.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_117));
        let __VLS_118;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_119 = __VLS_asFunctionalComponent1(__VLS_118, new __VLS_118({
            // @ts-ignore
            ...(field), modelValue: (__VLS_unwrap(workspaceUrl, {})), type: "url", name: "workspace-url", readonly: true, block: true, ...{ class: "account__long-value" },
        }));
        const __VLS_120 = __VLS_119({
            ...(field),
            modelValue: (__VLS_unwrap(workspaceUrl, {})),
            type: "url",
            name: "workspace-url",
            readonly: true,
            block: true,
            ...{ class: "account__long-value" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_119));
        /** @type {__VLS_StyleScopedClasses['account__long-value']} */ ;
        // @ts-ignore
        [workspaceUrl,];
    }
    // @ts-ignore
    [];
    let __VLS_123;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_124 = __VLS_asFunctionalComponent1(__VLS_123, new __VLS_123({
        // @ts-ignore
        disabled: true,
    }));
    const __VLS_125 = __VLS_124({
        disabled: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_124));
    var __VLS_126;
    const { default: __VLS_128 } = __VLS_nonNull(__VLS_126.slots);
    let __VLS_129;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_130 = __VLS_asFunctionalComponent1(__VLS_129, new __VLS_129({
    // @ts-ignore
    }));
    const __VLS_131 = __VLS_130({}, ...__VLS_functionalComponentArgsRest(__VLS_130));
    var __VLS_132;
    const { default: __VLS_134 } = __VLS_nonNull(__VLS_132.slots);
    // @ts-ignore
    [];
    let __VLS_135;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_136 = __VLS_asFunctionalComponent1(__VLS_135, new __VLS_135({
    // @ts-ignore
    }));
    const __VLS_137 = __VLS_136({}, ...__VLS_functionalComponentArgsRest(__VLS_136));
    var __VLS_138;
    const { default: __VLS_140 } = __VLS_nonNull(__VLS_138.slots);
    // @ts-ignore
    [];
    let __VLS_141;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_142 = __VLS_asFunctionalComponent1(__VLS_141, new __VLS_141({
    // @ts-ignore
    }));
    const __VLS_143 = __VLS_142({}, ...__VLS_functionalComponentArgsRest(__VLS_142));
    var __VLS_144;
    {
        const { default: __VLS_146 } = __VLS_nonNull(__VLS_144.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_146));
        let __VLS_147;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_148 = __VLS_asFunctionalComponent1(__VLS_147, new __VLS_147({
            // @ts-ignore
            ...(field), modelValue: (__VLS_unwrap(billingContact, {})), type: "email", name: "billing-contact", block: true, ...{ class: "account__long-value" },
        }));
        const __VLS_149 = __VLS_148({
            ...(field),
            modelValue: (__VLS_unwrap(billingContact, {})),
            type: "email",
            name: "billing-contact",
            block: true,
            ...{ class: "account__long-value" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_148));
        /** @type {__VLS_StyleScopedClasses['account__long-value']} */ ;
        // @ts-ignore
        [billingContact,];
    }
    // @ts-ignore
    [];
    {
        const { footer: __VLS_152 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "account__actions" },
        });
        /** @type {__VLS_StyleScopedClasses['account__actions']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "account__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['account__status']} */ ;
        (saved.value ? 'Changes saved.' : '');
        let __VLS_153;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_154 = __VLS_asFunctionalComponent1(__VLS_153, new __VLS_153({
            // @ts-ignore
            type: "submit",
        }));
        const __VLS_155 = __VLS_154({
            type: "submit",
        }, ...__VLS_functionalComponentArgsRest(__VLS_154));
        var __VLS_156;
        const { default: __VLS_158 } = __VLS_nonNull(__VLS_156.slots);
        // @ts-ignore
        [saved,];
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
