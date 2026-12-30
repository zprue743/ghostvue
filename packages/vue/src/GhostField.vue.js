import { computed, inject, nextTick, onMounted, onUpdated, provide, shallowRef, useAttrs, useTemplateRef, watch, } from 'vue';
import { attachFieldErrorBridge, collectControlErrors, getFormErrorBridge, resolveFieldMessages, sameControlErrors, } from './control-error-bridge';
import { logGhostCode } from './dev-codes';
import { getFieldPartCount } from './field-part-count';
import { ghostFieldContextKey, } from './ghost-field';
import { ghostFormContextKey } from './ghost-form';
import GhostFieldDescription from './GhostFieldDescription.vue';
import GhostFieldError from './GhostFieldError.vue';
import GhostFieldLabel from './GhostFieldLabel.vue';
import { useFocusLeave } from './use-focus-leave';
import { useFieldControlProps, useGhostField, } from './use-ghost-field';
const { defineProps, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const props = withDefaults(defineProps(), {
    id: undefined,
    name: undefined,
    label: undefined,
    description: undefined,
    error: undefined,
    disabled: false,
    invalid: undefined,
    required: false,
});
const __VLS_slots = defineSlots();
void __VLS_slots;
const attrs = useAttrs();
const rootRef = useTemplateRef('root');
const formContext = inject(ghostFormContextKey, null);
const fieldName = computed(() => typeof props.name === 'string' && props.name.length > 0
    ? props.name
    : undefined);
const formBridge = getFormErrorBridge(formContext);
// Errors that controls such as GhostDatePickerInput route into this field.
const controlSources = shallowRef([]);
const controlErrors = computed((previous) => {
    const next = collectControlErrors(controlSources.value);
    return previous && sameControlErrors(previous, next) ? previous : next;
});
// One aggregate source per field, so the form tracks control errors under the
// field's current name: a rename moves them, an unmount removes them.
const fieldControlSource = {
    errors: () => controlErrors.value,
    markAttempted() {
        for (const source of controlSources.value) {
            source.markAttempted();
        }
    },
    clearAttempted() {
        for (const source of controlSources.value) {
            source.clearAttempted();
        }
    },
};
watch(fieldName, (next, _prev, onCleanup) => {
    if (!formContext || !next) {
        return;
    }
    const unregister = formContext.registerField(next);
    const unregisterControls = formBridge?.register(next, fieldControlSource);
    const unregisterHandle = formBridge?.registerField(next, {
        element: () => rootRef.value,
        controlId: () => controlId.value,
        disabled: () => props.disabled,
        hidesErrors: () => props.invalid === false,
    });
    onCleanup(() => {
        unregister();
        unregisterControls?.();
        unregisterHandle?.();
    });
}, 
// Sync so a rename or unmount moves or removes control errors in the same tick.
{ immediate: true, flush: 'sync' });
// With a bridged form the form already merges control errors per FE2 (its
// read APIs must agree with the field). Otherwise merge here: a field without
// a form or name, or under a consumer-provided form context.
const formMergesControls = computed(() => Boolean(formBridge && formContext && fieldName.value));
const ownErrors = computed(() => {
    const name = fieldName.value;
    if (formMergesControls.value && formContext && name) {
        return formContext.getFieldErrors(name);
    }
    const formMessages = formContext && name ? formContext.getFieldErrors(name) : [];
    return resolveFieldMessages(formMessages, controlErrors.value);
});
const unhiddenErrors = computed(() => {
    const { error } = props;
    if (!error)
        return ownErrors.value;
    return [error, ...ownErrors.value.filter((message) => message !== error)];
});
const resolvedInvalid = computed(() => {
    if (props.invalid !== undefined) {
        return props.invalid;
    }
    const name = fieldName.value;
    if (formContext && name && formContext.isFieldInvalid(name)) {
        return true;
    }
    return unhiddenErrors.value.length > 0;
});
const fieldErrors = computed(() => props.invalid === false ? [] : unhiddenErrors.value);
const fieldError = computed(() => fieldErrors.value[0]);
const fieldTouched = computed(() => formContext && fieldName.value
    ? formContext.isFieldTouched(fieldName.value)
    : false);
const fieldDirty = computed(() => formContext && fieldName.value
    ? formContext.isFieldDirty(fieldName.value)
    : false);
const { controlId, labelId, descriptionId: defaultDescriptionId, errorId: defaultErrorId, disabled, invalid, required, } = useGhostField({
    id: () => props.id,
    disabled: () => props.disabled,
    invalid: () => resolvedInvalid.value,
    required: () => props.required,
});
const customDescriptionId = shallowRef(null);
const customErrorId = shallowRef(null);
const descriptionId = computed(() => customDescriptionId.value ?? defaultDescriptionId.value);
const errorId = computed(() => customErrorId.value ?? defaultErrorId.value);
// The slot renders before the description part has reported itself, so the server
// markup would leave out the link without this.
const descriptionRegistered = shallowRef(Boolean(props.description?.trim()));
const errorRegistered = shallowRef(false);
const errorVisible = shallowRef(false);
const ariaDescribedBy = computed(() => {
    const ids = [];
    if (descriptionRegistered.value) {
        ids.push(descriptionId.value);
    }
    if (errorRegistered.value && errorVisible.value) {
        ids.push(errorId.value);
    }
    return ids.length > 0 ? ids.join(' ') : undefined;
});
const fieldContext = {
    controlId,
    labelId,
    defaultDescriptionId,
    descriptionId,
    defaultErrorId,
    errorId,
    disabled,
    invalid,
    required,
    descriptionRegistered,
    errorRegistered,
    errorVisible,
    ariaDescribedBy,
    errorMessage: fieldError,
    fieldErrors,
    setDescriptionId(id) {
        customDescriptionId.value = id;
    },
    setErrorId(id) {
        customErrorId.value = id;
    },
    setDescriptionRegistered(registered) {
        descriptionRegistered.value = registered;
    },
    setErrorRegistered(registered) {
        errorRegistered.value = registered;
    },
    setErrorVisible(visible) {
        errorVisible.value = visible;
    },
};
const fieldErrorBridge = {
    register(source) {
        controlSources.value = [...controlSources.value, source];
        return () => {
            controlSources.value = controlSources.value.filter((entry) => entry !== source);
        };
    },
    // Same condition under which GhostFieldControl links the field error, so a
    // GhostFieldError whose custom slot renders nothing never leaves the input
    // without any error description.
    showsErrors: computed(() => errorRegistered.value && errorVisible.value && props.invalid !== false),
};
attachFieldErrorBridge(fieldContext, fieldErrorBridge);
provide(ghostFieldContextKey, fieldContext);
const controlProps = useFieldControlProps(fieldContext);
// Getters, so that a field renders again for a new description or error only when
// its slot uses `control`.
const slotProps = {
    get control() {
        return controlProps.value;
    },
    get labelId() {
        return labelId.value;
    },
    get invalid() {
        return invalid.value;
    },
    get error() {
        return fieldError.value;
    },
    get errors() {
        return fieldErrors.value;
    },
    get touched() {
        return fieldTouched.value;
    },
    get dirty() {
        return fieldDirty.value;
    },
};
if (process.env.NODE_ENV !== 'production') {
    const partCount = getFieldPartCount(fieldContext);
    const warnedParts = new Set();
    const warnRepeatedPart = (part, count, prop) => {
        if (!prop || count < 2 || warnedParts.has(part))
            return;
        warnedParts.add(part);
        logGhostCode('GHOST126', { part, prop });
    };
    const checkParts = () => {
        const { label, description, error } = props;
        warnRepeatedPart('GhostFieldLabel', partCount.label, label && 'label');
        warnRepeatedPart('GhostFieldDescription', partCount.description, description && 'description');
        warnRepeatedPart('GhostFieldError', partCount.error, label ? 'label' : error !== undefined && 'error');
    };
    onMounted(checkParts);
    onUpdated(checkParts);
    onMounted(() => {
        void nextTick(() => {
            const root = rootRef.value;
            const id = controlId.value;
            if (!root || !props.label || root.ownerDocument.getElementById(id))
                return;
            // Not found from the document inside a shadow root.
            if (root.querySelector(`[id=${JSON.stringify(id)}]`))
                return;
            logGhostCode('GHOST127', { label: props.label });
        });
    });
}
const handleFocusOut = useFocusLeave(() => rootRef.value, () => (formContext ? fieldName.value : undefined), (name) => {
    formContext?.blurField(name);
});
const rootBindings = computed(() => {
    const rest = {};
    for (const [key, value] of Object.entries(attrs)) {
        if (key !== 'id' && key !== 'class') {
            rest[key] = value;
        }
    }
    const result = {
        ...rest,
        'data-part': 'root',
        'data-ghost-field': '',
    };
    if (invalid.value) {
        result['data-state'] = 'invalid';
    }
    else if (disabled.value) {
        result['data-state'] = 'disabled';
    }
    return result;
});
let __VLS_exposed;
defineExpose({
    get element() {
        return rootRef.value;
    },
});
const __VLS_defaults = {
    id: undefined,
    name: undefined,
    label: undefined,
    description: undefined,
    error: undefined,
    disabled: false,
    invalid: undefined,
    required: false,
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
    __VLS_withDotValue(attrs, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ onFocusout: (__VLS_unwrap(handleFocusOut, {})) },
        ref: "root",
        ...{ class: "ghost-field" },
        ...{ class: (attrs.value.class) },
        ...(__VLS_unwrap(rootBindings, {})),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-field']} */ ;
    if (__VLS_ctx.label) {
        const __VLS_0 = GhostFieldLabel || GhostFieldLabel;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        }));
        const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
        var __VLS_3;
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        (__VLS_ctx.label);
        // @ts-ignore
        [handleFocusOut, attrs, rootBindings, label, label,];
    }
    if (__VLS_ctx.description) {
        const __VLS_6 = GhostFieldDescription || GhostFieldDescription;
        // @ts-ignore
        const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        }));
        const __VLS_8 = __VLS_7({}, ...__VLS_functionalComponentArgsRest(__VLS_7));
        var __VLS_9;
        const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
        (__VLS_ctx.description);
        // @ts-ignore
        [description, description,];
    }
    const __VLS_13 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_13({
        ...(__VLS_unwrap(slotProps, {})),
    });
    if (__VLS_ctx.label || __VLS_ctx.error !== undefined) {
        const __VLS_14 = GhostFieldError;
        // @ts-ignore
        const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
        // @ts-ignore
        }));
        const __VLS_16 = __VLS_15({}, ...__VLS_functionalComponentArgsRest(__VLS_15));
    }
    // @ts-ignore
    [label, slotProps, error,];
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
