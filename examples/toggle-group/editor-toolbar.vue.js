import { computed, ref } from 'vue';
import { GhostCard, GhostToggleGroup, GhostToggleGroupItem, } from '@ghostvue/themes';
const alignment = ref('left');
const formats = ref(['bold']);
const previewStyle = computed(() => ({
    textAlign: alignment.value,
    fontWeight: formats.value.includes('bold') ? '700' : '400',
    fontStyle: formats.value.includes('italic') ? 'italic' : 'normal',
    textDecoration: formats.value.includes('underline') ? 'underline' : 'none',
}));
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(formats, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ...{ class: "editor" },
        'aria-labelledby': "editor-title",
    });
    /** @type {__VLS_StyleScopedClasses['editor']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "editor__header" },
        });
        /** @type {__VLS_StyleScopedClasses['editor__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "editor-title",
            ...{ class: "editor__title" },
        });
        /** @type {__VLS_StyleScopedClasses['editor__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "editor__lead" },
        });
        /** @type {__VLS_StyleScopedClasses['editor__lead']} */ ;
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "editor__body" },
    });
    /** @type {__VLS_StyleScopedClasses['editor__body']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "editor__toolbar" },
        role: "toolbar",
        'aria-label': "Formatting",
    });
    /** @type {__VLS_StyleScopedClasses['editor__toolbar']} */ ;
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostToggleGroup | typeof GhostToggleGroup} */
    GhostToggleGroup;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        modelValue: (formats.value), type: "multiple", 'aria-label': "Text formatting",
    }));
    const __VLS_9 = __VLS_8({
        modelValue: (formats.value),
        type: "multiple",
        'aria-label': "Text formatting",
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    var __VLS_10;
    const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostToggleGroupItem | typeof GhostToggleGroupItem} */
    GhostToggleGroupItem;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        value: "bold", 'aria-label': "Bold",
    }));
    const __VLS_15 = __VLS_14({
        value: "bold",
        'aria-label': "Bold",
    }, ...__VLS_functionalComponentArgsRest(__VLS_14));
    var __VLS_16;
    const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
    // @ts-ignore
    [formats,];
    let __VLS_19;
    /** @ts-ignore @type { | typeof GhostToggleGroupItem | typeof GhostToggleGroupItem} */
    GhostToggleGroupItem;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
        // @ts-ignore
        value: "italic", 'aria-label': "Italic",
    }));
    const __VLS_21 = __VLS_20({
        value: "italic",
        'aria-label': "Italic",
    }, ...__VLS_functionalComponentArgsRest(__VLS_20));
    var __VLS_22;
    const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
    // @ts-ignore
    [];
    let __VLS_25;
    /** @ts-ignore @type { | typeof GhostToggleGroupItem | typeof GhostToggleGroupItem} */
    GhostToggleGroupItem;
    // @ts-ignore
    const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
        // @ts-ignore
        value: "underline", 'aria-label': "Underline",
    }));
    const __VLS_27 = __VLS_26({
        value: "underline",
        'aria-label': "Underline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_26));
    var __VLS_28;
    const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_31;
    /** @ts-ignore @type { | typeof GhostToggleGroup | typeof GhostToggleGroup} */
    GhostToggleGroup;
    // @ts-ignore
    const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
        // @ts-ignore
        modelValue: (__VLS_unwrap(alignment, {})), type: "single", 'aria-label': "Text alignment",
    }));
    const __VLS_33 = __VLS_32({
        modelValue: (__VLS_unwrap(alignment, {})),
        type: "single",
        'aria-label': "Text alignment",
    }, ...__VLS_functionalComponentArgsRest(__VLS_32));
    var __VLS_34;
    const { default: __VLS_36 } = __VLS_nonNull(__VLS_34.slots);
    let __VLS_37;
    /** @ts-ignore @type { | typeof GhostToggleGroupItem | typeof GhostToggleGroupItem} */
    GhostToggleGroupItem;
    // @ts-ignore
    const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
        // @ts-ignore
        value: "left",
    }));
    const __VLS_39 = __VLS_38({
        value: "left",
    }, ...__VLS_functionalComponentArgsRest(__VLS_38));
    var __VLS_40;
    const { default: __VLS_42 } = __VLS_nonNull(__VLS_40.slots);
    // @ts-ignore
    [alignment,];
    let __VLS_43;
    /** @ts-ignore @type { | typeof GhostToggleGroupItem | typeof GhostToggleGroupItem} */
    GhostToggleGroupItem;
    // @ts-ignore
    const __VLS_44 = __VLS_asFunctionalComponent1(__VLS_43, new __VLS_43({
        // @ts-ignore
        value: "center",
    }));
    const __VLS_45 = __VLS_44({
        value: "center",
    }, ...__VLS_functionalComponentArgsRest(__VLS_44));
    var __VLS_46;
    const { default: __VLS_48 } = __VLS_nonNull(__VLS_46.slots);
    // @ts-ignore
    [];
    let __VLS_49;
    /** @ts-ignore @type { | typeof GhostToggleGroupItem | typeof GhostToggleGroupItem} */
    GhostToggleGroupItem;
    // @ts-ignore
    const __VLS_50 = __VLS_asFunctionalComponent1(__VLS_49, new __VLS_49({
        // @ts-ignore
        value: "right",
    }));
    const __VLS_51 = __VLS_50({
        value: "right",
    }, ...__VLS_functionalComponentArgsRest(__VLS_50));
    var __VLS_52;
    const { default: __VLS_54 } = __VLS_nonNull(__VLS_52.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "editor__preview" },
        ...{ style: (__VLS_unwrap(previewStyle, {})) },
    });
    /** @type {__VLS_StyleScopedClasses['editor__preview']} */ ;
    {
        const { footer: __VLS_55 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "editor__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['editor__status']} */ ;
        (__VLS_unwrap(alignment, {}));
        (formats.value.length > 0 ? formats.value.join(', ') : 'none');
        // @ts-ignore
        [formats, formats, alignment, previewStyle,];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
