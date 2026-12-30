import { computed, inject, mergeProps, onBeforeUnmount, onMounted, useAttrs, useTemplateRef, } from 'vue';
import { ghostFileUploadContextKey, } from './ghost-file-upload';
const { defineProps, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const props = withDefaults(defineProps(), {
    clickToOpen: true,
});
const __VLS_slots = defineSlots();
void __VLS_slots;
const injected = inject(ghostFileUploadContextKey);
if (!injected) {
    throw new Error('GhostFileUploadDropzone must be used inside GhostFileUpload');
}
const { upload } = injected;
const attrs = useAttrs();
const host = useTemplateRef('host');
// Client-only registration so SSR never touches `document`; the composable
// installs the shared document drop guard while an enabled zone is mounted.
let unregister;
onMounted(() => {
    unregister = upload.registerDropzone();
});
onBeforeUnmount(() => {
    unregister?.();
    unregister = undefined;
});
// Consumer listeners run first (mergeProps order), so a consumer
// `preventDefault()` on click keeps the picker closed. A drop-only zone drops
// the click listener here rather than in the composable, because the setting
// belongs to one zone and the prop bag is shared by every zone of the root.
const bindings = computed(() => {
    const { onClick, ...rest } = upload.dropzoneProps.value;
    return mergeProps(attrs, props.clickToOpen
        ? { ...rest, onClick }
        : { ...rest, 'data-drop-only': '' });
});
const slotProps = computed(() => ({
    dragging: upload.dropzoneProps.value['data-state'] === 'dragging',
}));
let __VLS_exposed;
defineExpose({
    get element() {
        return host.value;
    },
});
const __VLS_defaults = {
    clickToOpen: true,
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
        ref: "host",
        ...(__VLS_unwrap(bindings, {})),
    });
    const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_1({
        ...(__VLS_unwrap(slotProps, {})),
    });
    // @ts-ignore
    [bindings, slotProps,];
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
