import { computed, useAttrs, useTemplateRef } from 'vue';
import { mergeGhostTablePartAttrs, useGhostTableHeaderCell, } from './use-ghost-table';
const { defineProps, defineSlots, defineExpose, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const props = defineProps();
const __VLS_slots = defineSlots();
void __VLS_slots;
const attrs = useAttrs();
const element = useTemplateRef('element');
const { rootProps } = useGhostTableHeaderCell({
    scope: () => props.scope,
});
const mergedAttrs = computed(() => mergeGhostTablePartAttrs(attrs, rootProps.value));
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value;
    },
});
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
        ref: "element",
        ...(__VLS_unwrap(mergedAttrs, {})),
    });
    const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_1({});
    // @ts-ignore
    [mergedAttrs,];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
});
const __VLS_export = {};
export default {};
