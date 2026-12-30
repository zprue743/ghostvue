import { defineComponent, h, shallowRef, } from 'vue';
import { GhostPromptComposer as GhostUnstyledPromptComposer, } from '@ghostvue/vue';
const GhostPromptComposerComponent = defineComponent({
    name: 'GhostPromptComposer',
    inheritAttrs: false,
    props: {
        modelValue: {
            type: String,
            default: undefined,
        },
        defaultValue: { type: String, default: '' },
        files: {
            type: Array,
            default: undefined,
        },
        defaultFiles: { type: Array, default: () => [] },
        attachments: { type: Boolean, default: false },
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
        busy: { type: Boolean, default: false },
        submitDisabled: { type: Boolean, default: false },
        disabled: { type: Boolean, default: false },
        messages: {
            type: Object,
            default: () => ({}),
        },
    },
    emits: {
        'update:modelValue': (text) => typeof text === 'string',
        'update:files': (files) => Array.isArray(files),
        send: (draft) => typeof draft.text === 'string',
        stop: () => true,
        reject: (rejections) => Array.isArray(rejections),
    },
    slots: Object,
    setup(props, { attrs, emit, expose, slots }) {
        const inner = shallowRef(null);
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
            openPicker() {
                inner.value?.openPicker();
            },
        });
        return () => h(GhostUnstyledPromptComposer, {
            ...attrs,
            ...props,
            ref: inner,
            'data-themed': '',
            'onUpdate:modelValue': (text) => {
                emit('update:modelValue', text);
            },
            'onUpdate:files': (files) => {
                emit('update:files', files);
            },
            onSend: (draft) => {
                emit('send', draft);
            },
            onStop: () => {
                emit('stop');
            },
            onReject: (rejections) => {
                emit('reject', rejections);
            },
        }, slots);
    },
});
/**
 * Themed {@link GhostPromptComposer}: one frame around the parts, which shows
 * the focus ring while the input has focus. Behavior stays on the unstyled
 * primitive.
 */
export const GhostPromptComposer = GhostPromptComposerComponent;
