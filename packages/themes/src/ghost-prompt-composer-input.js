import { defineComponent, shallowRef } from 'vue';
import { GhostPromptComposerInput as GhostUnstyledPromptComposerInput, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostPromptComposerInputComponent = defineComponent({
    name: 'GhostPromptComposerInput',
    inheritAttrs: false,
    props: {
        modelValue: {
            type: String,
            default: undefined,
        },
        defaultValue: {
            type: String,
            default: undefined,
        },
        readonly: { type: Boolean, default: false },
        rows: { type: Number, default: 1 },
        maxRows: { type: Number, default: 8 },
        autoResize: { type: Boolean, default: true },
        submitOnEnter: { type: Boolean, default: true },
    },
    emits: {
        'update:modelValue': (value) => typeof value === 'string',
    },
    setup(props, { emit, expose }) {
        const themedScope = useThemedScopeWrapper('contents');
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
        });
        return () => themedScope(GhostUnstyledPromptComposerInput, {
            ...props,
            ref: inner,
            'onUpdate:modelValue': (value) => {
                emit('update:modelValue', value);
            },
        });
    },
});
/** Themed {@link GhostPromptComposerInput}: a text area without its own frame. */
export const GhostPromptComposerInput = GhostPromptComposerInputComponent;
