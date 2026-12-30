import { ref } from 'vue';
import { GhostSelect, GhostSelectContent, GhostSelectOption, GhostSelectTrigger, GhostSelectValue, } from '@ghostvue/themes';
const pageSize = ref('25');
const sort = ref('updated');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "toolbar" },
    });
    /** @type {__VLS_StyleScopedClasses['toolbar']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "toolbar__control" },
    });
    /** @type {__VLS_StyleScopedClasses['toolbar__control']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: "toolbar-sort-label",
        ...{ class: "toolbar__label" },
    });
    /** @type {__VLS_StyleScopedClasses['toolbar__label']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
    GhostSelect;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(sort, {})), placeholder: "Sort by",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(sort, {})),
        placeholder: "Sort by",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
    GhostSelectTrigger;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        'aria-labelledby': "toolbar-sort-label",
    }));
    const __VLS_8 = __VLS_7({
        'aria-labelledby': "toolbar-sort-label",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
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
    [sort,];
    let __VLS_17;
    /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
    GhostSelectContent;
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
    /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
    GhostSelectOption;
    // @ts-ignore
    const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
        // @ts-ignore
        value: "updated",
    }));
    const __VLS_25 = __VLS_24({
        value: "updated",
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
        value: "name",
    }));
    const __VLS_31 = __VLS_30({
        value: "name",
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
        value: "owner",
    }));
    const __VLS_37 = __VLS_36({
        value: "owner",
    }, ...__VLS_functionalComponentArgsRest(__VLS_36));
    var __VLS_38;
    const { default: __VLS_40 } = __VLS_nonNull(__VLS_38.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "toolbar__control toolbar__control--narrow" },
    });
    /** @type {__VLS_StyleScopedClasses['toolbar__control']} */ ;
    /** @type {__VLS_StyleScopedClasses['toolbar__control--narrow']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: "toolbar-rows-label",
        ...{ class: "toolbar__label" },
    });
    /** @type {__VLS_StyleScopedClasses['toolbar__label']} */ ;
    let __VLS_41;
    /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
    GhostSelect;
    // @ts-ignore
    const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
        // @ts-ignore
        modelValue: (__VLS_unwrap(pageSize, {})), placeholder: "Rows per page",
    }));
    const __VLS_43 = __VLS_42({
        modelValue: (__VLS_unwrap(pageSize, {})),
        placeholder: "Rows per page",
    }, ...__VLS_functionalComponentArgsRest(__VLS_42));
    var __VLS_44;
    const { default: __VLS_46 } = __VLS_nonNull(__VLS_44.slots);
    let __VLS_47;
    /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
    GhostSelectTrigger;
    // @ts-ignore
    const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
        // @ts-ignore
        'aria-labelledby': "toolbar-rows-label",
    }));
    const __VLS_49 = __VLS_48({
        'aria-labelledby': "toolbar-rows-label",
    }, ...__VLS_functionalComponentArgsRest(__VLS_48));
    var __VLS_50;
    const { default: __VLS_52 } = __VLS_nonNull(__VLS_50.slots);
    let __VLS_53;
    /** @ts-ignore @type { | typeof GhostSelectValue} */
    GhostSelectValue;
    // @ts-ignore
    const __VLS_54 = __VLS_asFunctionalComponent1(__VLS_53, new __VLS_53({
    // @ts-ignore
    }));
    const __VLS_55 = __VLS_54({}, ...__VLS_functionalComponentArgsRest(__VLS_54));
    // @ts-ignore
    [pageSize,];
    let __VLS_58;
    /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
    GhostSelectContent;
    // @ts-ignore
    const __VLS_59 = __VLS_asFunctionalComponent1(__VLS_58, new __VLS_58({
        // @ts-ignore
        offset: (6),
    }));
    const __VLS_60 = __VLS_59({
        offset: (6),
    }, ...__VLS_functionalComponentArgsRest(__VLS_59));
    var __VLS_61;
    const { default: __VLS_63 } = __VLS_nonNull(__VLS_61.slots);
    let __VLS_64;
    /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
    GhostSelectOption;
    // @ts-ignore
    const __VLS_65 = __VLS_asFunctionalComponent1(__VLS_64, new __VLS_64({
        // @ts-ignore
        value: "10",
    }));
    const __VLS_66 = __VLS_65({
        value: "10",
    }, ...__VLS_functionalComponentArgsRest(__VLS_65));
    var __VLS_67;
    const { default: __VLS_69 } = __VLS_nonNull(__VLS_67.slots);
    // @ts-ignore
    [];
    let __VLS_70;
    /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
    GhostSelectOption;
    // @ts-ignore
    const __VLS_71 = __VLS_asFunctionalComponent1(__VLS_70, new __VLS_70({
        // @ts-ignore
        value: "25",
    }));
    const __VLS_72 = __VLS_71({
        value: "25",
    }, ...__VLS_functionalComponentArgsRest(__VLS_71));
    var __VLS_73;
    const { default: __VLS_75 } = __VLS_nonNull(__VLS_73.slots);
    // @ts-ignore
    [];
    let __VLS_76;
    /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
    GhostSelectOption;
    // @ts-ignore
    const __VLS_77 = __VLS_asFunctionalComponent1(__VLS_76, new __VLS_76({
        // @ts-ignore
        value: "50",
    }));
    const __VLS_78 = __VLS_77({
        value: "50",
    }, ...__VLS_functionalComponentArgsRest(__VLS_77));
    var __VLS_79;
    const { default: __VLS_81 } = __VLS_nonNull(__VLS_79.slots);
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
