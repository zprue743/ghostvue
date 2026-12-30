import { useGhostProgress } from './use-ghost-progress';
const { defineProps, defineSlots, withDefaults, } = {};
const props = withDefaults(defineProps(), {
    value: undefined,
    max: 100,
    label: undefined,
    valueText: undefined,
});
const slots = defineSlots();
const { rootProps, indicatorProps, percent, value, max } = useGhostProgress({
    value: () => props.value,
    max: () => props.max,
    label: () => props.label,
    valueText: () => props.valueText,
});
const __VLS_defaults = {
    value: undefined,
    max: 100,
    label: undefined,
    valueText: undefined,
};
void __VLS_defaults;
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...(__VLS_unwrap(rootProps, {})),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
        ...(__VLS_unwrap(indicatorProps, {})),
    });
    if (slots.default) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            'data-part': "value",
            'aria-hidden': "true",
        });
        const __VLS_1 = __VLS_asFunctionalSlot(slots['default']);
        __VLS_1({
            percent: (__VLS_unwrap(percent, {})),
            value: (__VLS_unwrap(value, {})),
            max: (__VLS_unwrap(max, {})),
        });
    }
    // @ts-ignore
    [rootProps, indicatorProps, percent, value, max,];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
