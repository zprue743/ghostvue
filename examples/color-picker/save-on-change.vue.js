import { onBeforeUnmount, ref, watch } from 'vue';
import { GhostColorPicker, GhostColorPickerContent, GhostColorPickerPanel, GhostColorPickerTrigger, GhostColorSwatch, } from '@ghostvue/themes';
const label = ref('#be123c');
const status = ref('Saved');
const requests = ref(0);
let timer;
watch(label, () => {
    status.value = 'Saving';
    clearTimeout(timer);
    timer = setTimeout(() => {
        // Send the color to your server here.
        requests.value += 1;
        status.value = 'Saved';
    }, 600);
});
onBeforeUnmount(() => {
    clearTimeout(timer);
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(label, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['label']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "label" },
    });
    /** @type {__VLS_StyleScopedClasses['label']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostColorSwatch} */
    GhostColorSwatch;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        color: (label.value ?? 'transparent'), size: "lg",
    }));
    const __VLS_2 = __VLS_1({
        color: (label.value ?? 'transparent'),
        size: "lg",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    /** @ts-ignore @type { | typeof GhostColorPicker | typeof GhostColorPicker} */
    GhostColorPicker;
    // @ts-ignore
    const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new __VLS_5({
        // @ts-ignore
        modelValue: (label.value),
    }));
    const __VLS_7 = __VLS_6({
        modelValue: (label.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_6));
    var __VLS_8;
    const { default: __VLS_10 } = __VLS_nonNull(__VLS_8.slots);
    let __VLS_11;
    /** @ts-ignore @type { | typeof GhostColorPickerTrigger} */
    GhostColorPickerTrigger;
    // @ts-ignore
    const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
        // @ts-ignore
        'aria-label': "Color of the Urgent label",
    }));
    const __VLS_13 = __VLS_12({
        'aria-label': "Color of the Urgent label",
    }, ...__VLS_functionalComponentArgsRest(__VLS_12));
    let __VLS_16;
    /** @ts-ignore @type { | typeof GhostColorPickerContent | typeof GhostColorPickerContent} */
    GhostColorPickerContent;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
    // @ts-ignore
    }));
    const __VLS_18 = __VLS_17({}, ...__VLS_functionalComponentArgsRest(__VLS_17));
    var __VLS_19;
    const { default: __VLS_21 } = __VLS_nonNull(__VLS_19.slots);
    let __VLS_22;
    /** @ts-ignore @type { | typeof GhostColorPickerPanel} */
    GhostColorPickerPanel;
    // @ts-ignore
    const __VLS_23 = __VLS_asFunctionalComponent1(__VLS_22, new __VLS_22({
    // @ts-ignore
    }));
    const __VLS_24 = __VLS_23({}, ...__VLS_functionalComponentArgsRest(__VLS_23));
    // @ts-ignore
    [label, label,];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        role: "status",
    });
    (__VLS_unwrap(status, {}));
    (__VLS_unwrap(requests, {}));
    // @ts-ignore
    [status, requests,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
