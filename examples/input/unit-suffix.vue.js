import { computed, ref, useId } from 'vue';
import { GhostButton, GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldError, GhostFieldLabel, GhostInput, } from '@ghostvue/themes';
const timeout = ref('30');
const submitted = ref('');
// One ID per instance, so sibling copies reference their own unit.
const unitId = `${useId()}-unit`;
const invalid = computed(() => {
    const seconds = Number(timeout.value);
    return !/^\d+$/.test(timeout.value) || seconds < 1 || seconds > 120;
});
/*
 * GhostFieldControl passes its own aria-describedby without merging caller
 * IDs, so join them here. The unit comes first so it qualifies the value
 * before the hint is read.
 */
function describedBy(fieldIds) {
    return [unitId, fieldIds].filter(Boolean).join(' ');
}
function save(event) {
    if (invalid.value || !(event.currentTarget instanceof HTMLFormElement))
        return;
    submitted.value = Array.from(new FormData(event.currentTarget), ([name, value]) => `${name}=${typeof value === 'string' ? value : value.name}`).join(', ');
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
        ...{ onSubmit: (save) },
        ...{ class: "webhook-timeout" },
        novalidate: true,
    });
    /** @type {__VLS_StyleScopedClasses['webhook-timeout']} */ ;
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
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "webhook-timeout__group" },
        });
        /** @type {__VLS_StyleScopedClasses['webhook-timeout__group']} */ ;
        let __VLS_24;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
            // @ts-ignore
            ...(field), modelValue: (__VLS_unwrap(timeout, {})), 'aria-describedby': (describedBy(field['aria-describedby'])), name: "timeoutSeconds", inputmode: "numeric", autocomplete: "off", block: true,
        }));
        const __VLS_26 = __VLS_25({
            ...(field),
            modelValue: (__VLS_unwrap(timeout, {})),
            'aria-describedby': (describedBy(field['aria-describedby'])),
            name: "timeoutSeconds",
            inputmode: "numeric",
            autocomplete: "off",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_25));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            id: (__VLS_unwrap(unitId, {})),
            ...{ class: "webhook-timeout__unit" },
        });
        /** @type {__VLS_StyleScopedClasses['webhook-timeout__unit']} */ ;
        // @ts-ignore
        [timeout, unitId,];
    }
    if (invalid.value) {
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
        // @ts-ignore
        [invalid,];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "webhook-timeout__actions" },
    });
    /** @type {__VLS_StyleScopedClasses['webhook-timeout__actions']} */ ;
    let __VLS_35;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
        // @ts-ignore
        type: "submit",
    }));
    const __VLS_37 = __VLS_36({
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_36));
    var __VLS_38;
    const { default: __VLS_40 } = __VLS_nonNull(__VLS_38.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.output, __VLS_intrinsics.output)({
        'aria-label': "Submitted entries",
        ...{ class: "webhook-timeout__result" },
    });
    /** @type {__VLS_StyleScopedClasses['webhook-timeout__result']} */ ;
    (__VLS_unwrap(submitted, {}));
    // @ts-ignore
    [submitted,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
