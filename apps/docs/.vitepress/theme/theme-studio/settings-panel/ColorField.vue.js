import { GhostColorPicker, GhostColorPickerContent, GhostColorPickerPanel, GhostColorPickerTrigger, } from '@ghostvue/themes';
const { defineProps, defineEmits, defineOptions, } = {};
/*
 * A color picker behind a small field. Attributes such as `id` and
 * `aria-labelledby` go to the field.
 */
defineOptions({ inheritAttrs: false });
const __VLS_props = defineProps();
const emit = defineEmits();
function onChange(color) {
    if (color !== null)
        emit('change', color);
}
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostColorPicker | typeof GhostColorPicker} */
    GhostColorPicker;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onUpdate:modelValue': {} }, modelValue: (__VLS_ctx.color ?? null), alpha: (__VLS_ctx.alpha),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onUpdate:modelValue': {} },
        modelValue: (__VLS_ctx.color ?? null),
        alpha: (__VLS_ctx.alpha),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.'update:modelValue'} */
        'onUpdate:modelValue': (onChange),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostColorPickerTrigger} */
    GhostColorPickerTrigger;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        size: "sm", block: true,
    }));
    const __VLS_10 = __VLS_9({
        size: "sm",
        block: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    (__VLS_ctx.$attrs);
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostColorPickerContent | typeof GhostColorPickerContent} */
    GhostColorPickerContent;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
    // @ts-ignore
    }));
    const __VLS_15 = __VLS_14({}, ...__VLS_functionalComponentArgsRest(__VLS_14));
    var __VLS_16;
    const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
    let __VLS_19;
    /** @ts-ignore @type { | typeof GhostColorPickerPanel} */
    GhostColorPickerPanel;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
    // @ts-ignore
    }));
    const __VLS_21 = __VLS_20({}, ...__VLS_functionalComponentArgsRest(__VLS_20));
    // @ts-ignore
    [color, alpha, $attrs,];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeEmits: {},
    __typeProps: {},
});
export default {};
