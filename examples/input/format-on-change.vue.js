import { computed, nextTick, ref } from 'vue';
import { GhostButton, GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldError, GhostFieldLabel, GhostInput, } from '@ghostvue/themes';
/** Twelve letters or digits in groups of four, or null for anything else. */
function formatSerial(text) {
    const plain = text.replace(/[\s-]/g, '').toUpperCase();
    if (!/^[A-Z0-9]{12}$/.test(plain))
        return null;
    return `${plain.slice(0, 4)}-${plain.slice(4, 8)}-${plain.slice(8)}`;
}
const serial = ref('');
const registered = ref('');
// Errors wait until the reader leaves the field, then follow the text.
const checked = ref(false);
const formatted = computed(() => formatSerial(serial.value));
const invalid = computed(() => checked.value && formatted.value === null);
// `change` fires on leaving the field and on Enter, never while typing.
function format() {
    checked.value = true;
    if (formatted.value !== null)
        serial.value = formatted.value;
}
async function register(event) {
    // Read the form now: `currentTarget` is cleared once the handler returns.
    const form = event.currentTarget;
    format();
    if (formatted.value === null) {
        registered.value = '';
        // `aria-invalid` lands on the next render, so wait before looking for it.
        await nextTick();
        if (form instanceof HTMLFormElement)
            form.querySelector('[aria-invalid="true"]')?.focus();
        return;
    }
    registered.value = `Registered ${formatted.value}.`;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(invalid, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (register) },
        ...{ class: "register-sensor" },
        novalidate: true,
    });
    /** @type {__VLS_StyleScopedClasses['register-sensor']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        invalid: invalid.value,
    }));
    const __VLS_2 = __VLS_1({
        invalid: invalid.value,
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
    [invalid,];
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
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
            // @ts-ignore
            ...{ 'onChange': {} }, ...(field), modelValue: (__VLS_unwrap(serial, {})), name: "serial", autocomplete: "off", autocapitalize: "characters", spellcheck: "false", block: true,
        }));
        const __VLS_26 = __VLS_25({
            ...{ 'onChange': {} },
            ...(field),
            modelValue: (__VLS_unwrap(serial, {})),
            name: "serial",
            autocomplete: "off",
            autocapitalize: "characters",
            spellcheck: "false",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_25));
        let __VLS_29;
        const __VLS_30 = {
            /** @type {typeof __VLS_29.change} */
            onChange: (format),
        };
        void __VLS_30;
        var __VLS_27;
        var __VLS_28;
        // @ts-ignore
        [serial,];
    }
    if (invalid.value) {
        let __VLS_31;
        /** @ts-ignore @type { | typeof GhostFieldError | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
        // @ts-ignore
        }));
        const __VLS_33 = __VLS_32({}, ...__VLS_functionalComponentArgsRest(__VLS_32));
        var __VLS_34;
        const { default: __VLS_36 } = __VLS_nonNull(__VLS_34.slots);
        // @ts-ignore
        [invalid,];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "register-sensor__actions" },
    });
    /** @type {__VLS_StyleScopedClasses['register-sensor__actions']} */ ;
    let __VLS_37;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
        // @ts-ignore
        type: "submit",
    }));
    const __VLS_39 = __VLS_38({
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_38));
    var __VLS_40;
    const { default: __VLS_42 } = __VLS_nonNull(__VLS_40.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "register-sensor__status" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['register-sensor__status']} */ ;
    (__VLS_unwrap(registered, {}));
    // @ts-ignore
    [registered,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
