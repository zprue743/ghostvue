import { ref } from 'vue';
import { GhostContextMenu, GhostContextMenuCheckboxItem, GhostContextMenuContent, GhostContextMenuItem, GhostContextMenuLabel, GhostContextMenuRadioGroup, GhostContextMenuRadioItem, GhostContextMenuSeparator, GhostContextMenuTrigger, } from '@ghostvue/vue';
const showHidden = ref(false);
const sort = ref('name');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostContextMenu | typeof GhostContextMenu} */
    GhostContextMenu;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostContextMenuTrigger | typeof GhostContextMenuTrigger} */
    GhostContextMenuTrigger;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        dataTestid: "context-basic-trigger", ...{ class: "context-menu-e2e-target" },
    }));
    const __VLS_8 = __VLS_7({
        dataTestid: "context-basic-trigger",
        ...{ class: "context-menu-e2e-target" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    /** @type {__VLS_StyleScopedClasses['context-menu-e2e-target']} */ ;
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostContextMenuContent | typeof GhostContextMenuContent} */
    GhostContextMenuContent;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
        // @ts-ignore
        ...{ class: "row-actions-menu" }, 'aria-label': "Row actions", dataTestid: "context-basic-content", offset: (4),
    }));
    const __VLS_14 = __VLS_13({
        ...{ class: "row-actions-menu" },
        'aria-label': "Row actions",
        dataTestid: "context-basic-content",
        offset: (4),
    }, ...__VLS_functionalComponentArgsRest(__VLS_13));
    /** @type {__VLS_StyleScopedClasses['row-actions-menu']} */ ;
    var __VLS_15;
    const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
    let __VLS_18;
    /** @ts-ignore @type { | typeof GhostContextMenuLabel | typeof GhostContextMenuLabel} */
    GhostContextMenuLabel;
    // @ts-ignore
    const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
    // @ts-ignore
    }));
    const __VLS_20 = __VLS_19({}, ...__VLS_functionalComponentArgsRest(__VLS_19));
    var __VLS_21;
    const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
    let __VLS_24;
    /** @ts-ignore @type { | typeof GhostContextMenuSeparator} */
    GhostContextMenuSeparator;
    // @ts-ignore
    const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
        // @ts-ignore
        decorative: true,
    }));
    const __VLS_26 = __VLS_25({
        decorative: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_25));
    let __VLS_29;
    /** @ts-ignore @type { | typeof GhostContextMenuItem | typeof GhostContextMenuItem} */
    GhostContextMenuItem;
    // @ts-ignore
    const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
        // @ts-ignore
        dataTestid: "context-basic-item-edit",
    }));
    const __VLS_31 = __VLS_30({
        dataTestid: "context-basic-item-edit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_30));
    var __VLS_32;
    const { default: __VLS_34 } = __VLS_nonNull(__VLS_32.slots);
    let __VLS_35;
    /** @ts-ignore @type { | typeof GhostContextMenuItem | typeof GhostContextMenuItem} */
    GhostContextMenuItem;
    // @ts-ignore
    const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
        // @ts-ignore
        disabled: true, dataTestid: "context-basic-item-disabled",
    }));
    const __VLS_37 = __VLS_36({
        disabled: true,
        dataTestid: "context-basic-item-disabled",
    }, ...__VLS_functionalComponentArgsRest(__VLS_36));
    var __VLS_38;
    const { default: __VLS_40 } = __VLS_nonNull(__VLS_38.slots);
    let __VLS_41;
    /** @ts-ignore @type { | typeof GhostContextMenuSeparator} */
    GhostContextMenuSeparator;
    // @ts-ignore
    const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
        // @ts-ignore
        decorative: true,
    }));
    const __VLS_43 = __VLS_42({
        decorative: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_42));
    let __VLS_46;
    /** @ts-ignore @type { | typeof GhostContextMenuCheckboxItem | typeof GhostContextMenuCheckboxItem} */
    GhostContextMenuCheckboxItem;
    // @ts-ignore
    const __VLS_47 = __VLS_asFunctionalComponent1(__VLS_46, new __VLS_46({
        // @ts-ignore
        checked: (__VLS_unwrap(showHidden, {})), dataTestid: "context-checkbox-item",
    }));
    const __VLS_48 = __VLS_47({
        checked: (__VLS_unwrap(showHidden, {})),
        dataTestid: "context-checkbox-item",
    }, ...__VLS_functionalComponentArgsRest(__VLS_47));
    var __VLS_49;
    const { default: __VLS_51 } = __VLS_nonNull(__VLS_49.slots);
    // @ts-ignore
    [showHidden,];
    let __VLS_52;
    /** @ts-ignore @type { | typeof GhostContextMenuSeparator} */
    GhostContextMenuSeparator;
    // @ts-ignore
    const __VLS_53 = __VLS_asFunctionalComponent1(__VLS_52, new __VLS_52({
        // @ts-ignore
        decorative: true,
    }));
    const __VLS_54 = __VLS_53({
        decorative: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_53));
    let __VLS_57;
    /** @ts-ignore @type { | typeof GhostContextMenuRadioGroup | typeof GhostContextMenuRadioGroup} */
    GhostContextMenuRadioGroup;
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
    /** @ts-ignore @type { | typeof GhostContextMenuRadioItem | typeof GhostContextMenuRadioItem} */
    GhostContextMenuRadioItem;
    // @ts-ignore
    const __VLS_64 = __VLS_asFunctionalComponent1(__VLS_63, new __VLS_63({
        // @ts-ignore
        value: "name", dataTestid: "context-radio-name",
    }));
    const __VLS_65 = __VLS_64({
        value: "name",
        dataTestid: "context-radio-name",
    }, ...__VLS_functionalComponentArgsRest(__VLS_64));
    var __VLS_66;
    const { default: __VLS_68 } = __VLS_nonNull(__VLS_66.slots);
    // @ts-ignore
    [sort,];
    let __VLS_69;
    /** @ts-ignore @type { | typeof GhostContextMenuRadioItem | typeof GhostContextMenuRadioItem} */
    GhostContextMenuRadioItem;
    // @ts-ignore
    const __VLS_70 = __VLS_asFunctionalComponent1(__VLS_69, new __VLS_69({
        // @ts-ignore
        value: "date", dataTestid: "context-radio-date",
    }));
    const __VLS_71 = __VLS_70({
        value: "date",
        dataTestid: "context-radio-date",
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
