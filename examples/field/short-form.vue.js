import { computed, ref } from 'vue';
import { GhostField, GhostInput, GhostRadioGroup, GhostRadioGroupItem, } from '@ghostvue/themes';
const email = ref('ada@analytical-engines');
const channel = ref('email');
const emailError = computed(() => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)
    ? undefined
    : 'Enter an address like team@company.com.');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "alerts" },
    });
    /** @type {__VLS_StyleScopedClasses['alerts']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        label: "Alert email", description: "We write only when a deploy fails.", error: (__VLS_unwrap(emailError, {})), required: true,
    }));
    const __VLS_2 = __VLS_1({
        label: "Alert email",
        description: "We write only when a deploy fails.",
        error: (__VLS_unwrap(emailError, {})),
        required: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    {
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        const [{ control }] = __VLS_vSlot(__VLS_nonNull(__VLS_5));
        let __VLS_6;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
            // @ts-ignore
            ...(control), modelValue: (__VLS_unwrap(email, {})), type: "email", name: "email",
        }));
        const __VLS_8 = __VLS_7({
            ...(control),
            modelValue: (__VLS_unwrap(email, {})),
            type: "email",
            name: "email",
        }, ...__VLS_functionalComponentArgsRest(__VLS_7));
        // @ts-ignore
        [emailError, email,];
    }
    let __VLS_11;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
        // @ts-ignore
        label: "Send alerts by",
    }));
    const __VLS_13 = __VLS_12({
        label: "Send alerts by",
    }, ...__VLS_functionalComponentArgsRest(__VLS_12));
    var __VLS_14;
    {
        const { default: __VLS_16 } = __VLS_nonNull(__VLS_14.slots);
        const [{ control, labelId }] = __VLS_vSlot(__VLS_nonNull(__VLS_16));
        let __VLS_17;
        /** @ts-ignore @type { | typeof GhostRadioGroup | typeof GhostRadioGroup} */
        GhostRadioGroup;
        // @ts-ignore
        const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
            // @ts-ignore
            ...(control), modelValue: (__VLS_unwrap(channel, {})), 'aria-labelledby': (labelId), name: "channel",
        }));
        const __VLS_19 = __VLS_18({
            ...(control),
            modelValue: (__VLS_unwrap(channel, {})),
            'aria-labelledby': (labelId),
            name: "channel",
        }, ...__VLS_functionalComponentArgsRest(__VLS_18));
        var __VLS_20;
        const { default: __VLS_22 } = __VLS_nonNull(__VLS_20.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            ...{ class: "alerts__option" },
        });
        /** @type {__VLS_StyleScopedClasses['alerts__option']} */ ;
        let __VLS_23;
        /** @ts-ignore @type { | typeof GhostRadioGroupItem} */
        GhostRadioGroupItem;
        // @ts-ignore
        const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
            // @ts-ignore
            value: "email",
        }));
        const __VLS_25 = __VLS_24({
            value: "email",
        }, ...__VLS_functionalComponentArgsRest(__VLS_24));
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            ...{ class: "alerts__option" },
        });
        /** @type {__VLS_StyleScopedClasses['alerts__option']} */ ;
        let __VLS_28;
        /** @ts-ignore @type { | typeof GhostRadioGroupItem} */
        GhostRadioGroupItem;
        // @ts-ignore
        const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new __VLS_28({
            // @ts-ignore
            value: "sms",
        }));
        const __VLS_30 = __VLS_29({
            value: "sms",
        }, ...__VLS_functionalComponentArgsRest(__VLS_29));
        // @ts-ignore
        [channel,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
