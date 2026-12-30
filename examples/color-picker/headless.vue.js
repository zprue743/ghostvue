import { ref } from 'vue';
import { GhostColorPicker, GhostColorPickerContent, GhostColorPickerPanel, GhostColorPickerTrigger, } from '@ghostvue/vue';
const paint = ref('#0f766e');
const paints = [
    { value: '#0f766e', label: 'Lagoon' },
    { value: '#b45309', label: 'Amber' },
    { value: '#6d28d9', label: 'Iris' },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['field']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-color-swatch']} */ ;
    /** @type {__VLS_StyleScopedClasses['panel']} */ ;
    /** @type {__VLS_StyleScopedClasses['panel']} */ ;
    /** @type {__VLS_StyleScopedClasses['panel']} */ ;
    /** @type {__VLS_StyleScopedClasses['panel']} */ ;
    /** @type {__VLS_StyleScopedClasses['panel']} */ ;
    /** @type {__VLS_StyleScopedClasses['panel']} */ ;
    /** @type {__VLS_StyleScopedClasses['panel']} */ ;
    /** @type {__VLS_StyleScopedClasses['panel']} */ ;
    /** @type {__VLS_StyleScopedClasses['panel']} */ ;
    /** @type {__VLS_StyleScopedClasses['panel']} */ ;
    /** @type {__VLS_StyleScopedClasses['panel']} */ ;
    /** @type {__VLS_StyleScopedClasses['panel']} */ ;
    /** @type {__VLS_StyleScopedClasses['panel']} */ ;
    /** @type {__VLS_StyleScopedClasses['panel']} */ ;
    /** @type {__VLS_StyleScopedClasses['panel']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostColorPicker | typeof GhostColorPicker} */
    GhostColorPicker;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(paint, {})), swatches: (__VLS_unwrap(paints, {})), alpha: true,
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(paint, {})),
        swatches: (__VLS_unwrap(paints, {})),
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
        'aria-label': "Paint", ...{ class: "field" },
    }));
    const __VLS_8 = __VLS_7({
        'aria-label': "Paint",
        ...{ class: "field" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    /** @type {__VLS_StyleScopedClasses['field']} */ ;
    let __VLS_11;
    /** @ts-ignore @type { | typeof GhostColorPickerContent | typeof GhostColorPickerContent} */
    GhostColorPickerContent;
    // @ts-ignore
    const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
        // @ts-ignore
        ...{ class: "popup" },
    }));
    const __VLS_13 = __VLS_12({
        ...{ class: "popup" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_12));
    /** @type {__VLS_StyleScopedClasses['popup']} */ ;
    var __VLS_14;
    const { default: __VLS_16 } = __VLS_nonNull(__VLS_14.slots);
    let __VLS_17;
    /** @ts-ignore @type { | typeof GhostColorPickerPanel} */
    GhostColorPickerPanel;
    // @ts-ignore
    const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
        // @ts-ignore
        ...{ class: "panel" },
    }));
    const __VLS_19 = __VLS_18({
        ...{ class: "panel" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_18));
    /** @type {__VLS_StyleScopedClasses['panel']} */ ;
    // @ts-ignore
    [paint, paints,];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
