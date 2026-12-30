import { ref } from 'vue';
import { GhostColorPicker, GhostColorPickerPanel } from '@ghostvue/themes';
const series = ref('#0f766e');
const swatches = [
    { value: '#0f766e', label: 'Lagoon' },
    { value: '#1d4ed8', label: 'Cobalt' },
    { value: '#b45309', label: 'Amber' },
];
const bars = [40, 65, 52, 88, 71];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(series, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['chart']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "editor" },
    });
    /** @type {__VLS_StyleScopedClasses['editor']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostColorPicker | typeof GhostColorPicker} */
    GhostColorPicker;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (series.value), swatches: (__VLS_unwrap(swatches, {})),
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (series.value),
        swatches: (__VLS_unwrap(swatches, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostColorPickerPanel} */
    GhostColorPickerPanel;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        'aria-label': "Color of the revenue bars",
    }));
    const __VLS_8 = __VLS_7({
        'aria-label': "Color of the revenue bars",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    // @ts-ignore
    [series, swatches,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "chart" },
        role: "img",
        'aria-label': "Revenue rising over five months",
        ...{ style: ({ '--series': series.value ?? 'transparent' }) },
    });
    /** @type {__VLS_StyleScopedClasses['chart']} */ ;
    const __VLS_11 = __VLS_tryAsConstant((__VLS_unwrap(bars, {})));
    for (const [bar] of __VLS_vFor(__VLS_nonNull(__VLS_11))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            key: (bar),
            ...{ style: ({ blockSize: `${bar}%` }) },
        });
        // @ts-ignore
        [series, bars,];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
