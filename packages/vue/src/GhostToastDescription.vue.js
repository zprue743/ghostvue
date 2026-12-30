import { computed, inject, mergeProps, useAttrs, useTemplateRef } from 'vue';
import { ghostToastItemContextKey, } from './ghost-toast';
const { defineProps, defineSlots, defineExpose, defineOptions, } = {};
const __VLS_props = defineProps();
defineOptions({
    inheritAttrs: false,
});
const __VLS_slots = defineSlots();
void __VLS_slots;
if (!inject(ghostToastItemContextKey, null)) {
    throw new Error('GhostToastDescription must be used inside GhostToast');
}
const attrs = useAttrs();
const host = useTemplateRef('host');
const bindings = computed(() => mergeProps(attrs, {
    class: 'ghost-toast-description',
    'data-part': 'description',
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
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
