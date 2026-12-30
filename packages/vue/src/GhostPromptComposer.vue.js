import { computed, mergeProps, nextTick, provide, shallowRef, toRef, useAttrs, useTemplateRef, } from 'vue';
import { useNativeFormReset } from './form-reset';
import { useConfigMessages } from './ghost-config-provider';
import { ghostFileUploadContextKey, } from './ghost-file-upload';
import { ghostPromptComposerContextKey, } from './ghost-prompt-composer';
import { useControllableState } from './use-controllable-state';
import { useGhostFileUpload } from './use-ghost-file-upload';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
/*
 * One draft of text and files, sent once, and a separate Stop. The rules P1 to
 * P13 cited in the parts are in docs/components/prompt-composer-spec.md.
 */
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), {
    modelValue: undefined,
    defaultValue: '',
    files: undefined,
    defaultFiles: () => [],
    attachments: false,
    accept: undefined,
    maxFiles: undefined,
    maxFileSize: undefined,
    validate: undefined,
    busy: false,
    submitDisabled: false,
    disabled: false,
    messages: () => ({}),
});
const configMessages = useConfigMessages('promptComposer', () => props.messages);
// Never undefined, for the parts and the upload.
const texts = computed(() => configMessages.value ?? {});
const emit = defineEmits();
const __VLS_slots = defineSlots();
void __VLS_slots;
const attrs = useAttrs();
const formRef = useTemplateRef('form');
const pickerRef = useTemplateRef('picker');
const input = shallowRef(null);
const trigger = shallowRef(null);
// Captured once, like the seeds of the two models.
const defaultText = props.defaultValue;
const text = useControllableState({
    prop: () => props.modelValue,
    defaultValue: defaultText,
    onChange: (next) => {
        emit('update:modelValue', next);
    },
});
const files = useControllableState({
    prop: () => props.files,
    defaultValue: [...props.defaultFiles],
    onChange: (next) => {
        emit('update:files', next);
    },
});
// The list stays here, because the upload's own clear() announces (P3).
const upload = useGhostFileUpload({
    modelValue: files,
    defaultValue: () => props.defaultFiles,
    accept: () => props.accept,
    maxFiles: () => props.maxFiles,
    maxFileSize: () => props.maxFileSize,
    validate: toRef(props, 'validate'),
    disabled: () => props.disabled || !props.attachments,
    messages: texts,
    picker: pickerRef,
    // Focus after the last removal. A composer that only takes pasted files has
    // no trigger.
    trigger: () => trigger.value ?? input.value,
    onChange: (next) => {
        files.value = next;
    },
    onReject: (rejections) => {
        emit('reject', rejections);
    },
});
provide(ghostFileUploadContextKey, {
    upload,
    triggerId: computed(() => upload.triggerProps.value.id),
    // Both belong to a GhostFileUpload around a form control. Here they would
    // describe the attach button with the text of the message field.
    describedBy: computed(() => undefined),
    fieldLabelId: computed(() => undefined),
    messages: texts,
    setTriggerElement(element) {
        trigger.value = element;
    },
});
const canSend = computed(() => !props.busy &&
    !props.submitDisabled &&
    !props.disabled &&
    (text.value.trim() !== '' || files.value.length > 0));
// A bound model still holds the sent draft until the parent renders (P3).
let settling = false;
function canSubmit() {
    return canSend.value && !settling;
}
function send() {
    if (!canSubmit())
        return;
    const draft = { text: text.value, files: [...files.value] };
    settling = true;
    try {
        text.value = '';
        if (files.value.length > 0)
            files.value = [];
        emit('send', draft);
    }
    finally {
        void nextTick(() => {
            settling = false;
        });
    }
}
function handleSubmit(event) {
    // A consumer listener ran before this one.
    const canceled = event.defaultPrevented;
    event.preventDefault();
    if (!canceled)
        send();
}
// Through the picker, a control of this form that is always there.
useNativeFormReset(() => pickerRef.value, () => {
    text.value = defaultText;
    upload.applyFormReset();
});
provide(ghostPromptComposerContextKey, {
    text,
    defaultText,
    busy: computed(() => props.busy),
    disabled: computed(() => props.disabled),
    canSend,
    messages: texts,
    canSubmit,
    addPastedFiles(pasted) {
        if (upload.isDisabled.value)
            return false;
        upload.addFiles(pasted);
        return true;
    },
    input,
    stop() {
        emit('stop');
    },
});
// Called from the template, not computed: a spread of `attrs` tracks no key
// that is still absent.
function getBindings() {
    return mergeProps(attrs, {
        class: 'ghost-prompt-composer',
        'data-part': 'root',
        'data-busy': props.busy ? '' : undefined,
        'data-can-send': canSend.value ? '' : undefined,
        onSubmit: handleSubmit,
    });
}
const slotProps = computed(() => ({
    entries: upload.entries.value,
    rejections: upload.rejections.value,
    remaining: upload.remaining.value,
    clearRejections: upload.clearRejections,
    openPicker: upload.openPicker,
    canSend: canSend.value,
    busy: props.busy,
}));
const { pickerProps, liveRegionProps, announcement } = upload;
let __VLS_exposed;
defineExpose({
    get element() {
        return formRef.value;
    },
    focus(options) {
        input.value?.focus(options);
    },
    blur() {
        input.value?.blur();
    },
    openPicker: upload.openPicker,
});
const __VLS_defaults = {
    modelValue: undefined,
    defaultValue: '',
    files: undefined,
    defaultFiles: () => [],
    attachments: false,
    accept: undefined,
    maxFiles: undefined,
    maxFileSize: undefined,
    validate: undefined,
    busy: false,
    submitDisabled: false,
    disabled: false,
    messages: () => ({}),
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ref: "form",
        ...(getBindings()),
    });
    const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_1({
        ...(__VLS_unwrap(slotProps, {})),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        ref: "picker",
        ...(__VLS_unwrap(pickerProps, {})),
        'data-part': (undefined),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...(__VLS_unwrap(liveRegionProps, {})),
        'data-part': (undefined),
    });
    if (announcement.value.text) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            key: (announcement.value.key),
        });
        (announcement.value.text);
    }
    // @ts-ignore
    [slotProps, pickerProps, liveRegionProps, announcement, announcement, announcement,];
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
