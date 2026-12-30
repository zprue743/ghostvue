import { ref } from 'vue';
import { GhostSelect, GhostSelectContent, GhostSelectOption, GhostSelectTrigger, GhostSelectValue, } from '@ghostvue/vue';
const fruit = ref('banana');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['fruit-select__trigger']} */ ;
    /** @type {__VLS_StyleScopedClasses['fruit-select__trigger']} */ ;
    /** @type {__VLS_StyleScopedClasses['fruit-select__trigger']} */ ;
    /** @type {__VLS_StyleScopedClasses['fruit-select__list']} */ ;
    /** @type {__VLS_StyleScopedClasses['fruit-select__list']} */ ;
    /** @type {__VLS_StyleScopedClasses['fruit-select__list']} */ ;
    /** @type {__VLS_StyleScopedClasses['fruit-select__list']} */ ;
    /** @type {__VLS_StyleScopedClasses['fruit-select__list']} */ ;
    /** @type {__VLS_StyleScopedClasses['fruit-select__list']} */ ;
    /** @type {__VLS_StyleScopedClasses['fruit-select__list']} */ ;
    /** @type {__VLS_StyleScopedClasses['fruit-select__list']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
    GhostSelect;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(fruit, {})), placeholder: "Pick a fruit",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(fruit, {})),
        placeholder: "Pick a fruit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
    GhostSelectTrigger;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        ...{ class: "fruit-select__trigger" }, dataTestid: "select-basic-trigger", 'aria-label': "Pick a fruit",
    }));
    const __VLS_8 = __VLS_7({
        ...{ class: "fruit-select__trigger" },
        dataTestid: "select-basic-trigger",
        'aria-label': "Pick a fruit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    /** @type {__VLS_StyleScopedClasses['fruit-select__trigger']} */ ;
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostSelectValue} */
    GhostSelectValue;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    // @ts-ignore
    }));
    const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
    // @ts-ignore
    [fruit,];
    let __VLS_17;
    /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
    GhostSelectContent;
    // @ts-ignore
    const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
        // @ts-ignore
        ...{ class: "fruit-select__list" }, placement: "bottom-start", offset: (6), dataTestid: "select-basic-content",
    }));
    const __VLS_19 = __VLS_18({
        ...{ class: "fruit-select__list" },
        placement: "bottom-start",
        offset: (6),
        dataTestid: "select-basic-content",
    }, ...__VLS_functionalComponentArgsRest(__VLS_18));
    /** @type {__VLS_StyleScopedClasses['fruit-select__list']} */ ;
    var __VLS_20;
    const { default: __VLS_22 } = __VLS_nonNull(__VLS_20.slots);
    let __VLS_23;
    /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
    GhostSelectOption;
    // @ts-ignore
    const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
        // @ts-ignore
        value: "apple",
    }));
    const __VLS_25 = __VLS_24({
        value: "apple",
    }, ...__VLS_functionalComponentArgsRest(__VLS_24));
    var __VLS_26;
    const { default: __VLS_28 } = __VLS_nonNull(__VLS_26.slots);
    // @ts-ignore
    [];
    let __VLS_29;
    /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
    GhostSelectOption;
    // @ts-ignore
    const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
        // @ts-ignore
        value: "banana",
    }));
    const __VLS_31 = __VLS_30({
        value: "banana",
    }, ...__VLS_functionalComponentArgsRest(__VLS_30));
    var __VLS_32;
    const { default: __VLS_34 } = __VLS_nonNull(__VLS_32.slots);
    // @ts-ignore
    [];
    let __VLS_35;
    /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
    GhostSelectOption;
    // @ts-ignore
    const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
        // @ts-ignore
        value: "cherry", disabled: true,
    }));
    const __VLS_37 = __VLS_36({
        value: "cherry",
        disabled: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_36));
    var __VLS_38;
    const { default: __VLS_40 } = __VLS_nonNull(__VLS_38.slots);
    // @ts-ignore
    [];
    let __VLS_41;
    /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
    GhostSelectOption;
    // @ts-ignore
    const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
        // @ts-ignore
        value: "orange",
    }));
    const __VLS_43 = __VLS_42({
        value: "orange",
    }, ...__VLS_functionalComponentArgsRest(__VLS_42));
    var __VLS_44;
    const { default: __VLS_46 } = __VLS_nonNull(__VLS_44.slots);
    // @ts-ignore
    [];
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
