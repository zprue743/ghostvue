import { GhostSegmentedControl, GhostSegmentedControlItem, } from '@ghostvue/themes';
import StudioSelect from './StudioSelect.vue';
const { defineProps, defineModel, } = {};
const __VLS_props = defineProps();
const value = defineModel({ required: true });
let __VLS_modelEmit;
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
    __VLS_withDotValue(value, {});
    if (__VLS_ctx.narrow) {
        const __VLS_0 = StudioSelect;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...(__VLS_ctx.field), modelValue: (value.value), 'aria-labelledby': (__VLS_ctx.labelId), options: (__VLS_ctx.options),
        }));
        const __VLS_2 = __VLS_1({
            ...(__VLS_ctx.field),
            modelValue: (value.value),
            'aria-labelledby': (__VLS_ctx.labelId),
            options: (__VLS_ctx.options),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    }
    else {
        let __VLS_5;
        /** @ts-ignore @type { | typeof GhostSegmentedControl | typeof GhostSegmentedControl} */
        GhostSegmentedControl;
        // @ts-ignore
        const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new __VLS_5({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, ...{ class: "theme-setting__choice" }, size: "sm", 'aria-labelledby': (__VLS_ctx.labelId), 'aria-describedby': (__VLS_ctx.field['aria-describedby']), modelValue: (value.value),
        }));
        const __VLS_7 = __VLS_6({
            ...{ 'onUpdate:modelValue': {} },
            ...{ class: "theme-setting__choice" },
            size: "sm",
            'aria-labelledby': (__VLS_ctx.labelId),
            'aria-describedby': (__VLS_ctx.field['aria-describedby']),
            modelValue: (value.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_6));
        let __VLS_10;
        const __VLS_11 = {
            /** @type {typeof __VLS_10.'update:modelValue'} */
            'onUpdate:modelValue': ((next) => (value.value = String(next))),
        };
        void __VLS_11;
        /** @type {__VLS_StyleScopedClasses['theme-setting__choice']} */ ;
        var __VLS_8;
        var __VLS_9;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_8.slots);
        const __VLS_13 = __VLS_tryAsConstant((__VLS_ctx.options));
        for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_13))) {
            let __VLS_14;
            /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
            GhostSegmentedControlItem;
            // @ts-ignore
            const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
                // @ts-ignore
                key: (option.value), value: (option.value),
            }));
            const __VLS_16 = __VLS_15({
                key: (option.value),
                value: (option.value),
            }, ...__VLS_functionalComponentArgsRest(__VLS_15));
            var __VLS_17;
            const { default: __VLS_19 } = __VLS_nonNull(__VLS_17.slots);
            (option.label);
            // @ts-ignore
            [narrow, field, field, value, value, value, labelId, labelId, options, options,];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
    }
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
