import { inject, mergeProps, nextTick, onBeforeUnmount, onMounted, useAttrs, useTemplateRef, } from 'vue';
import { logGhostCode } from './dev-codes';
import { ghostPromptComposerContextKey, } from './ghost-prompt-composer';
import GhostTextarea from './GhostTextarea.vue';
import { isImeComposing } from './is-ime-composing';
const { defineProps, defineEmits, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), {
    modelValue: undefined,
    defaultValue: undefined,
    readonly: false,
    rows: 1,
    maxRows: 8,
    autoResize: true,
    submitOnEnter: true,
});
const emit = defineEmits();
const injected = inject(ghostPromptComposerContextKey);
if (!injected) {
    throw new Error('GhostPromptComposerInput must be used inside GhostPromptComposer');
}
const { text, defaultText, canSubmit, addPastedFiles, input } = injected;
const isDisabled = injected.disabled;
const attrs = useAttrs();
const textarea = useTemplateRef('textarea');
function update(value) {
    text.value = value;
    emit('update:modelValue', value);
}
/** Whether the clipboard text is nothing but the names of its files (P9). */
function isNamesOf(files, clipboardText) {
    const lines = clipboardText.split(/[\r\n]+/).filter((line) => line.trim());
    const names = files.map(({ name }) => name);
    return lines.sort().join('\n') === names.sort().join('\n');
}
function handlePaste(event) {
    const { clipboardData } = event;
    if (event.defaultPrevented || props.readonly || !clipboardData)
        return;
    const files = Array.from(clipboardData.files);
    if (files.length === 0)
        return;
    const pasted = clipboardData.getData('text/plain');
    if (pasted.trim() !== '' && !isNamesOf(files, pasted))
        return;
    if (addPastedFiles(files))
        event.preventDefault();
}
/**
 * Runs before the textarea's own Enter handling. That asks the form to submit,
 * which would validate its other controls even when nothing can be sent (P2).
 */
function handleKeydown(event) {
    if (props.submitOnEnter &&
        event.key === 'Enter' &&
        !event.shiftKey &&
        !event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        !isImeComposing(event) &&
        !canSubmit()) {
        event.preventDefault();
    }
}
// Called from the template, not computed: a spread of `attrs` tracks no key
// that is still absent.
function getBindings() {
    return mergeProps(attrs, {
        class: 'ghost-prompt-composer-input',
        'data-part': 'input',
        // Only when set, so a `disabled` on the input itself still counts.
        ...(isDisabled.value ? { disabled: true } : {}),
        onKeydown: handleKeydown,
        onPaste: handlePaste,
    });
}
onMounted(() => {
    input.value = textarea.value?.element ?? null;
});
onBeforeUnmount(() => {
    input.value = null;
});
if (process.env.NODE_ENV !== 'production') {
    onMounted(async () => {
        // A parent can add the name from its own mounted hook, as in GhostButton.
        await nextTick();
        await nextTick();
        const element = input.value;
        if (element &&
            !element.getAttribute('aria-label')?.trim() &&
            !element.getAttribute('aria-labelledby')?.trim() &&
            element.labels.length === 0) {
            logGhostCode('GHOST182');
        }
    });
}
let __VLS_exposed;
defineExpose({
    get element() {
        return textarea.value?.element ?? null;
    },
    focus(options) {
        textarea.value?.focus(options);
    },
    blur() {
        textarea.value?.blur();
    },
});
const __VLS_defaults = {
    modelValue: undefined,
    defaultValue: undefined,
    readonly: false,
    rows: 1,
    maxRows: 8,
    autoResize: true,
    submitOnEnter: true,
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
    const __VLS_0 = GhostTextarea;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onUpdate:modelValue': {} }, ref: "textarea", ...(getBindings()), modelValue: (__VLS_unwrap(text, {})), defaultValue: (__VLS_unwrap(defaultText, {})), readonly: (__VLS_ctx.readonly), rows: (__VLS_ctx.rows), maxRows: (__VLS_ctx.maxRows), autoResize: (__VLS_ctx.autoResize), submitOnEnter: (__VLS_ctx.submitOnEnter),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onUpdate:modelValue': {} },
        ref: "textarea",
        ...(getBindings()),
        modelValue: (__VLS_unwrap(text, {})),
        defaultValue: (__VLS_unwrap(defaultText, {})),
        readonly: (__VLS_ctx.readonly),
        rows: (__VLS_ctx.rows),
        maxRows: (__VLS_ctx.maxRows),
        autoResize: (__VLS_ctx.autoResize),
        submitOnEnter: (__VLS_ctx.submitOnEnter),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.'update:modelValue'} */
        'onUpdate:modelValue': (update),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    // @ts-ignore
    [text, defaultText, readonly, rows, maxRows, autoResize, submitOnEnter,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeEmits: {},
    __typeProps: {},
    props: {},
});
export default {};
