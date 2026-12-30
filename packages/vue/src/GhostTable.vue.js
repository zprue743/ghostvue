import { Fragment, computed, provide, shallowRef, useAttrs, useSlots, useTemplateRef, } from 'vue';
import { ghostTableContextKey, } from './ghost-table';
import { mergeGhostTablePartAttrs, useGhostTable, } from './use-ghost-table';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const props = withDefaults(defineProps(), {
    containHorizontal: false,
});
const __VLS_slots = defineSlots();
void __VLS_slots;
const attrs = useAttrs();
const slots = useSlots();
const element = useTemplateRef('element');
const captionId = shallowRef();
const defaultCaptionId = useGhostId('ghost-table-caption');
provide(ghostTableContextKey, {
    defaultCaptionId,
    captionId,
    setCaptionId(id) {
        captionId.value = id;
    },
});
const { containHorizontal, tableProps, scrollContainerProps } = useGhostTable({
    containHorizontal: () => props.containHorizontal,
    scrollLabel: () => props.scrollLabel,
    captionId: () => captionId.value,
});
// GhostTableCaption marks its options instead of being imported here, so a
// table without a caption does not bundle the caption component.
function isGhostTableCaption(type) {
    return (typeof type === 'object' &&
        type !== null &&
        type.ghostTableCaption === true);
}
/** Id of a GhostTableCaption written directly in the default slot. */
function slotCaptionId(children) {
    for (const child of children) {
        if (Array.isArray(child)) {
            const found = slotCaptionId(child);
            if (found)
                return found;
            continue;
        }
        if (child == null || typeof child !== 'object')
            continue;
        if (child.type === Fragment && Array.isArray(child.children)) {
            const found = slotCaptionId(child.children);
            if (found)
                return found;
        }
        else if (isGhostTableCaption(child.type)) {
            const custom = child.props?.['id'];
            return typeof custom === 'string' && custom.length > 0
                ? custom
                : defaultCaptionId.value;
        }
    }
    return undefined;
}
// Called from the template, not a computed: the slot may only run during
// render. The caption registers its id from its own setup, which runs after
// this element's attributes are rendered, so server HTML and the first client
// render would have an unnamed region. Finding the caption in the slot names
// it there; the registered id still covers a caption inside another
// component once mounted.
function buildScrollContainerAttrs() {
    const bindings = scrollContainerProps.value;
    if (bindings['aria-label'] || bindings['aria-labelledby'])
        return bindings;
    const id = slotCaptionId(slots['default']?.() ?? []);
    return id ? { ...bindings, 'aria-labelledby': id } : bindings;
}
const mergedTableAttrs = computed(() => mergeGhostTablePartAttrs(attrs, tableProps.value));
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value;
    },
});
const __VLS_defaults = {
    containHorizontal: false,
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
    __VLS_withDotValue(containHorizontal, {});
    if (containHorizontal.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...(buildScrollContainerAttrs()),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.table, __VLS_intrinsics.table)({
            ref: "element",
            ...(__VLS_unwrap(mergedTableAttrs, {})),
        });
        const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_1({});
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.table, __VLS_intrinsics.table)({
            ref: "element",
            ...(__VLS_unwrap(mergedTableAttrs, {})),
        });
        const __VLS_3 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_3({});
    }
    // @ts-ignore
    [containHorizontal, mergedTableAttrs, mergedTableAttrs,];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
