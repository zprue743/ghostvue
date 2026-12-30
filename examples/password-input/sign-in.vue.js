import { ref } from 'vue';
import { GhostButton, GhostField, GhostFieldControl, GhostFieldLabel, GhostInput, GhostPasswordInput, } from '@ghostvue/themes';
const email = ref('');
const password = ref('');
const message = ref('');
function signIn() {
    message.value = `Signing in as ${email.value}`;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (signIn) },
        ...{ class: "sign-in" },
    });
    /** @type {__VLS_StyleScopedClasses['sign-in']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        required: true,
    }));
    const __VLS_2 = __VLS_1({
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
            ...(field), modelValue: (__VLS_unwrap(email, {})), type: "email", name: "email", autocomplete: "username", block: true,
        }));
        const __VLS_20 = __VLS_19({
            ...(field),
            modelValue: (__VLS_unwrap(email, {})),
            type: "email",
            name: "email",
            autocomplete: "username",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_19));
        // @ts-ignore
        [email,];
    }
    // @ts-ignore
    [];
    let __VLS_23;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
        // @ts-ignore
        required: true,
    }));
    const __VLS_25 = __VLS_24({
        required: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_24));
    var __VLS_26;
    const { default: __VLS_28 } = __VLS_nonNull(__VLS_26.slots);
    let __VLS_29;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
    // @ts-ignore
    }));
    const __VLS_31 = __VLS_30({}, ...__VLS_functionalComponentArgsRest(__VLS_30));
    var __VLS_32;
    const { default: __VLS_34 } = __VLS_nonNull(__VLS_32.slots);
    // @ts-ignore
    [];
    let __VLS_35;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
    // @ts-ignore
    }));
    const __VLS_37 = __VLS_36({}, ...__VLS_functionalComponentArgsRest(__VLS_36));
    var __VLS_38;
    {
        const { default: __VLS_40 } = __VLS_nonNull(__VLS_38.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_40));
        let __VLS_41;
        /** @ts-ignore @type { | typeof GhostPasswordInput} */
        GhostPasswordInput;
        // @ts-ignore
        const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
            // @ts-ignore
            ...(field), modelValue: (__VLS_unwrap(password, {})), name: "password", autocomplete: "current-password", block: true,
        }));
        const __VLS_43 = __VLS_42({
            ...(field),
            modelValue: (__VLS_unwrap(password, {})),
            name: "password",
            autocomplete: "current-password",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_42));
        // @ts-ignore
        [password,];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "sign-in__actions" },
    });
    /** @type {__VLS_StyleScopedClasses['sign-in__actions']} */ ;
    let __VLS_46;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_47 = __VLS_asFunctionalComponent1(__VLS_46, new __VLS_46({
        // @ts-ignore
        type: "submit",
    }));
    const __VLS_48 = __VLS_47({
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_47));
    var __VLS_49;
    const { default: __VLS_51 } = __VLS_nonNull(__VLS_49.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "sign-in__message" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['sign-in__message']} */ ;
    (__VLS_unwrap(message, {}));
    // @ts-ignore
    [message,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
