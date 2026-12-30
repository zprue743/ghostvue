import { ref } from 'vue';
import { GhostButton, GhostInput, GhostToggleGroup, GhostToggleGroupItem, } from '@ghostvue/themes';
const formats = ref(['bold']);
const reply = ref('');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "reply-bar" },
    });
    /** @type {__VLS_StyleScopedClasses['reply-bar']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostToggleGroup | typeof GhostToggleGroup} */
    GhostToggleGroup;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(formats, {})), type: "multiple", size: "sm", 'aria-label': "Reply formatting",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(formats, {})),
        type: "multiple",
        size: "sm",
        'aria-label': "Reply formatting",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostToggleGroupItem | typeof GhostToggleGroupItem} */
    GhostToggleGroupItem;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        value: "bold",
    }));
    const __VLS_8 = __VLS_7({
        value: "bold",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    // @ts-ignore
    [formats,];
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostToggleGroupItem | typeof GhostToggleGroupItem} */
    GhostToggleGroupItem;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
        // @ts-ignore
        value: "italic",
    }));
    const __VLS_14 = __VLS_13({
        value: "italic",
    }, ...__VLS_functionalComponentArgsRest(__VLS_13));
    var __VLS_15;
    const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
    // @ts-ignore
    [];
    let __VLS_18;
    /** @ts-ignore @type { | typeof GhostToggleGroupItem | typeof GhostToggleGroupItem} */
    GhostToggleGroupItem;
    // @ts-ignore
    const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
        // @ts-ignore
        value: "code",
    }));
    const __VLS_20 = __VLS_19({
        value: "code",
    }, ...__VLS_functionalComponentArgsRest(__VLS_19));
    var __VLS_21;
    const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_24;
    /** @ts-ignore @type { | typeof GhostInput} */
    GhostInput;
    // @ts-ignore
    const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
        // @ts-ignore
        modelValue: (__VLS_unwrap(reply, {})), size: "sm", 'aria-label': "Reply", placeholder: "Write a reply",
    }));
    const __VLS_26 = __VLS_25({
        modelValue: (__VLS_unwrap(reply, {})),
        size: "sm",
        'aria-label': "Reply",
        placeholder: "Write a reply",
    }, ...__VLS_functionalComponentArgsRest(__VLS_25));
    let __VLS_29;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
        // @ts-ignore
        size: "sm",
    }));
    const __VLS_31 = __VLS_30({
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_30));
    var __VLS_32;
    const { default: __VLS_34 } = __VLS_nonNull(__VLS_32.slots);
    // @ts-ignore
    [reply,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
