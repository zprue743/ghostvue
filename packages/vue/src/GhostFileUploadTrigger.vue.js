import { computed, inject, mergeProps, onBeforeUnmount, onMounted, useAttrs, useTemplateRef, } from 'vue';
import { ghostFileUploadContextKey, } from './ghost-file-upload';
const { defineProps, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const props = withDefaults(defineProps(), {
    disabled: false,
});
const __VLS_slots = defineSlots();
void __VLS_slots;
const injected = inject(ghostFileUploadContextKey);
if (!injected) {
    throw new Error('GhostFileUploadTrigger must be used inside GhostFileUpload');
}
const context = injected;
const attrs = useAttrs();
const host = useTemplateRef('host');
onMounted(() => {
    context.setTriggerElement(host.value);
});
onBeforeUnmount(() => {
    context.setTriggerElement(null);
});
function nonEmptyString(value) {
    return typeof value === 'string' && value.length > 0 ? value : undefined;
}
const bindings = computed(() => {
    const base = context.upload.triggerProps.value;
    const disabled = base.disabled || props.disabled;
    const id = nonEmptyString(attrs['id']) ?? base.id;
    const describedBy = [
        context.describedBy.value,
        nonEmptyString(attrs['aria-describedby']),
    ]
        .filter(Boolean)
        .join(' ');
    const own = {
        ...base,
        id,
        disabled,
        // Invalid wins over disabled, matching GhostInput.
        'data-state': base['data-state'] ?? (disabled ? 'disabled' : undefined),
        'aria-describedby': describedBy || undefined,
    };
    // Inside GhostField, compose "Label, Choose files" unless the consumer
    // named the trigger. Native `label[for]` alone varies by browser for buttons
    // and may drop the action text.
    const labelId = context.fieldLabelId.value;
    const named = attrs['aria-label'] !== undefined || attrs['aria-labelledby'] !== undefined;
    if (labelId && !named) {
        own['aria-labelledby'] = `${labelId} ${id}`;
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
const __VLS_defaults = {
    disabled: false,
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
    props: {},
});
const __VLS_export = {};
export default {};
