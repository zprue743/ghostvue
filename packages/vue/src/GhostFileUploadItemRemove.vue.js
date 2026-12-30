import { computed, inject, mergeProps, onBeforeUnmount, onMounted, useAttrs, useTemplateRef, } from 'vue';
import { ghostFileUploadContextKey, ghostFileUploadItemContextKey, } from './ghost-file-upload';
import { resolveGhostFileUploadMessage } from './ghost-file-upload-messages';
const { defineProps, defineSlots, defineExpose, defineOptions, } = {};
const __VLS_props = defineProps();
defineOptions({
    inheritAttrs: false,
});
const __VLS_slots = defineSlots();
void __VLS_slots;
const injectedRoot = inject(ghostFileUploadContextKey);
const injectedItem = inject(ghostFileUploadItemContextKey);
if (!injectedRoot || !injectedItem) {
    throw new Error('GhostFileUploadItemRemove must be used inside GhostFileUploadItem');
}
const root = injectedRoot;
const item = injectedItem;
const attrs = useAttrs();
const host = useTemplateRef('host');
onMounted(() => {
    item.setRemoveButton(host.value);
});
onBeforeUnmount(() => {
    item.setRemoveButton(null);
});
function handleClick(event) {
    if (event.defaultPrevented) {
        return;
    }
    root.upload.remove(item.file.value);
}
const bindings = computed(() => {
    const own = {
        type: 'button',
        class: 'ghost-file-upload-item-remove',
        'data-part': 'item-remove',
        disabled: root.upload.isDisabled.value,
        onClick: handleClick,
    };
    // A consumer `aria-label` or `aria-labelledby` wins over the default name.
    if (attrs['aria-label'] === undefined &&
        attrs['aria-labelledby'] === undefined) {
        own['aria-label'] = resolveGhostFileUploadMessage(root.messages.value, 'removeLabel')(item.file.value);
    }
    return mergeProps(attrs, own);
});
let __VLS_exposed;
defineExpose({
    get element() {
        return host.value;
    },
    focus(options) {
        host.value?.focus(options);
    },
    blur() {
        host.value?.blur();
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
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
