import { nextTick, ref, useTemplateRef } from 'vue';
import { GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldError, GhostFieldLabel, GhostPinInput, } from '@ghostvue/themes';
const code = ref('');
const status = ref('idle');
const pin = useTemplateRef('pin');
/** Stands in for the request to your server. */
async function isRightCode(value) {
    await new Promise((resolve) => setTimeout(resolve, 600));
    return value === '123456';
}
async function check(value) {
    status.value = 'checking';
    if (await isRightCode(value)) {
        status.value = 'done';
        return;
    }
    status.value = 'wrong';
    await nextTick();
    pin.value?.clear();
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(status, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "wrong-code" },
    });
    /** @type {__VLS_StyleScopedClasses['wrong-code']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        invalid: (status.value === 'wrong'),
    }));
    const __VLS_2 = __VLS_1({
        invalid: (status.value === 'wrong'),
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
    [status,];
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
        /** @ts-ignore @type { | typeof GhostPinInput} */
        GhostPinInput;
        // @ts-ignore
        const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
            // @ts-ignore
            ...{ 'onComplete': {} }, ...(field), ref: "pin", modelValue: (__VLS_unwrap(code, {})), readonly: (status.value === 'checking' || status.value === 'done'),
        }));
        const __VLS_20 = __VLS_19({
            ...{ 'onComplete': {} },
            ...(field),
            ref: "pin",
            modelValue: (__VLS_unwrap(code, {})),
            readonly: (status.value === 'checking' || status.value === 'done'),
        }, ...__VLS_functionalComponentArgsRest(__VLS_19));
        let __VLS_23;
        const __VLS_24 = {
            /** @type {typeof __VLS_23.complete} */
            onComplete: (check),
        };
        void __VLS_24;
        var __VLS_21;
        var __VLS_22;
        // @ts-ignore
        [status, status, code,];
    }
    let __VLS_25;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
    // @ts-ignore
    }));
    const __VLS_27 = __VLS_26({}, ...__VLS_functionalComponentArgsRest(__VLS_26));
    var __VLS_28;
    const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
    // @ts-ignore
    [];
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
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "wrong-code__message" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['wrong-code__message']} */ ;
    if (status.value === 'checking') {
    }
    else if (status.value === 'done') {
    }
    // @ts-ignore
    [status, status,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
