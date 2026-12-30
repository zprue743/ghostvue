import { computed, inject, mergeProps, onBeforeUnmount, onMounted, provide, shallowRef, useAttrs, useTemplateRef, } from 'vue';
import { ghostFileUploadContextKey, ghostFileUploadItemContextKey, } from './ghost-file-upload';
const { defineProps, defineSlots, defineExpose, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const props = defineProps();
const __VLS_slots = defineSlots();
void __VLS_slots;
const injected = inject(ghostFileUploadContextKey);
if (!injected) {
    throw new Error('GhostFileUploadItem must be used inside GhostFileUpload');
}
const { upload } = injected;
const attrs = useAttrs();
const host = useTemplateRef('host');
const removeButton = shallowRef(null);
provide(ghostFileUploadItemContextKey, {
    file: computed(() => props.file),
    setRemoveButton(element) {
        removeButton.value = element;
    },
});
// Registered for the focus-after-removal rule (next / previous remove button).
let unregister;
onMounted(() => {
    unregister = upload.registerItem({
        file: () => props.file,
        element: () => host.value,
        removeButton: () => removeButton.value,
    });
});
onBeforeUnmount(() => {
    unregister?.();
    unregister = undefined;
});
const bindings = computed(() => mergeProps(attrs, {
    class: 'ghost-file-upload-item',
    'data-part': 'item',
}));
let __VLS_exposed;
defineExpose({
    get element() {
        return host.value;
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
        ref: "host",
        ...(__VLS_unwrap(bindings, {})),
    });
    const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_1({});
    // @ts-ignore
    [bindings,];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
});
const __VLS_export = {};
export default {};
