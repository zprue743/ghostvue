import { defineComponent, h, ref } from 'vue';
import { GhostFileUpload as GhostUnstyledFileUpload, } from '@ghostvue/vue';
const GhostFileUploadComponent = defineComponent({
    name: 'GhostFileUpload',
    inheritAttrs: false,
    props: {
        modelValue: {
            type: Array,
            default: undefined,
        },
        defaultValue: {
            type: Array,
            default: () => [],
        },
        accept: {
            type: String,
            default: undefined,
        },
        maxFiles: {
            type: Number,
            default: undefined,
        },
        maxFileSize: {
            type: Number,
            default: undefined,
        },
        validate: {
            type: Function,
            default: undefined,
        },
        disabled: { type: Boolean, default: false },
        invalid: { type: Boolean, default: false },
        required: { type: Boolean, default: false },
        name: { type: String, default: undefined },
        form: { type: String, default: undefined },
        id: { type: String, default: undefined },
        messages: {
            type: Object,
            default: undefined,
        },
        preventDocumentDrop: { type: Boolean, default: true },
    },
    emits: {
        'update:modelValue': (files) => Array.isArray(files),
        reject: (rejections) => Array.isArray(rejections),
    },
    setup(props, { attrs, emit, slots, expose }) {
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
            focus(options) {
                inner.value?.focus(options);
            },
            blur() {
                inner.value?.blur();
            },
            addFiles(files) {
                inner.value?.addFiles(files);
            },
            openPicker() {
                inner.value?.openPicker();
            },
            clear() {
                inner.value?.clear();
            },
        });
        return () => h(GhostUnstyledFileUpload, {
            ...attrs,
            ref: inner,
            modelValue: props.modelValue,
            defaultValue: props.defaultValue,
            accept: props.accept,
            maxFiles: props.maxFiles,
            maxFileSize: props.maxFileSize,
            validate: props.validate,
            disabled: props.disabled,
            invalid: props.invalid,
            required: props.required,
            name: props.name,
            form: props.form,
            id: props.id,
            messages: props.messages,
            preventDocumentDrop: props.preventDocumentDrop,
            'data-themed': '',
            'onUpdate:modelValue': (files) => {
                emit('update:modelValue', files);
            },
            onReject: (rejections) => {
                emit('reject', rejections);
            },
        }, slots);
    },
});
/**
 * Themed {@link GhostFileUpload} root wrapper.
 * Importing it loads the default stylesheet; behavior stays on the unstyled
 * primitive. The root only gains `data-themed`, which scopes
 * `ghost-file-upload.css` to the themed family.
 */
export const GhostFileUpload = GhostFileUploadComponent;
