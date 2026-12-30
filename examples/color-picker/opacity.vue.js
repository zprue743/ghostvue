import { ref } from 'vue';
import { GhostColorPicker, GhostColorPickerContent, GhostColorPickerPanel, GhostColorPickerTrigger, } from '@ghostvue/themes';
const shade = ref('#0f172a99');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(shade, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "cover" },
    });
    /** @type {__VLS_StyleScopedClasses['cover']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "photo" },
        role: "img",
        'aria-label': "Striped photo with the shade over it",
        ...{ style: ({ '--shade': shade.value ?? 'transparent' }) },
    });
    /** @type {__VLS_StyleScopedClasses['photo']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: "shade-label",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostColorPicker | typeof GhostColorPicker} */
    GhostColorPicker;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (shade.value), alpha: true,
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (shade.value),
        alpha: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostColorPickerTrigger} */
    GhostColorPickerTrigger;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        'aria-labelledby': "shade-label",
    }));
    const __VLS_8 = __VLS_7({
        'aria-labelledby': "shade-label",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    let __VLS_11;
    /** @ts-ignore @type { | typeof GhostColorPickerContent | typeof GhostColorPickerContent} */
    GhostColorPickerContent;
    // @ts-ignore
    const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
    // @ts-ignore
    }));
    const __VLS_13 = __VLS_12({}, ...__VLS_functionalComponentArgsRest(__VLS_12));
    var __VLS_14;
    const { default: __VLS_16 } = __VLS_nonNull(__VLS_14.slots);
    let __VLS_17;
    /** @ts-ignore @type { | typeof GhostColorPickerPanel} */
    GhostColorPickerPanel;
    // @ts-ignore
    const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
    // @ts-ignore
    }));
    const __VLS_19 = __VLS_18({}, ...__VLS_functionalComponentArgsRest(__VLS_18));
    // @ts-ignore
    [shade, shade,];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
