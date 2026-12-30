import { ref } from 'vue';
import { GhostCombobox, GhostComboboxContent, GhostComboboxInput, GhostComboboxOption, GhostComboboxTrigger, } from '@ghostvue/themes';
const pageSize = ref('25');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCombobox | typeof GhostCombobox} */
    GhostCombobox;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(pageSize, {})),
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(pageSize, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "field" },
    });
    /** @type {__VLS_StyleScopedClasses['field']} */ ;
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostComboboxInput} */
    GhostComboboxInput;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        'aria-label': "Rows per page", placeholder: "Rows per page",
    }));
    const __VLS_8 = __VLS_7({
        'aria-label': "Rows per page",
        placeholder: "Rows per page",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    let __VLS_11;
    /** @ts-ignore @type { | typeof GhostComboboxTrigger | typeof GhostComboboxTrigger} */
    GhostComboboxTrigger;
    // @ts-ignore
    const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
        // @ts-ignore
        'aria-label': "Show row counts",
    }));
    const __VLS_13 = __VLS_12({
        'aria-label': "Show row counts",
    }, ...__VLS_functionalComponentArgsRest(__VLS_12));
    var __VLS_14;
    const { default: __VLS_16 } = __VLS_nonNull(__VLS_14.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
        ...{ class: "field__icon" },
        viewBox: "0 0 16 16",
        'aria-hidden': "true",
    });
    /** @type {__VLS_StyleScopedClasses['field__icon']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
        d: "m4 6 4 4 4-4",
    });
    // @ts-ignore
    [pageSize,];
    let __VLS_17;
    /** @ts-ignore @type { | typeof GhostComboboxContent | typeof GhostComboboxContent} */
    GhostComboboxContent;
    // @ts-ignore
    const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
        // @ts-ignore
        offset: (6),
    }));
    const __VLS_19 = __VLS_18({
        offset: (6),
    }, ...__VLS_functionalComponentArgsRest(__VLS_18));
    var __VLS_20;
    const { default: __VLS_22 } = __VLS_nonNull(__VLS_20.slots);
    let __VLS_23;
    /** @ts-ignore @type { | typeof GhostComboboxOption | typeof GhostComboboxOption} */
    GhostComboboxOption;
    // @ts-ignore
    const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
        // @ts-ignore
        value: "10", textValue: "10 rows",
    }));
    const __VLS_25 = __VLS_24({
        value: "10",
        textValue: "10 rows",
    }, ...__VLS_functionalComponentArgsRest(__VLS_24));
    var __VLS_26;
    const { default: __VLS_28 } = __VLS_nonNull(__VLS_26.slots);
    // @ts-ignore
    [];
    let __VLS_29;
    /** @ts-ignore @type { | typeof GhostComboboxOption | typeof GhostComboboxOption} */
    GhostComboboxOption;
    // @ts-ignore
    const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
        // @ts-ignore
        value: "25", textValue: "25 rows",
    }));
    const __VLS_31 = __VLS_30({
        value: "25",
        textValue: "25 rows",
    }, ...__VLS_functionalComponentArgsRest(__VLS_30));
    var __VLS_32;
    const { default: __VLS_34 } = __VLS_nonNull(__VLS_32.slots);
    // @ts-ignore
    [];
    let __VLS_35;
    /** @ts-ignore @type { | typeof GhostComboboxOption | typeof GhostComboboxOption} */
    GhostComboboxOption;
    // @ts-ignore
    const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
        // @ts-ignore
        value: "50", textValue: "50 rows",
    }));
    const __VLS_37 = __VLS_36({
        value: "50",
        textValue: "50 rows",
    }, ...__VLS_functionalComponentArgsRest(__VLS_36));
    var __VLS_38;
    const { default: __VLS_40 } = __VLS_nonNull(__VLS_38.slots);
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
