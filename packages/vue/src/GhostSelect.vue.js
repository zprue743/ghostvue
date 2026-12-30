import { computed, provide, shallowRef, useTemplateRef, watch, } from 'vue';
import { useConfigMessages } from './ghost-config-provider';
import { ghostSelectContextKey, } from './ghost-select';
import { useNativeFormReset } from './form-reset';
import { useGhostSelect } from './use-ghost-select';
import { warnRenderlessRootAttrs } from './renderless-root-attrs';
const { defineProps, defineEmits, defineExpose, withDefaults, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    // GhostSelect renders no element of its own, only its slot and hidden form
    // inputs. inheritAttrs stays off so attributes never land on those internal
    // nodes, and GHOST124 reports them instead of dropping them silently.
    defineOptions({ inheritAttrs: false });
    if (process.env.NODE_ENV !== 'production') {
        warnRenderlessRootAttrs('GhostSelect', 'GhostSelectTrigger or GhostSelectContent');
    }
    const props = withDefaults(defineProps(), {
        modelValue: undefined,
        name: undefined,
        form: undefined,
        disabled: false,
        required: false,
        invalid: false,
        open: undefined,
        defaultOpen: false,
        placeholder: undefined,
        messages: undefined,
    });
    const emit = defineEmits();
    const formInput = useTemplateRef('formInput');
    const formMirrorElements = [];
    const mirrorPrimary = shallowRef(null);
    const triggerElement = shallowRef(null);
    // Vue casts a present Boolean attribute before setup. Only omission needs
    // the scalar default represented by the root's default type argument.
    function rootMode(flag) {
        return (flag ?? false);
    }
    const configMessages = useConfigMessages('select', () => props.messages);
    const selectState = useGhostSelect({
        multiple: () => rootMode(props.multiple),
        modelValue: () => props.modelValue,
        defaultValue: () => props.defaultValue,
        open: () => props.open,
        defaultOpen: () => props.defaultOpen,
        disabled: () => props.disabled,
        required: () => props.required,
        invalid: () => props.invalid,
        name: () => props.name,
        form: () => props.form,
        placeholder: () => props.placeholder,
        messages: () => configMessages.value,
        onValueChange: (value) => {
            // Sound narrowing: in scalar mode the only write of `undefined` is a native
            // form reset, which restores `defaultValue`. A string `Seed` means that
            // reset writes a string, so the payload is `string` (see the narrowed
            // v-model typing amendment in docs/components/select-spec.md).
            // ESLint's parser does not apply the SFC `generic` attribute to `emit`, so
            // it reports this cast as unnecessary. vue-tsc needs it.
            // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion -- see above
            emit('update:modelValue', value);
        },
        onOpenChange: (next) => {
            emit('update:open', next);
        },
        getFormInputs: () => formInput.value ? [formInput.value] : formMirrorElements,
    });
    const { multiple: isMultiple, selectedValues, isOpen, open: openListbox, close, triggerId: defaultTriggerId, contentId: defaultContentId, disabled: isDisabled, required: isRequired, invalid: isInvalid, placeholder: resolvedPlaceholder, messages: resolvedMessages, optionOrder, registerOption, unregisterOption, setOptionDisabled, setOptionTextValue, select, isSelected, isOptionDisabled, getOptionText, handleTypeahead, focusOptionByValue, focusFirstEnabledOption, formInputProps, formInputs, applyFormReset, syncFormValidity, handleFormInputInvalid, labelVersion, } = selectState;
    function setFormMirror(el, index) {
        formMirrorElements.length = formInputs.value.length;
        if (index < formInputs.value.length) {
            formMirrorElements[index] = el instanceof HTMLInputElement ? el : null;
        }
        const nextPrimary = formMirrorElements[0] ?? null;
        if (mirrorPrimary.value !== nextPrimary) {
            mirrorPrimary.value = nextPrimary;
        }
    }
    const primaryFormMirror = computed(() => isMultiple.value ? mirrorPrimary.value : formInput.value);
    useNativeFormReset(() => primaryFormMirror.value ?? triggerElement.value, applyFormReset);
    const openedAtMount = shallowRef(isOpen.value);
    watch(isOpen, (next) => {
        if (!next) {
            openedAtMount.value = false;
        }
    });
    watch(() => [formInput.value, mirrorPrimary.value, formInputs.value], () => {
        syncFormValidity();
    }, { flush: 'post', immediate: true });
    function onFormInputInvalid(event) {
        handleFormInputInvalid();
        triggerElement.value?.focus();
        if (event.cancelable) {
            event.preventDefault();
        }
    }
    const customTriggerId = shallowRef(null);
    const customContentId = shallowRef(null);
    const triggerRegistered = shallowRef(false);
    const contentElement = shallowRef(null);
    const openFocusFromEnd = shallowRef(false);
    const baseContext = {
        openFocusFromEnd,
        selectedValues,
        isOpen,
        open: openListbox,
        close,
        disabled: isDisabled,
        required: isRequired,
        invalid: isInvalid,
        placeholder: resolvedPlaceholder,
        messages: resolvedMessages,
        defaultTriggerId,
        defaultContentId,
        triggerId: computed(() => customTriggerId.value ?? defaultTriggerId.value),
        contentId: computed(() => customContentId.value ?? defaultContentId.value),
        triggerElement,
        contentElement,
        triggerRegistered,
        openedAtMount,
        setTriggerElement(element) {
            triggerElement.value = element;
        },
        setContentElement(element) {
            contentElement.value = element;
        },
        setTriggerId(id) {
            customTriggerId.value = id;
        },
        setContentId(id) {
            customContentId.value = id;
        },
        setTriggerRegistered(registered) {
            triggerRegistered.value = registered;
        },
        registerOption,
        unregisterOption,
        setOptionDisabled,
        setOptionTextValue,
        select,
        isSelected,
        isOptionDisabled,
        optionOrder,
        getOptionText,
        handleTypeahead,
        focusOptionByValue,
        focusFirstEnabledOption,
        labelVersion,
    };
    provide(ghostSelectContextKey, 'replaceSelection' in selectState
        ? {
            ...baseContext,
            multiple: true,
            selectedValue: selectState.selectedValue,
            replaceSelection: selectState.replaceSelection,
        }
        : {
            ...baseContext,
            multiple: false,
            selectedValue: selectState.selectedValue,
        });
    let __VLS_exposed;
    defineExpose({
        get element() {
            return primaryFormMirror.value ?? triggerElement.value;
        },
        focus(options) {
            triggerElement.value?.focus(options);
        },
        blur() {
            triggerElement.value?.blur();
        },
    });
    const __VLS_defaults = {
        modelValue: undefined,
        name: undefined,
        form: undefined,
        disabled: false,
        required: false,
        invalid: false,
        open: undefined,
        defaultOpen: false,
        placeholder: undefined,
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
        __VLS_withDotValue(isMultiple, {});
        __VLS_withDotValue(formInputProps, {});
        var __VLS_0 = {};
        if (!isMultiple.value && formInputProps.value.name !== undefined) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
                ...{ onKeydown: () => { } },
                ...{ onBeforeinput: () => { } },
                ...{ onPaste: () => { } },
                ...{ onInvalid: (onFormInputInvalid) },
                ref: "formInput",
                ...(formInputProps.value),
            });
        }
        else if (isMultiple.value) {
            const __VLS_2 = __VLS_tryAsConstant((__VLS_unwrap(formInputs, {})));
            for (const [mirror, index] of __VLS_vFor(__VLS_nonNull(__VLS_2))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
                    ...{ onKeydown: () => { } },
                    ...{ onBeforeinput: () => { } },
                    ...{ onPaste: () => { } },
                    ...{ onInvalid: (onFormInputInvalid) },
                    key: (`${mirror.name ?? ''}-${mirror.value}-${index}`),
                    ref: ((el) => setFormMirror(el, index)),
                    ...(mirror),
                });
                // @ts-ignore
                [isMultiple, isMultiple, formInputProps, formInputProps, formInputs,];
            }
        }
        var __VLS_1 = __VLS_0;
        // @ts-ignore
        [];
        return {
            __VLS_Slots: {},
        };
    };
    void [__VLS_template, {}];
    return {};
})()) => ({}));
export default {};
