import { GhostSelect, GhostSelectContent, GhostSelectOption, GhostSelectTrigger, GhostSelectValue, } from '@ghostvue/vue';
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        'data-testid': "select-form",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
    GhostSelect;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        name: "cadence", defaultValue: "weekly", placeholder: "How often",
    }));
    const __VLS_2 = __VLS_1({
        name: "cadence",
        defaultValue: "weekly",
        placeholder: "How often",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
    GhostSelectTrigger;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        ...{ class: "cadence-select__trigger" }, 'aria-label': "Email cadence",
    }));
    const __VLS_8 = __VLS_7({
        ...{ class: "cadence-select__trigger" },
        'aria-label': "Email cadence",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    /** @type {__VLS_StyleScopedClasses['cadence-select__trigger']} */ ;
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
    let __VLS_17;
    /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
    GhostSelectContent;
    // @ts-ignore
    const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
        // @ts-ignore
        ...{ class: "cadence-select__list" }, portal: (false), placement: "bottom-start", offset: (6),
    }));
    const __VLS_19 = __VLS_18({
        ...{ class: "cadence-select__list" },
        portal: (false),
        placement: "bottom-start",
        offset: (6),
    }, ...__VLS_functionalComponentArgsRest(__VLS_18));
    /** @type {__VLS_StyleScopedClasses['cadence-select__list']} */ ;
    var __VLS_20;
    const { default: __VLS_22 } = __VLS_nonNull(__VLS_20.slots);
    let __VLS_23;
    /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
    GhostSelectOption;
    // @ts-ignore
    const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
        // @ts-ignore
        value: "daily",
    }));
    const __VLS_25 = __VLS_24({
        value: "daily",
    }, ...__VLS_functionalComponentArgsRest(__VLS_24));
    var __VLS_26;
    const { default: __VLS_28 } = __VLS_nonNull(__VLS_26.slots);
    let __VLS_29;
    /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
    GhostSelectOption;
    // @ts-ignore
    const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
        // @ts-ignore
        value: "weekly",
    }));
    const __VLS_31 = __VLS_30({
        value: "weekly",
    }, ...__VLS_functionalComponentArgsRest(__VLS_30));
    var __VLS_32;
    const { default: __VLS_34 } = __VLS_nonNull(__VLS_32.slots);
    let __VLS_35;
    /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
    GhostSelectOption;
    // @ts-ignore
    const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
        // @ts-ignore
        value: "monthly",
    }));
    const __VLS_37 = __VLS_36({
        value: "monthly",
    }, ...__VLS_functionalComponentArgsRest(__VLS_36));
    var __VLS_38;
    const { default: __VLS_40 } = __VLS_nonNull(__VLS_38.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        type: "reset",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        type: "submit",
    });
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
