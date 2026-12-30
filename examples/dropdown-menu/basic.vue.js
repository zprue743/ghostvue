import { ref } from 'vue';
import { GhostDropdownMenu, GhostDropdownMenuCheckboxItem, GhostDropdownMenuContent, GhostDropdownMenuItem, GhostDropdownMenuLabel, GhostDropdownMenuRadioGroup, GhostDropdownMenuRadioItem, GhostDropdownMenuSeparator, GhostDropdownMenuTrigger, } from '@ghostvue/vue';
const showHidden = ref(false);
const sort = ref('name');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['file-actions-trigger']} */ ;
    /** @type {__VLS_StyleScopedClasses['file-actions-menu']} */ ;
    /** @type {__VLS_StyleScopedClasses['file-actions-menu']} */ ;
    /** @type {__VLS_StyleScopedClasses['file-actions-menu']} */ ;
    /** @type {__VLS_StyleScopedClasses['file-actions-menu']} */ ;
    /** @type {__VLS_StyleScopedClasses['file-actions-menu']} */ ;
    /** @type {__VLS_StyleScopedClasses['file-actions-menu']} */ ;
    /** @type {__VLS_StyleScopedClasses['file-actions-menu']} */ ;
    /** @type {__VLS_StyleScopedClasses['file-actions-menu']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDropdownMenu | typeof GhostDropdownMenu} */
    GhostDropdownMenu;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostDropdownMenuTrigger | typeof GhostDropdownMenuTrigger} */
    GhostDropdownMenuTrigger;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        ...{ class: "file-actions-trigger" },
    }));
    const __VLS_8 = __VLS_7({
        ...{ class: "file-actions-trigger" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    /** @type {__VLS_StyleScopedClasses['file-actions-trigger']} */ ;
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostDropdownMenuContent | typeof GhostDropdownMenuContent} */
    GhostDropdownMenuContent;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
        // @ts-ignore
        ...{ class: "file-actions-menu" }, offset: (8), placement: "bottom-start",
    }));
    const __VLS_14 = __VLS_13({
        ...{ class: "file-actions-menu" },
        offset: (8),
        placement: "bottom-start",
    }, ...__VLS_functionalComponentArgsRest(__VLS_13));
    /** @type {__VLS_StyleScopedClasses['file-actions-menu']} */ ;
    var __VLS_15;
    const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
    let __VLS_18;
    /** @ts-ignore @type { | typeof GhostDropdownMenuLabel | typeof GhostDropdownMenuLabel} */
    GhostDropdownMenuLabel;
    // @ts-ignore
    const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
    // @ts-ignore
    }));
    const __VLS_20 = __VLS_19({}, ...__VLS_functionalComponentArgsRest(__VLS_19));
    var __VLS_21;
    const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
    let __VLS_24;
    /** @ts-ignore @type { | typeof GhostDropdownMenuSeparator} */
    GhostDropdownMenuSeparator;
    // @ts-ignore
    const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
        // @ts-ignore
        decorative: true,
    }));
    const __VLS_26 = __VLS_25({
        decorative: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_25));
    let __VLS_29;
    /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
    GhostDropdownMenuItem;
    // @ts-ignore
    const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
    // @ts-ignore
    }));
    const __VLS_31 = __VLS_30({}, ...__VLS_functionalComponentArgsRest(__VLS_30));
    var __VLS_32;
    const { default: __VLS_34 } = __VLS_nonNull(__VLS_32.slots);
    let __VLS_35;
    /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
    GhostDropdownMenuItem;
    // @ts-ignore
    const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
        // @ts-ignore
        disabled: true,
    }));
    const __VLS_37 = __VLS_36({
        disabled: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_36));
    var __VLS_38;
    const { default: __VLS_40 } = __VLS_nonNull(__VLS_38.slots);
    let __VLS_41;
    /** @ts-ignore @type { | typeof GhostDropdownMenuSeparator} */
    GhostDropdownMenuSeparator;
    // @ts-ignore
    const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
        // @ts-ignore
        decorative: true,
    }));
    const __VLS_43 = __VLS_42({
        decorative: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_42));
    let __VLS_46;
    /** @ts-ignore @type { | typeof GhostDropdownMenuCheckboxItem | typeof GhostDropdownMenuCheckboxItem} */
    GhostDropdownMenuCheckboxItem;
    // @ts-ignore
    const __VLS_47 = __VLS_asFunctionalComponent1(__VLS_46, new __VLS_46({
        // @ts-ignore
        checked: (__VLS_unwrap(showHidden, {})),
    }));
    const __VLS_48 = __VLS_47({
        checked: (__VLS_unwrap(showHidden, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_47));
    var __VLS_49;
    const { default: __VLS_51 } = __VLS_nonNull(__VLS_49.slots);
    // @ts-ignore
    [showHidden,];
    let __VLS_52;
    /** @ts-ignore @type { | typeof GhostDropdownMenuSeparator} */
    GhostDropdownMenuSeparator;
    // @ts-ignore
    const __VLS_53 = __VLS_asFunctionalComponent1(__VLS_52, new __VLS_52({
        // @ts-ignore
        decorative: true,
    }));
    const __VLS_54 = __VLS_53({
        decorative: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_53));
    let __VLS_57;
    /** @ts-ignore @type { | typeof GhostDropdownMenuRadioGroup | typeof GhostDropdownMenuRadioGroup} */
    GhostDropdownMenuRadioGroup;
    // @ts-ignore
    const __VLS_58 = __VLS_asFunctionalComponent1(__VLS_57, new __VLS_57({
        // @ts-ignore
        modelValue: (__VLS_unwrap(sort, {})),
    }));
    const __VLS_59 = __VLS_58({
        modelValue: (__VLS_unwrap(sort, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_58));
    var __VLS_60;
    const { default: __VLS_62 } = __VLS_nonNull(__VLS_60.slots);
    let __VLS_63;
    /** @ts-ignore @type { | typeof GhostDropdownMenuRadioItem | typeof GhostDropdownMenuRadioItem} */
    GhostDropdownMenuRadioItem;
    // @ts-ignore
    const __VLS_64 = __VLS_asFunctionalComponent1(__VLS_63, new __VLS_63({
        // @ts-ignore
        value: "name",
    }));
    const __VLS_65 = __VLS_64({
        value: "name",
    }, ...__VLS_functionalComponentArgsRest(__VLS_64));
    var __VLS_66;
    const { default: __VLS_68 } = __VLS_nonNull(__VLS_66.slots);
    // @ts-ignore
    [sort,];
    let __VLS_69;
    /** @ts-ignore @type { | typeof GhostDropdownMenuRadioItem | typeof GhostDropdownMenuRadioItem} */
    GhostDropdownMenuRadioItem;
    // @ts-ignore
    const __VLS_70 = __VLS_asFunctionalComponent1(__VLS_69, new __VLS_69({
        // @ts-ignore
        value: "date",
    }));
    const __VLS_71 = __VLS_70({
        value: "date",
    }, ...__VLS_functionalComponentArgsRest(__VLS_70));
    var __VLS_72;
    const { default: __VLS_74 } = __VLS_nonNull(__VLS_72.slots);
    // @ts-ignore
    [];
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
