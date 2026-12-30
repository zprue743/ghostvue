import { computed, inject, mergeProps, useAttrs, useTemplateRef } from 'vue';
import { ghostFileUploadContextKey, } from './ghost-file-upload';
const { defineProps, defineSlots, defineExpose, defineOptions, } = {};
const __VLS_props = defineProps();
defineOptions({
    inheritAttrs: false,
});
const __VLS_slots = defineSlots();
void __VLS_slots;
const injected = inject(ghostFileUploadContextKey);
if (!injected) {
    throw new Error('GhostFileUploadList must be used inside GhostFileUpload');
}
const { upload } = injected;
const attrs = useAttrs();
const host = useTemplateRef('host');
const bindings = computed(() => mergeProps(attrs, {
    class: 'ghost-file-upload-list',
    'data-part': 'list',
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
    __VLS_withDotValue(upload, {});
    if (upload.value.files.value.length > 0) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
            ref: "host",
            ...(__VLS_unwrap(bindings, {})),
        });
        const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_1({});
    }
    // @ts-ignore
    [upload, bindings,];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
});
const __VLS_export = {};
export default {};
