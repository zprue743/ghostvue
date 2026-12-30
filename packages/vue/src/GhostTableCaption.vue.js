import { computed, inject, onUnmounted, useAttrs, useTemplateRef, watch, } from 'vue';
import { ghostTableContextKey, } from './ghost-table';
import { mergeGhostTablePartAttrs, useGhostTableCaption, } from './use-ghost-table';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineSlots, defineExpose, defineOptions, } = {};
const __VLS_props = defineProps();
defineOptions({
    inheritAttrs: false,
    // Lets GhostTable find this caption in its slot without importing it.
    ghostTableCaption: true,
});
const __VLS_slots = defineSlots();
void __VLS_slots;
const context = inject(ghostTableContextKey, null);
const attrs = useAttrs();
const element = useTemplateRef('element');
const generatedId = useGhostId('ghost-table-caption');
const { rootProps } = useGhostTableCaption();
// Inside a table, the table owns the default id so it can name its scroll
// region in server markup; `generatedId` still runs so useId stays stable.
const captionId = computed(() => {
    const custom = attrs['id'];
    if (typeof custom === 'string' && custom.length > 0)
        return custom;
    return context?.defaultCaptionId.value ?? generatedId.value;
});
watch(captionId, (id) => {
    context?.setCaptionId(id);
}, { immediate: true });
onUnmounted(() => {
    context?.setCaptionId(undefined);
});
const mergedAttrs = computed(() => mergeGhostTablePartAttrs({ ...attrs, id: captionId.value }, rootProps.value));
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.caption, __VLS_intrinsics.caption)({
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
