import { computed, inject, mergeProps, provide, shallowRef, toRef, useAttrs, useTemplateRef, } from 'vue';
import { useNativeFormReset } from './form-reset';
import { useConfigMessages } from './ghost-config-provider';
import { ghostFieldContextKey } from './ghost-field';
import { ghostFileUploadContextKey, } from './ghost-file-upload';
import { useGhostFileUpload } from './use-ghost-file-upload';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const props = withDefaults(defineProps(), {
    modelValue: undefined,
    defaultValue: () => [],
    accept: undefined,
    maxFiles: undefined,
    maxFileSize: undefined,
    validate: undefined,
    disabled: false,
    invalid: false,
    required: false,
    name: undefined,
    form: undefined,
    id: undefined,
    messages: undefined,
    preventDocumentDrop: true,
});
const configMessages = useConfigMessages('fileUpload', () => props.messages);
const emit = defineEmits();
const __VLS_slots = defineSlots();
void __VLS_slots;
const attrs = useAttrs();
const rootRef = useTemplateRef('root');
const pickerRef = useTemplateRef('picker');
const mirrorRef = useTemplateRef('mirror');
const triggerElement = shallowRef(null);
const upload = useGhostFileUpload({
    modelValue: () => props.modelValue,
    defaultValue: () => props.defaultValue,
    accept: () => props.accept,
    maxFiles: () => props.maxFiles,
    maxFileSize: () => props.maxFileSize,
    validate: toRef(props, 'validate'),
    disabled: () => props.disabled,
    invalid: () => props.invalid,
    required: () => props.required,
    name: () => props.name,
    form: () => props.form,
    messages: () => configMessages.value,
    preventDocumentDrop: () => props.preventDocumentDrop,
    id: () => props.id,
    picker: pickerRef,
    mirror: mirrorRef,
    trigger: triggerElement,
    onChange: (files) => {
        emit('update:modelValue', files);
    },
    onReject: (rejections) => {
        emit('reject', rejections);
    },
});
// The mirror owns reset when it exists; otherwise the picker (both are
// form-associated), so reset and external `form` work with or without `name`.
useNativeFormReset(() => mirrorRef.value ?? pickerRef.value, upload.applyFormReset);
// Read-only and optional: only the Field label id, for the trigger's composed
// accessible name. The component works without a Field.
const field = inject(ghostFieldContextKey, null);
provide(ghostFileUploadContextKey, {
    upload,
    triggerId: computed(() => upload.triggerProps.value.id),
    describedBy: computed(() => {
        const value = attrs['aria-describedby'];
        return typeof value === 'string' && value.length > 0 ? value : undefined;
    }),
    fieldLabelId: computed(() => field?.labelId.value),
    messages: configMessages,
    setTriggerElement(element) {
        triggerElement.value = element;
    },
});
const rootBindings = computed(() => {
    // `aria-describedby` belongs to the trigger (it is routed through context);
    // `aria-invalid` from GhostFieldControl is ignored in favor of `invalid`.
    const rest = {};
    for (const [key, value] of Object.entries(attrs)) {
        if (key !== 'aria-describedby' && key !== 'aria-invalid') {
            rest[key] = value;
        }
    }
    return mergeProps(rest, {
        class: 'ghost-file-upload',
        'data-part': 'root',
        'data-state': upload.isInvalid.value
            ? 'invalid'
            : upload.isDisabled.value
                ? 'disabled'
                : undefined,
    });
});
const slotProps = computed(() => ({
    entries: upload.entries.value,
    rejections: upload.rejections.value,
    remaining: upload.remaining.value,
    invalid: upload.isInvalid.value,
    addFiles: upload.addFiles,
    openPicker: upload.openPicker,
    remove: upload.remove,
    clear: upload.clear,
    clearRejections: upload.clearRejections,
}));
const { pickerProps, mirrorProps, liveRegionProps, announcement } = upload;
let __VLS_exposed;
defineExpose({
    get element() {
        return rootRef.value;
    },
    focus(options) {
        triggerElement.value?.focus(options);
    },
    blur() {
        triggerElement.value?.blur();
    },
    addFiles: upload.addFiles,
    openPicker: upload.openPicker,
    clear: upload.clear,
});
const __VLS_defaults = {
    modelValue: undefined,
    defaultValue: () => [],
    accept: undefined,
    maxFiles: undefined,
    maxFileSize: undefined,
    validate: undefined,
    disabled: false,
    invalid: false,
    required: false,
    name: undefined,
    form: undefined,
    id: undefined,
    messages: undefined,
    preventDocumentDrop: true,
};
void __VLS_defaults;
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
    __VLS_withDotValue(announcement, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ref: "root",
        ...(__VLS_unwrap(rootBindings, {})),
    });
    const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_1({
        ...(__VLS_unwrap(slotProps, {})),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        ref: "picker",
        ...(__VLS_unwrap(pickerProps, {})),
    });
    if (__VLS_ctx.name) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
            ref: "mirror",
            ...(__VLS_unwrap(mirrorProps, {})),
        });
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...(__VLS_unwrap(liveRegionProps, {})),
    });
    if (announcement.value.text) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            key: (announcement.value.key),
        });
        (announcement.value.text);
    }
    // @ts-ignore
    [rootBindings, slotProps, pickerProps, name, mirrorProps, liveRegionProps, announcement, announcement, announcement,];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeEmits: {},
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
