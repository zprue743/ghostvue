import { ref } from 'vue';
import { GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldError, GhostFieldLabel, GhostRadioGroup, GhostRadioGroupItem, } from '@ghostvue/vue';
const channel = ref('email');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        invalid: true, required: true,
    }));
    const __VLS_2 = __VLS_1({
        invalid: true,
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
        id: "alert-channel-label",
    }));
    const __VLS_8 = __VLS_7({
        id: "alert-channel-label",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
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
        /** @ts-ignore @type { | typeof GhostRadioGroup | typeof GhostRadioGroup} */
        GhostRadioGroup;
        // @ts-ignore
        const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
            // @ts-ignore
            ...(field), modelValue: (__VLS_unwrap(channel, {})), 'aria-labelledby': "alert-channel-label", name: "alert-channel",
        }));
        const __VLS_26 = __VLS_25({
            ...(field),
            modelValue: (__VLS_unwrap(channel, {})),
            'aria-labelledby': "alert-channel-label",
            name: "alert-channel",
        }, ...__VLS_functionalComponentArgsRest(__VLS_25));
        var __VLS_27;
        const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
        let __VLS_30;
        /** @ts-ignore @type { | typeof GhostRadioGroupItem} */
        GhostRadioGroupItem;
        // @ts-ignore
        const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
            // @ts-ignore
            value: "email",
        }));
        const __VLS_32 = __VLS_31({
            value: "email",
        }, ...__VLS_functionalComponentArgsRest(__VLS_31));
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
        let __VLS_35;
        /** @ts-ignore @type { | typeof GhostRadioGroupItem} */
        GhostRadioGroupItem;
        // @ts-ignore
        const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
            // @ts-ignore
            value: "sms",
        }));
        const __VLS_37 = __VLS_36({
            value: "sms",
        }, ...__VLS_functionalComponentArgsRest(__VLS_36));
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
        let __VLS_40;
        /** @ts-ignore @type { | typeof GhostRadioGroupItem} */
        GhostRadioGroupItem;
        // @ts-ignore
        const __VLS_41 = __VLS_asFunctionalComponent1(__VLS_40, new __VLS_40({
            // @ts-ignore
            value: "push",
        }));
        const __VLS_42 = __VLS_41({
            value: "push",
        }, ...__VLS_functionalComponentArgsRest(__VLS_41));
        // @ts-ignore
        [channel,];
        // @ts-ignore
        [];
    }
    let __VLS_45;
    /** @ts-ignore @type { | typeof GhostFieldError | typeof GhostFieldError} */
    GhostFieldError;
    // @ts-ignore
    const __VLS_46 = __VLS_asFunctionalComponent1(__VLS_45, new __VLS_45({
    // @ts-ignore
    }));
    const __VLS_47 = __VLS_46({}, ...__VLS_functionalComponentArgsRest(__VLS_46));
    var __VLS_48;
    const { default: __VLS_50 } = __VLS_nonNull(__VLS_48.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
