import { computed } from 'vue';
import { isColorPair } from '../controls';
import ColorField from './ColorField.vue';
const { defineProps, defineEmits, } = {};
const props = defineProps();
const emit = defineEmits();
const modes = [
    { id: 'light', label: 'Light' },
    { id: 'dark', label: 'Dark' },
];
/** The exact colors, or those that the theme has made. */
const pair = computed(() => isColorPair(props.value) ? props.value : props.colors[props.control.token]);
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
    __VLS_withDotValue(pair, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "theme-setting__pair" },
    });
    /** @type {__VLS_StyleScopedClasses['theme-setting__pair']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(modes, {})));
    for (const [{ id, label }] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            key: (id),
            'data-mode': (id),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            id: (`${__VLS_ctx.labelId}-${id}`),
            ...{ class: "theme-setting__mode" },
        });
        /** @type {__VLS_StyleScopedClasses['theme-setting__mode']} */ ;
        (label);
        const __VLS_1 = ColorField;
        // @ts-ignore
        const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
            // @ts-ignore
            ...{ 'onChange': {} }, 'aria-labelledby': (`${__VLS_ctx.labelId} ${__VLS_ctx.labelId}-${id}`), 'aria-describedby': (__VLS_ctx.field['aria-describedby']), 'aria-invalid': (__VLS_ctx.field['aria-invalid']), alpha: (__VLS_ctx.control.alpha), color: (pair.value?.[id]),
        }));
        const __VLS_3 = __VLS_2({
            ...{ 'onChange': {} },
            'aria-labelledby': (`${__VLS_ctx.labelId} ${__VLS_ctx.labelId}-${id}`),
            'aria-describedby': (__VLS_ctx.field['aria-describedby']),
            'aria-invalid': (__VLS_ctx.field['aria-invalid']),
            alpha: (__VLS_ctx.control.alpha),
            color: (pair.value?.[id]),
        }, ...__VLS_functionalComponentArgsRest(__VLS_2));
        let __VLS_6;
        const __VLS_7 = {
            /** @type {typeof __VLS_6.change} */
            onChange: ((color) => __VLS_unwrap(emit, {})('change', id, color)),
        };
        void __VLS_7;
        var __VLS_4;
        var __VLS_5;
        // @ts-ignore
        [modes, labelId, labelId, labelId, field, field, control, pair, emit,];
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
