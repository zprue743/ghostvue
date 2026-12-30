import { computed, provide, shallowRef, watch } from 'vue';
import { useNativeFormReset } from './form-reset';
import { useConfigLocale, useConfigMessages } from './ghost-config-provider';
import { ghostTimePickerContextKey, } from './ghost-time-picker';
import { warnRenderlessRootAttrs } from './renderless-root-attrs';
import { isPickerTime, toIsoTime } from './time-picker-value';
import { useGhostId } from './use-ghost-id';
import { useGhostTimePicker } from './use-ghost-time-picker';
import { visuallyHiddenStyle } from './use-ghost-visually-hidden';
const { defineProps, defineEmits, defineSlots, withDefaults, defineOptions, } = {};
defineOptions({ inheritAttrs: false });
if (process.env.NODE_ENV !== 'production') {
    warnRenderlessRootAttrs('GhostTimePicker', 'GhostTimePickerInput or GhostTimePickerContent');
}
const props = withDefaults(defineProps(), {
    modelValue: undefined,
    defaultValue: null,
    open: undefined,
    defaultOpen: false,
    minValue: undefined,
    maxValue: undefined,
    step: 1,
    listStep: 30,
    isTimeDisabled: undefined,
    locale: undefined,
    hourCycle: undefined,
    disabled: false,
    readonly: false,
    required: false,
    invalid: false,
    name: undefined,
    form: undefined,
    messages: undefined,
});
const emit = defineEmits();
const __VLS_slots = defineSlots();
void __VLS_slots;
const resolvedLocale = useConfigLocale(props);
const configMessages = useConfigMessages('timePicker', () => props.messages);
const picker = useGhostTimePicker({
    modelValue: () => props.modelValue,
    defaultValue: () => props.defaultValue,
    open: () => props.open,
    defaultOpen: () => props.defaultOpen,
    minValue: () => props.minValue,
    maxValue: () => props.maxValue,
    step: () => props.step,
    listStep: () => props.listStep,
    isTimeDisabled: () => props.isTimeDisabled,
    locale: resolvedLocale,
    hourCycle: () => props.hourCycle,
    disabled: () => props.disabled,
    readonly: () => props.readonly,
    required: () => props.required,
    invalid: () => props.invalid,
    messages: configMessages,
    onValueChange: (value) => {
        emit('update:modelValue', value);
    },
    onOpenChange: (open) => {
        emit('update:open', open);
    },
});
const contentId = useGhostId('ghost-time-picker-content');
const errorId = useGhostId('ghost-time-picker-error');
const hiddenInput = shallowRef(null);
const inputElement = shallowRef(null);
const triggerElement = shallowRef(null);
const contentElement = shallowRef(null);
const contentCount = shallowRef(0);
const resetVersion = shallowRef(0);
/** Only the committed value is submitted, never the draft. */
const submittedValue = computed(() => isPickerTime(picker.value.value) ? toIsoTime(picker.value.value) : '');
useNativeFormReset(() => hiddenInput.value, () => {
    picker.applyFormReset();
    resetVersion.value += 1;
});
function handleFocusOut(event) {
    const next = event.relatedTarget;
    const parts = [inputElement, triggerElement, contentElement];
    if (next instanceof Node &&
        parts.some((part) => part.value?.contains(next))) {
        return;
    }
    picker.commitText();
    picker.close();
}
// ---------------------------------------------------------------------------
// Errors in the surrounding field and form, by the date picker's rules (its
// spec, "Field and form error flow amendment")
/** The form also checks these, so its own messages win over them. */
const VALUE_CODES = new Set([
    'required',
    'external-invalid',
]);
const hostField = shallowRef(null);
const isExempt = computed(() => picker.isDisabled.value || picker.isReadonly.value);
const fieldErrors = computed(() => isExempt.value
    ? []
    : picker.errors.value.map((error) => ({
        message: error.message,
        kind: VALUE_CODES.has(error.code) ? 'value' : 'draft',
    })));
watch(hostField, (field, _previous, onCleanup) => {
    if (!field)
        return;
    onCleanup(field.register({
        errors: () => fieldErrors.value,
        markAttempted() {
            if (!isExempt.value)
                picker.markValidationAttempted();
        },
        clearAttempted: picker.clearValidationAttempted,
    }));
}, 
// Sync, so errors leave the field in the tick that the picker unmounts.
{ immediate: true, flush: 'sync' });
/** Errors that the field does not show, so the input describes them itself. */
const ownErrors = computed(() => hostField.value?.showsErrors.value && !isExempt.value
    ? []
    : picker.errors.value);
provide(ghostTimePickerContextKey, {
    ...picker,
    canRevert: picker.pending,
    contentId,
    errorId,
    form: computed(() => props.form),
    hasContent: computed(() => contentCount.value > 0),
    registerContent() {
        contentCount.value += 1;
        return () => {
            contentCount.value -= 1;
        };
    },
    inputElement,
    triggerElement,
    contentElement,
    resetVersion,
    handleFocusOut,
    setHostField(field) {
        hostField.value = field;
    },
    describesErrors: computed(() => ownErrors.value.length > 0),
});
const __VLS_defaults = {
    modelValue: undefined,
    defaultValue: null,
    open: undefined,
    defaultOpen: false,
    minValue: undefined,
    maxValue: undefined,
    step: 1,
    listStep: 30,
    isTimeDisabled: undefined,
    locale: undefined,
    hourCycle: undefined,
    disabled: false,
    readonly: false,
    required: false,
    invalid: false,
    name: undefined,
    form: undefined,
    messages: undefined,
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
    __VLS_withDotValue(picker, {});
    __VLS_withDotValue(ownErrors, {});
    const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_1({
        value: (picker.value.value.value),
        open: (picker.value.isOpen.value),
        pending: (picker.value.pending.value),
        errors: (picker.value.errors.value),
        clear: (picker.value.clear),
        openList: (picker.value.openList),
        close: (picker.value.close),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        ref: "hiddenInput",
        type: "hidden",
        name: (__VLS_ctx.name),
        value: (__VLS_unwrap(submittedValue, {})),
        form: (__VLS_ctx.form),
        disabled: (__VLS_ctx.disabled || undefined),
        'data-ghost-time-picker-value': "",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: (__VLS_unwrap(errorId, {})),
        ...{ style: (__VLS_unwrap(visuallyHiddenStyle, {})) },
        'data-part': "error-description",
    });
    (ownErrors.value.map((error) => error.message).join(' '));
    // @ts-ignore
    [picker, picker, picker, picker, picker, picker, picker, name, submittedValue, form, disabled, errorId, visuallyHiddenStyle, ownErrors,];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    __typeEmits: {},
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
