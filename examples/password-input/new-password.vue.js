import { computed, ref } from 'vue';
import { GhostButton, GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldError, GhostFieldLabel, GhostPasswordInput, } from '@ghostvue/themes';
const password = ref('');
const repeated = ref('');
const attempted = ref(false);
const saved = ref(false);
const tooShort = computed(() => attempted.value && password.value.length < 12);
const different = computed(() => attempted.value && repeated.value !== password.value);
function save() {
    attempted.value = true;
    saved.value = !tooShort.value && !different.value;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(tooShort, {});
    __VLS_withDotValue(password, {});
    __VLS_withDotValue(different, {});
    __VLS_withDotValue(saved, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (save) },
        ...{ class: "new-password" },
        novalidate: true,
    });
    /** @type {__VLS_StyleScopedClasses['new-password']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        invalid: (tooShort.value), required: true,
    }));
    const __VLS_2 = __VLS_1({
        invalid: (tooShort.value),
        required: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
    // @ts-ignore
    }));
    const __VLS_8 = __VLS_7({}, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    // @ts-ignore
    [tooShort,];
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    // @ts-ignore
    }));
    const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
    var __VLS_15;
    const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
    // @ts-ignore
    [];
    let __VLS_18;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
    // @ts-ignore
    }));
    const __VLS_20 = __VLS_19({}, ...__VLS_functionalComponentArgsRest(__VLS_19));
    var __VLS_21;
    {
        const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_23));
        let __VLS_24;
        /** @ts-ignore @type { | typeof GhostPasswordInput} */
        GhostPasswordInput;
        // @ts-ignore
        const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
            // @ts-ignore
            ...(field), modelValue: (password.value), messages: ({ toggle: 'Show new password' }), name: "new-password", autocomplete: "new-password", block: true,
        }));
        const __VLS_26 = __VLS_25({
            ...(field),
            modelValue: (password.value),
            messages: ({ toggle: 'Show new password' }),
            name: "new-password",
            autocomplete: "new-password",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_25));
        // @ts-ignore
        [password,];
    }
    if (tooShort.value) {
        let __VLS_29;
        /** @ts-ignore @type { | typeof GhostFieldError | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
        // @ts-ignore
        }));
        const __VLS_31 = __VLS_30({}, ...__VLS_functionalComponentArgsRest(__VLS_30));
        var __VLS_32;
        const { default: __VLS_34 } = __VLS_nonNull(__VLS_32.slots);
        (password.value.length);
        (12 - password.value.length);
        // @ts-ignore
        [tooShort, password, password,];
    }
    // @ts-ignore
    [];
    let __VLS_35;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
        // @ts-ignore
        invalid: (different.value), required: true,
    }));
    const __VLS_37 = __VLS_36({
        invalid: (different.value),
        required: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_36));
    var __VLS_38;
    const { default: __VLS_40 } = __VLS_nonNull(__VLS_38.slots);
    let __VLS_41;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
    // @ts-ignore
    }));
    const __VLS_43 = __VLS_42({}, ...__VLS_functionalComponentArgsRest(__VLS_42));
    var __VLS_44;
    const { default: __VLS_46 } = __VLS_nonNull(__VLS_44.slots);
    // @ts-ignore
    [different,];
    let __VLS_47;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
    // @ts-ignore
    }));
    const __VLS_49 = __VLS_48({}, ...__VLS_functionalComponentArgsRest(__VLS_48));
    var __VLS_50;
    {
        const { default: __VLS_52 } = __VLS_nonNull(__VLS_50.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_52));
        let __VLS_53;
        /** @ts-ignore @type { | typeof GhostPasswordInput} */
        GhostPasswordInput;
        // @ts-ignore
        const __VLS_54 = __VLS_asFunctionalComponent1(__VLS_53, new __VLS_53({
            // @ts-ignore
            ...(field), modelValue: (__VLS_unwrap(repeated, {})), messages: ({ toggle: 'Show repeated password' }), name: "repeat-password", autocomplete: "new-password", block: true,
        }));
        const __VLS_55 = __VLS_54({
            ...(field),
            modelValue: (__VLS_unwrap(repeated, {})),
            messages: ({ toggle: 'Show repeated password' }),
            name: "repeat-password",
            autocomplete: "new-password",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_54));
        // @ts-ignore
        [repeated,];
    }
    if (different.value) {
        let __VLS_58;
        /** @ts-ignore @type { | typeof GhostFieldError | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_59 = __VLS_asFunctionalComponent1(__VLS_58, new __VLS_58({
        // @ts-ignore
        }));
        const __VLS_60 = __VLS_59({}, ...__VLS_functionalComponentArgsRest(__VLS_59));
        var __VLS_61;
        const { default: __VLS_63 } = __VLS_nonNull(__VLS_61.slots);
        // @ts-ignore
        [different,];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "new-password__actions" },
    });
    /** @type {__VLS_StyleScopedClasses['new-password__actions']} */ ;
    let __VLS_64;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_65 = __VLS_asFunctionalComponent1(__VLS_64, new __VLS_64({
        // @ts-ignore
        type: "submit",
    }));
    const __VLS_66 = __VLS_65({
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_65));
    var __VLS_67;
    const { default: __VLS_69 } = __VLS_nonNull(__VLS_67.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "new-password__message" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['new-password__message']} */ ;
    (saved.value ? 'Password changed.' : '');
    // @ts-ignore
    [saved,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
