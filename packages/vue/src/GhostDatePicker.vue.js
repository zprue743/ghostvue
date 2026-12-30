import { computed, nextTick, provide, shallowRef, watch } from 'vue';
import { isPickerDate, isPickerRange, toIsoDate } from './date-picker-value';
import { useNativeFormReset } from './form-reset';
import { useConfigLocale, useConfigMessages } from './ghost-config-provider';
import { ghostDatePickerContextKey, } from './ghost-date-picker';
import { createGhostDatePickerState } from './use-ghost-date-picker';
import { useGhostId } from './use-ghost-id';
import { visuallyHiddenStyle } from './use-ghost-visually-hidden';
import { warnRenderlessRootAttrs } from './renderless-root-attrs';
const { defineProps, defineEmits, defineSlots, withDefaults, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    // GhostDatePicker renders no element of its own, so Vue has nowhere to put
    // fallthrough attributes. Turning inheritAttrs off replaces Vue's generic
    // fragment warning with GHOST124, which says where the attributes belong
    // instead.
    defineOptions({ inheritAttrs: false });
    if (process.env.NODE_ENV !== 'production') {
        warnRenderlessRootAttrs('GhostDatePicker', 'GhostDatePickerInput or GhostDatePickerContent');
    }
    const props = withDefaults(defineProps(), {
        // The generic default is `'single'` too; only the type needs help.
        selectionMode: 'single',
        modelValue: undefined,
        defaultValue: null,
        open: undefined,
        defaultOpen: false,
        minValue: undefined,
        maxValue: undefined,
        isDateDisabled: undefined,
        validateRange: undefined,
        locale: undefined,
        weekStartsOn: undefined,
        today: undefined,
        defaultVisibleMonth: undefined,
        parse: undefined,
        format: undefined,
        disabled: false,
        readonly: false,
        required: false,
        invalid: false,
        name: undefined,
        startName: undefined,
        endName: undefined,
        form: undefined,
        messages: undefined,
        formatHint: undefined,
        validationMessage: undefined,
    });
    const emit = defineEmits();
    const __VLS_slots = defineSlots();
    void __VLS_slots;
    const resolvedLocale = useConfigLocale(props);
    const messages = useConfigMessages('datePicker', () => props.messages);
    const formatHint = computed(() => props.formatHint ?? messages.value?.formatHint ?? 'YYYY-MM-DD');
    const { state: picker, clearValidationAttempted } = createGhostDatePickerState({
        selectionMode: () => props.selectionMode,
        modelValue: () => props.modelValue,
        defaultValue: () => props.defaultValue,
        open: () => props.open,
        defaultOpen: () => props.defaultOpen,
        minValue: () => props.minValue,
        maxValue: () => props.maxValue,
        isDateDisabled: () => props.isDateDisabled,
        validateRange: () => props.validateRange,
        locale: resolvedLocale,
        weekStartsOn: () => props.weekStartsOn,
        today: () => props.today,
        defaultVisibleMonth: () => props.defaultVisibleMonth,
        parse: () => props.parse,
        format: () => props.format,
        disabled: () => props.disabled,
        readonly: () => props.readonly,
        required: () => props.required,
        invalid: () => props.invalid,
        messages,
        formatHint,
        validationMessage: () => props.validationMessage,
        onValueChange: (next) => {
            // Sound: every commit is checked against the mode's shape, and a reset to
            // a default of the other shape commits `null`.
            emit('update:modelValue', next);
        },
        onOpenChange: (next) => {
            emit('update:open', next);
        },
    });
    const contentId = useGhostId('ghost-date-picker-content');
    const hintId = useGhostId('ghost-date-picker-hint');
    const summaryId = useGhostId('ghost-date-picker-summary');
    const errorIds = {
        single: useGhostId('ghost-date-picker-error'),
        start: useGhostId('ghost-date-picker-start-error'),
        end: useGhostId('ghost-date-picker-end-error'),
    };
    const inputs = shallowRef({});
    const triggerElement = shallowRef(null);
    const summaryElement = shallowRef(null);
    const startHidden = shallowRef(null);
    const calendarFocus = shallowRef(null);
    const resetVersion = shallowRef(0);
    // The open dialog's error summary appears only after a native `invalid`
    // event while the modal is open, and disappears with the dialog.
    const summaryRequested = shallowRef(false);
    watch(picker.isOpen, (open) => {
        if (!open) {
            summaryRequested.value = false;
        }
    });
    const summaryErrors = computed(() => summaryRequested.value && picker.isOpen.value ? picker.errors.value : []);
    /**
     * While the modal is open the inputs sit in the inert background, so the
     * browser cannot focus them to show its validation bubble. Cancel that default
     * and move focus to the in-dialog error summary instead. Submission stays
     * blocked because the inputs remain invalid.
     */
    function onInputInvalid(event) {
        picker.markValidationAttempted();
        if (!picker.isOpen.value) {
            return;
        }
        event.preventDefault();
        summaryRequested.value = true;
        void nextTick(() => {
            summaryElement.value?.focus({ preventScroll: true });
        });
    }
    useNativeFormReset(() => startHidden.value ??
        inputs.value.single ??
        inputs.value.start ??
        inputs.value.end ??
        null, () => {
        picker.applyFormReset();
        resetVersion.value += 1;
    });
    function isoOf(date) {
        return date ? toIsoDate(date) : '';
    }
    /** Hidden inputs serialize only the committed value, never drafts. */
    const hiddenInputs = computed(() => {
        const current = picker.value.value;
        const disabled = props.disabled || undefined;
        if (props.selectionMode === 'single') {
            return [
                {
                    key: 'single',
                    name: props.name,
                    value: isPickerDate(current) ? toIsoDate(current) : '',
                },
            ].map((entry) => ({ ...entry, form: props.form, disabled }));
        }
        const range = isPickerRange(current) ? current : undefined;
        return [
            {
                key: 'start',
                name: props.startName ?? (props.name ? `${props.name}[start]` : undefined),
                value: isoOf(range?.start),
            },
            {
                key: 'end',
                name: props.endName ?? (props.name ? `${props.name}[end]` : undefined),
                value: isoOf(range?.end),
            },
        ].map((entry) => ({ ...entry, form: props.form, disabled }));
    });
    const descriptionParts = computed(() => props.selectionMode === 'single' ? ['single'] : ['start', 'end']);
    // ---------------------------------------------------------------------------
    // Field and form error flow (spec amendment FE1–FE4)
    /**
     * Codes describing the text or value on screen, which a form schema cannot
     * see. They take precedence over form messages in the host field (FE2); the
     * remaining codes (`required`, `external-invalid`) describe the value the form
     * also checks, so form messages win over them.
     */
    const DRAFT_CODES = new Set([
        'parse',
        'incomplete',
        'min',
        'max',
        'unavailable',
        'range-order',
        'range-validation',
        'uncommitted',
        'configuration',
    ]);
    /** Host field of each part's input, set by the inputs. */
    const hostFields = shallowRef({});
    function setHostField(part, bridge) {
        if ((hostFields.value[part] ?? null) === bridge) {
            return;
        }
        const next = {};
        for (const key of ['single', 'start', 'end']) {
            const current = key === part ? bridge : hostFields.value[key];
            if (current) {
                next[key] = current;
            }
        }
        hostFields.value = next;
    }
    /**
     * The part whose host field receives `error`, or `null` when it does not flow.
     * A range-scoped error goes to the start field only (or the end field when the
     * start input is not bridged): the start input comes first in DOM order, so
     * focus after a failed submit lands on the field that holds the reason, and
     * only one field announces it.
     */
    function routeOf(error) {
        // Disabled and readonly pickers are exempt, matching native constraint
        // validation. Calendar-only errors describe calendar progress, not the form
        // value, and stay announced inside the dialog.
        if (picker.isDisabled.value ||
            picker.isReadonly.value ||
            error === picker.calendarError.value) {
            return null;
        }
        const fields = hostFields.value;
        if (error.part !== 'range') {
            return fields[error.part] ? error.part : null;
        }
        if (fields.start) {
            return 'start';
        }
        return fields.end ? 'end' : null;
    }
    function fieldOf(error) {
        const part = routeOf(error);
        return part ? (hostFields.value[part] ?? null) : null;
    }
    /** Flowing errors for one host field, in slot order, once per code and part. */
    function flowingErrorsFor(bridge) {
        const seen = new Set();
        const result = [];
        for (const error of picker.errors.value) {
            if (fieldOf(error) !== bridge) {
                continue;
            }
            const key = `${error.code}:${error.part}`;
            if (seen.has(key)) {
                continue;
            }
            seen.add(key);
            result.push({
                message: error.message,
                kind: DRAFT_CODES.has(error.code) ? 'draft' : 'value',
            });
        }
        return result;
    }
    function createFieldSource(bridge) {
        return {
            errors: () => flowingErrorsFor(bridge),
            markAttempted() {
                // Matches the native `invalid` event, which never fires for disabled
                // or readonly inputs.
                if (!picker.isDisabled.value && !picker.isReadonly.value) {
                    picker.markValidationAttempted();
                }
            },
            clearAttempted: clearValidationAttempted,
        };
    }
    // One source per distinct host field. Sync flush: errors leave the field in
    // the same tick an input, field, or picker unmounts.
    watch(() => [...new Set(Object.values(hostFields.value))], (bridges, _previous, onCleanup) => {
        const unregisters = bridges.map((bridge) => bridge.register(createFieldSource(bridge)));
        onCleanup(() => {
            for (const unregister of unregisters) {
                unregister();
            }
        });
    }, { immediate: true, flush: 'sync' });
    function describedErrorsFor(part) {
        const own = hostFields.value[part];
        const errors = picker.errorsFor(part);
        if (!own?.showsErrors.value) {
            return errors;
        }
        // Errors this input's field already shows are described by the field's
        // error id (via GhostFieldControl); repeating them here would read twice.
        return errors.filter((error) => fieldOf(error) !== own);
    }
    function errorText(part) {
        return describedErrorsFor(part)
            .map((error) => error.message)
            .join('. ');
    }
    function setHiddenRef(key, element) {
        if (key === 'single' || key === 'start') {
            startHidden.value = element instanceof HTMLInputElement ? element : null;
        }
    }
    const context = {
        ...picker,
        contentId,
        hintId,
        summaryId,
        errorId: (part) => errorIds[part].value,
        form: computed(() => props.form),
        minValue: computed(() => props.minValue),
        maxValue: computed(() => props.maxValue),
        isDateDisabled: computed(() => props.isDateDisabled),
        weekStartsOn: computed(() => props.weekStartsOn),
        today: computed(() => props.today),
        messages,
        formatHint,
        summaryErrors,
        resetVersion,
        registerInput(part, element) {
            const next = {};
            for (const [key, value] of Object.entries(inputs.value)) {
                if (key !== part) {
                    next[key] = value;
                }
            }
            if (element) {
                next[part] = element;
            }
            inputs.value = next;
        },
        inputElement: (part) => inputs.value[part] ?? null,
        openFromTrigger() {
            // Open even if the commit fails, so the calendar can correct invalid text.
            // Cancelling keeps the invalid draft.
            picker.commitText();
            picker.openCalendar();
        },
        handleFocusOut() {
            picker.commitText();
        },
        setTriggerElement(element) {
            triggerElement.value = element;
        },
        triggerElement,
        setSummaryElement(element) {
            summaryElement.value = element;
        },
        onInputInvalid,
        setHostField,
        describedErrorsFor,
        calendarFocus,
    };
    provide(ghostDatePickerContextKey, context);
    const __VLS_defaults = {
        // The generic default is `'single'` too; only the type needs help.
        selectionMode: 'single',
        modelValue: undefined,
        defaultValue: null,
        open: undefined,
        defaultOpen: false,
        minValue: undefined,
        maxValue: undefined,
        isDateDisabled: undefined,
        validateRange: undefined,
        locale: undefined,
        weekStartsOn: undefined,
        today: undefined,
        defaultVisibleMonth: undefined,
        parse: undefined,
        format: undefined,
        disabled: false,
        readonly: false,
        required: false,
        invalid: false,
        name: undefined,
        startName: undefined,
        endName: undefined,
        form: undefined,
        messages: undefined,
        formatHint: undefined,
        validationMessage: undefined,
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
        __VLS_withDotValue(errorIds, {});
        const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_1({
            value: (picker.value.value.value),
            open: (picker.value.isOpen.value),
            pending: (picker.value.pending.value),
            errors: (picker.value.errors.value),
            commit: (picker.value.commit),
            clear: (picker.value.clear),
            openCalendar: (picker.value.openCalendar),
            close: (picker.value.close),
        });
        const __VLS_2 = __VLS_tryAsConstant((__VLS_unwrap(hiddenInputs, {})));
        for (const [hidden] of __VLS_vFor(__VLS_nonNull(__VLS_2))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
                key: (hidden.key),
                ref: ((el) => setHiddenRef(hidden.key, el)),
                type: "hidden",
                name: (hidden.name),
                value: (hidden.value),
                form: (hidden.form),
                disabled: (hidden.disabled),
                'data-ghost-date-picker-value': "",
            });
            // @ts-ignore
            [picker, picker, picker, picker, picker, picker, picker, picker, hiddenInputs,];
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            id: (__VLS_unwrap(hintId, {})),
            ...{ style: (__VLS_unwrap(visuallyHiddenStyle, {})) },
            'data-part': "format-hint",
        });
        (__VLS_unwrap(formatHint, {}));
        const __VLS_3 = __VLS_tryAsConstant((__VLS_unwrap(descriptionParts, {})));
        for (const [part] of __VLS_vFor(__VLS_nonNull(__VLS_3))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                id: (errorIds.value[part].value),
                key: (part),
                ...{ style: (__VLS_unwrap(visuallyHiddenStyle, {})) },
                'data-part': "error-description",
            });
            (errorText(part));
            // @ts-ignore
            [hintId, visuallyHiddenStyle, visuallyHiddenStyle, formatHint, descriptionParts, errorIds,];
        }
        // @ts-ignore
        [];
        return {};
    };
    void [__VLS_template];
    return {};
})()) => ({}));
export default {};
