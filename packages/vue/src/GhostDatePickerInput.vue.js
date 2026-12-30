import { computed, inject, nextTick, onBeforeUnmount, onMounted, useAttrs, useTemplateRef, watch, } from 'vue';
import { getFieldErrorBridge } from './control-error-bridge';
import { ghostDatePickerContextKey, } from './ghost-date-picker';
import { ghostFieldContextKey } from './ghost-field';
import { invokeAttrHandler } from './invoke-attr-handler';
import { isImeComposing } from './is-ime-composing';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), { part: 'single', disabled: false, invalid: false, required: false });
const injected = inject(ghostDatePickerContextKey);
if (!injected) {
    throw new Error('GhostDatePickerInput must be used inside GhostDatePicker');
}
const context = injected;
// The nearest GhostField around this input (not around the root) receives
// this part's errors (spec FE1). Registered in setup so the server render and
// hydration agree; the part prop is fixed per input in practice, but a change
// still moves the registration.
const hostField = getFieldErrorBridge(inject(ghostFieldContextKey, null));
if (hostField) {
    watch(() => props.part, (part, _previous, onCleanup) => {
        context.setHostField(part, hostField);
        onCleanup(() => {
            context.setHostField(part, null);
        });
    }, { immediate: true, flush: 'sync' });
}
const attrs = useAttrs();
const element = useTemplateRef('element');
const generatedId = useGhostId('ghost-date-picker-input');
const inputId = computed(() => {
    const custom = attrs['id'];
    return typeof custom === 'string' && custom.length > 0
        ? custom
        : generatedId.value;
});
const partErrors = computed(() => context.errorsFor(props.part));
const isDisabled = computed(() => context.isDisabled.value || props.disabled);
const isInvalid = computed(() => props.invalid || partErrors.value.length > 0);
const describedBy = computed(() => {
    const ids = [];
    const consumer = attrs['aria-describedby'];
    if (typeof consumer === 'string' && consumer.trim().length > 0) {
        ids.push(consumer.trim());
    }
    ids.push(context.hintId.value);
    if (context.describedErrorsFor(props.part).length > 0) {
        ids.push(context.errorId(props.part));
    }
    return ids.join(' ');
});
const state = computed(() => {
    if (isDisabled.value)
        return 'disabled';
    if (isInvalid.value)
        return 'invalid';
    if (context.isReadonly.value)
        return 'readonly';
    return undefined;
});
function handleInput(event) {
    invokeAttrHandler(attrs['onInput'], event);
    const target = event.target;
    if (target instanceof HTMLInputElement) {
        // Exact text is preserved: no model update and no caret-moving reformat.
        context.setDraft(props.part, target.value);
    }
}
/** Escape reverts both inputs of a range. */
function hasDirtyText() {
    return props.part === 'single'
        ? context.isDirty('single')
        : context.isDirty('start') || context.isDirty('end');
}
function handleKeydown(event) {
    invokeAttrHandler(attrs['onKeydown'], event);
    if (event.defaultPrevented || isImeComposing(event)) {
        // IME keystrokes (including the Enter that confirms a candidate) belong
        // to the input method and never commit.
        return;
    }
    // Clean text still runs through both: an earlier rejected draft may have left
    // its error behind, and that error would block the form.
    if (event.key === 'Enter') {
        // Commit instead of letting this keystroke submit the form implicitly.
        if (context.pending.value)
            event.preventDefault();
        context.commitText();
        return;
    }
    if (event.key === 'Escape' && !context.isOpen.value) {
        // Consumed so an enclosing dialog does not also close on this Escape.
        if (hasDirtyText())
            event.preventDefault();
        context.revertText();
    }
}
function handleBlur(event) {
    invokeAttrHandler(attrs['onBlur'], event);
    const next = event.relatedTarget;
    // Moving between the two range inputs keeps both drafts; pair-level
    // validation waits until focus leaves the pair.
    if (props.part !== 'single' &&
        next instanceof HTMLInputElement &&
        (next === context.inputElement('start') ||
            next === context.inputElement('end'))) {
        return;
    }
    context.handleFocusOut(event);
}
function handleInvalid(event) {
    invokeAttrHandler(attrs['onInvalid'], event);
    context.onInputInvalid(event);
}
const inputBindings = computed(() => {
    const rest = {};
    for (const [key, value] of Object.entries(attrs)) {
        // `name` / `form` belong to the root's hidden inputs; listeners we wrap
        // are invoked explicitly so ordering stays deterministic.
        if (key === 'class' ||
            key === 'name' ||
            key === 'form' ||
            key === 'id' ||
            key === 'type' ||
            key === 'value' ||
            key === 'aria-describedby' ||
            key === 'onInput' ||
            key === 'onKeydown' ||
            key === 'onBlur' ||
            key === 'onInvalid') {
            continue;
        }
        rest[key] = value;
    }
    return {
        autocomplete: 'off',
        ...rest,
        id: inputId.value,
        type: 'text',
        value: context.displayText(props.part),
        form: context.form.value,
        disabled: isDisabled.value || undefined,
        readonly: context.isReadonly.value || undefined,
        required: context.isRequired.value || props.required || undefined,
        'aria-invalid': isInvalid.value || undefined,
        'aria-describedby': describedBy.value,
        'data-part': 'input',
        'data-input-part': props.part,
        'data-state': state.value,
        'data-ghost-date-picker': '',
    };
});
onMounted(() => {
    context.registerInput(props.part, element.value);
    // Native validity mirrors the picker so a dirty draft blocks submission
    // before any visual error is shown. Client-only: no DOM work during SSR.
    watch([element, () => context.validityMessage(props.part)], ([input, message]) => {
        input?.setCustomValidity(message);
    }, { immediate: true, flush: 'post' });
});
onBeforeUnmount(() => {
    context.registerInput(props.part, null);
});
// A native reset rewrites `.value` to the empty default attribute; Vue only
// re-patches when the bound text changes, so resync after reconciliation.
watch(context.resetVersion, () => {
    void nextTick(() => {
        const input = element.value;
        const text = context.displayText(props.part);
        if (input && input.value !== text) {
            input.value = text;
        }
    });
});
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value;
    },
    focus(options) {
        element.value?.focus(options);
    },
    blur() {
        element.value?.blur();
    },
});
const __VLS_defaults = { part: 'single', disabled: false, invalid: false, required: false };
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
    __VLS_withDotValue(attrs, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        ...{ onInput: (handleInput) },
        ...{ onKeydown: (handleKeydown) },
        ...{ onBlur: (handleBlur) },
        ...{ onInvalid: (handleInvalid) },
        ref: "element",
        ...{ class: (['ghost-date-picker-input', attrs.value['class']]) },
        ...(__VLS_unwrap(inputBindings, {})),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-date-picker-input']} */ ;
    // @ts-ignore
    [attrs, inputBindings,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
    props: {},
});
export default {};
