import { computed, ref } from 'vue';
import { GhostButton, GhostCard, GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldError, GhostFieldLabel, GhostInput, GhostTextarea, } from '@ghostvue/themes';
/*
 * Deterministic seed data. Support email starts without a domain suffix so the
 * invalid state and aria-describedby error link are visible on first render.
 */
const displayName = ref('Ada Lovelace');
const supportEmail = ref('ada@analytical-engines');
const bio = ref('Maintains compiler notes and runtime benchmarks for the Analytical Engine.');
const billingId = 'org_01J9XK2M8P';
const saved = ref(false);
const nameInvalid = computed(() => displayName.value.trim() === '');
const emailInvalid = computed(() => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail.value.trim()));
function save(event) {
    saved.value = !nameInvalid.value && !emailInvalid.value;
    if (saved.value)
        return;
    const form = event.currentTarget;
    if (!(form instanceof HTMLFormElement))
        return;
    form.querySelector('[aria-invalid="true"]')?.focus();
}
function restore() {
    displayName.value = 'Ada Lovelace';
    supportEmail.value = 'ada@analytical-engines';
    bio.value =
        'Maintains compiler notes and runtime benchmarks for the Analytical Engine.';
    saved.value = false;
}
function clearStatus() {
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
    __VLS_withDotValue(bio, {});
    __VLS_withDotValue(saved, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['profile-form']} */ ;
    /** @type {__VLS_StyleScopedClasses['profile-form']} */ ;
    /** @type {__VLS_StyleScopedClasses['profile-form']} */ ;
    /** @type {__VLS_StyleScopedClasses['profile-form__actions']} */ ;
    /** @type {__VLS_StyleScopedClasses['profile-form__status']} */ ;
    /** @type {__VLS_StyleScopedClasses['profile-form']} */ ;
    /** @type {__VLS_StyleScopedClasses['profile-form__action']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (save) },
        ...{ onInput: (clearStatus) },
        ...{ class: "profile-form" },
        novalidate: true,
    });
    /** @type {__VLS_StyleScopedClasses['profile-form']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        as: "section", 'aria-labelledby': "field-profile-title",
    }));
    const __VLS_2 = __VLS_1({
        as: "section",
        'aria-labelledby': "field-profile-title",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "profile-form__header" },
        });
        /** @type {__VLS_StyleScopedClasses['profile-form__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "field-profile-title",
            ...{ class: "profile-form__title" },
        });
        /** @type {__VLS_StyleScopedClasses['profile-form__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "profile-form__lead" },
        });
        /** @type {__VLS_StyleScopedClasses['profile-form__lead']} */ ;
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "profile-form__fields" },
    });
    /** @type {__VLS_StyleScopedClasses['profile-form__fields']} */ ;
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
    }));
    const __VLS_15 = __VLS_14({}, ...__VLS_functionalComponentArgsRest(__VLS_14));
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
            ...(field), modelValue: (__VLS_unwrap(displayName, {})), name: "display-name", autocomplete: "name", block: true,
        }));
        const __VLS_27 = __VLS_26({
            ...(field),
            modelValue: (__VLS_unwrap(displayName, {})),
            name: "display-name",
            autocomplete: "name",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_26));
        // @ts-ignore
        [displayName,];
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
        required: true, invalid: (emailInvalid.value),
    }));
    const __VLS_38 = __VLS_37({
        required: true,
        invalid: (emailInvalid.value),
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
    [emailInvalid,];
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
            ...(field), modelValue: (__VLS_unwrap(supportEmail, {})), type: "email", name: "support-email", autocomplete: "email", block: true,
        }));
        const __VLS_62 = __VLS_61({
            ...(field),
            modelValue: (__VLS_unwrap(supportEmail, {})),
            type: "email",
            name: "support-email",
            autocomplete: "email",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_61));
        // @ts-ignore
        [supportEmail,];
    }
    if (emailInvalid.value) {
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
        // @ts-ignore
        [emailInvalid,];
    }
    // @ts-ignore
    [];
    let __VLS_71;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_72 = __VLS_asFunctionalComponent1(__VLS_71, new __VLS_71({
    // @ts-ignore
    }));
    const __VLS_73 = __VLS_72({}, ...__VLS_functionalComponentArgsRest(__VLS_72));
    var __VLS_74;
    const { default: __VLS_76 } = __VLS_nonNull(__VLS_74.slots);
    let __VLS_77;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_78 = __VLS_asFunctionalComponent1(__VLS_77, new __VLS_77({
    // @ts-ignore
    }));
    const __VLS_79 = __VLS_78({}, ...__VLS_functionalComponentArgsRest(__VLS_78));
    var __VLS_80;
    const { default: __VLS_82 } = __VLS_nonNull(__VLS_80.slots);
    // @ts-ignore
    [];
    let __VLS_83;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_84 = __VLS_asFunctionalComponent1(__VLS_83, new __VLS_83({
    // @ts-ignore
    }));
    const __VLS_85 = __VLS_84({}, ...__VLS_functionalComponentArgsRest(__VLS_84));
    var __VLS_86;
    const { default: __VLS_88 } = __VLS_nonNull(__VLS_86.slots);
    (bio.value.length);
    // @ts-ignore
    [bio,];
    let __VLS_89;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_90 = __VLS_asFunctionalComponent1(__VLS_89, new __VLS_89({
    // @ts-ignore
    }));
    const __VLS_91 = __VLS_90({}, ...__VLS_functionalComponentArgsRest(__VLS_90));
    var __VLS_92;
    {
        const { default: __VLS_94 } = __VLS_nonNull(__VLS_92.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_94));
        let __VLS_95;
        /** @ts-ignore @type { | typeof GhostTextarea} */
        GhostTextarea;
        // @ts-ignore
        const __VLS_96 = __VLS_asFunctionalComponent1(__VLS_95, new __VLS_95({
            // @ts-ignore
            ...(field), modelValue: (bio.value), rows: (3), maxlength: "200", name: "bio",
        }));
        const __VLS_97 = __VLS_96({
            ...(field),
            modelValue: (bio.value),
            rows: (3),
            maxlength: "200",
            name: "bio",
        }, ...__VLS_functionalComponentArgsRest(__VLS_96));
        // @ts-ignore
        [bio,];
    }
    // @ts-ignore
    [];
    let __VLS_100;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_101 = __VLS_asFunctionalComponent1(__VLS_100, new __VLS_100({
        // @ts-ignore
        disabled: true,
    }));
    const __VLS_102 = __VLS_101({
        disabled: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_101));
    var __VLS_103;
    const { default: __VLS_105 } = __VLS_nonNull(__VLS_103.slots);
    let __VLS_106;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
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
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_113 = __VLS_asFunctionalComponent1(__VLS_112, new __VLS_112({
    // @ts-ignore
    }));
    const __VLS_114 = __VLS_113({}, ...__VLS_functionalComponentArgsRest(__VLS_113));
    var __VLS_115;
    const { default: __VLS_117 } = __VLS_nonNull(__VLS_115.slots);
    // @ts-ignore
    [];
    let __VLS_118;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_119 = __VLS_asFunctionalComponent1(__VLS_118, new __VLS_118({
    // @ts-ignore
    }));
    const __VLS_120 = __VLS_119({}, ...__VLS_functionalComponentArgsRest(__VLS_119));
    var __VLS_121;
    {
        const { default: __VLS_123 } = __VLS_nonNull(__VLS_121.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_123));
        let __VLS_124;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_125 = __VLS_asFunctionalComponent1(__VLS_124, new __VLS_124({
            // @ts-ignore
            ...(field), modelValue: (__VLS_unwrap(billingId, {})), name: "org-id", block: true,
        }));
        const __VLS_126 = __VLS_125({
            ...(field),
            modelValue: (__VLS_unwrap(billingId, {})),
            name: "org-id",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_125));
        // @ts-ignore
        [billingId,];
    }
    // @ts-ignore
    [];
    {
        const { footer: __VLS_129 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "profile-form__actions" },
        });
        /** @type {__VLS_StyleScopedClasses['profile-form__actions']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "profile-form__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['profile-form__status']} */ ;
        (saved.value ? 'Profile saved.' : '');
        let __VLS_130;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_131 = __VLS_asFunctionalComponent1(__VLS_130, new __VLS_130({
            // @ts-ignore
            ...{ 'onClick': {} }, type: "button", variant: "ghost", tone: "neutral", ...{ class: "profile-form__action" },
        }));
        const __VLS_132 = __VLS_131({
            ...{ 'onClick': {} },
            type: "button",
            variant: "ghost",
            tone: "neutral",
            ...{ class: "profile-form__action" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_131));
        let __VLS_135;
        const __VLS_136 = {
            /** @type {typeof __VLS_135.click} */
            onClick: (restore),
        };
        void __VLS_136;
        /** @type {__VLS_StyleScopedClasses['profile-form__action']} */ ;
        var __VLS_133;
        var __VLS_134;
        const { default: __VLS_137 } = __VLS_nonNull(__VLS_133.slots);
        // @ts-ignore
        [saved,];
        let __VLS_138;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_139 = __VLS_asFunctionalComponent1(__VLS_138, new __VLS_138({
            // @ts-ignore
            type: "submit", ...{ class: "profile-form__action" },
        }));
        const __VLS_140 = __VLS_139({
            type: "submit",
            ...{ class: "profile-form__action" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_139));
        /** @type {__VLS_StyleScopedClasses['profile-form__action']} */ ;
        var __VLS_141;
        const { default: __VLS_143 } = __VLS_nonNull(__VLS_141.slots);
        // @ts-ignore
        [];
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
