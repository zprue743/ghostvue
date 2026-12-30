import { computed, inject, mergeProps, useAttrs, useTemplateRef } from 'vue';
import { ghostToastItemContextKey, } from './ghost-toast';
const { defineProps, defineEmits, defineSlots, defineExpose, defineOptions, } = {};
const __VLS_props = defineProps();
defineOptions({
    inheritAttrs: false,
});
const emit = defineEmits();
const __VLS_slots = defineSlots();
void __VLS_slots;
const injected = inject(ghostToastItemContextKey, null);
if (!injected) {
    throw new Error('GhostToastAction must be used inside GhostToast');
}
const item = injected;
const attrs = useAttrs();
const host = useTemplateRef('host');
function handleClick(event) {
    item.toast.value.action?.onClick();
    emit('click', event);
}
const bindings = computed(() => mergeProps(attrs, {
    type: 'button',
    class: 'ghost-toast-action',
    'data-part': 'action',
    onClick: handleClick,
}));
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
    __typeEmits: {},
    __typeProps: {},
});
const __VLS_export = {};
export default {};
