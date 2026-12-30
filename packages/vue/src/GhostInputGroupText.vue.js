import { computed, inject, onBeforeUnmount, onMounted, useAttrs, useTemplateRef, } from 'vue';
import { ghostInputGroupContextKey, } from './ghost-input-group';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineExpose, withDefaults, } = {};
const props = withDefaults(defineProps(), {
    decorative: false,
});
const context = inject(ghostInputGroupContextKey, null);
if (!context) {
    throw new Error('GhostInputGroupText must be used inside GhostInputGroup');
}
const attrs = useAttrs();
const element = useTemplateRef('element');
const textId = useGhostId(undefined, () => {
    const id = attrs['id'];
    return typeof id === 'string' ? id : undefined;
});
const descriptionId = computed(() => props.decorative ? undefined : textId.value);
let unregister;
onMounted(() => {
    if (element.value) {
        unregister = context.registerText({ element: element.value, descriptionId });
    }
});
onBeforeUnmount(() => {
    unregister?.();
});
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value;
    },
});
const __VLS_defaults = {
    decorative: false,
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: (__VLS_unwrap(textId, {})),
        ref: "element",
        ...{ class: "ghost-input-group-text" },
        'data-part': "text",
        'aria-hidden': (__VLS_ctx.decorative ? 'true' : undefined),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-input-group-text']} */ ;
    var __VLS_0 = {};
    var __VLS_1 = __VLS_0;
    // @ts-ignore
    [textId, decorative,];
    return {
        __VLS_Slots: {},
    };
};
void [__VLS_template, {}];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
