import { computed, onMounted, useAttrs, useTemplateRef, watch } from 'vue';
import { logGhostCode } from './dev-codes';
import { useGhostMeter } from './use-ghost-meter';
const { defineProps, defineExpose, withDefaults, defineOptions, } = {};
// `role`, `data-*` and `aria-value*` belong to the meter, so they are bound
// after the consumer's attributes.
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), {
    min: 0,
    max: 100,
    low: undefined,
    high: undefined,
    optimum: undefined,
    valueText: undefined,
});
const attrs = useAttrs();
const element = useTemplateRef('element');
const { rootProps, indicatorProps, context } = useGhostMeter({
    value: () => props.value,
    min: () => props.min,
    max: () => props.max,
    low: () => props.low,
    high: () => props.high,
    optimum: () => props.optimum,
    valueText: computed(() => props.valueText),
});
if (process.env.NODE_ENV !== 'production') {
    onMounted(() => {
        // Without a measurement there is no role, so nothing needs a name yet.
        watch(() => context.value !== null, (measured) => {
            if (measured && !attrs['aria-label'] && !attrs['aria-labelledby']) {
                logGhostCode('GHOST210');
            }
        }, { immediate: true, flush: 'post' });
    });
}
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value;
    },
});
const __VLS_defaults = {
    min: 0,
    max: 100,
    low: undefined,
    high: undefined,
    optimum: undefined,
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
        ref: "element",
        ...({ ...__VLS_ctx.$attrs, ...__VLS_unwrap(rootProps, {}) }),
        ...{ class: (__VLS_ctx.$attrs.class) },
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
        ...(__VLS_unwrap(indicatorProps, {})),
    });
    // @ts-ignore
    [$attrs, $attrs, rootProps, indicatorProps,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
    props: {},
});
export default {};
