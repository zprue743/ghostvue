import { computed, nextTick, onBeforeUnmount, onMounted, provide, shallowRef, watch, } from 'vue';
import { toSubmittedText } from './date-time-picker-value';
import { logGhostCode } from './dev-codes';
import { useNativeFormReset } from './form-reset';
import { useConfigLocale, useConfigMessages } from './ghost-config-provider';
import { ghostDatePickerContextKey, } from './ghost-date-picker';
import { ghostDateTimePickerContextKey, } from './ghost-date-time-picker';
import { ghostTimePickerContextKey, } from './ghost-time-picker';
import { warnRenderlessRootAttrs } from './renderless-root-attrs';
import { createGhostDateTimePickerState } from './use-ghost-date-time-picker';
import { useGhostId } from './use-ghost-id';
import { visuallyHiddenStyle } from './use-ghost-visually-hidden';
const { defineProps, defineEmits, defineSlots, withDefaults, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    defineOptions({ inheritAttrs: false });
    if (process.env.NODE_ENV !== 'production') {
        warnRenderlessRootAttrs('GhostDateTimePicker', 'GhostDatePickerInput or GhostTimePickerInput');
    }
    const props = withDefaults(defineProps(), {
        timeZone: undefined,
        modelValue: undefined,
        defaultValue: undefined,
        minValue: undefined,
        maxValue: undefined,
        isDateDisabled: undefined,
        isTimeDisabled: undefined,
        step: 1,
        listStep: 30,
        hourCycle: undefined,
        weekStartsOn: undefined,
        today: undefined,
        defaultVisibleMonth: undefined,
        parseDate: undefined,
        formatDate: undefined,
        locale: undefined,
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
    // `Zone` types the props of the caller. The state takes either kind.
    function emitValue(value) {
        emit('update:modelValue', value);
    }
    const resolvedLocale = useConfigLocale(props);
    const configMessages = useConfigMessages('dateTimePicker', () => props.messages);
    const { state: picker, isTimeEdited, occurrenceTime, minDate, maxDate, isDateUnavailable, } = createGhostDateTimePickerState({
        timeZone: () => props.timeZone,
        modelValue: () => props.modelValue,
        defaultValue: () => props.defaultValue,
        minValue: () => props.minValue,
        maxValue: () => props.maxValue,
        isDateDisabled: () => props.isDateDisabled,
        isTimeDisabled: () => props.isTimeDisabled,
        step: () => props.step,
        listStep: () => props.listStep,
        hourCycle: () => props.hourCycle,
        weekStartsOn: () => props.weekStartsOn,
        today: () => props.today,
        defaultVisibleMonth: () => props.defaultVisibleMonth,
        parseDate: () => props.parseDate,
        formatDate: () => props.formatDate,
        locale: resolvedLocale,
        disabled: () => props.disabled,
        readonly: () => props.readonly,
        required: () => props.required,
        invalid: () => props.invalid,
        messages: configMessages,
        onValueChange: emitValue,
    });
    const slotValue = computed(() => picker.value.value);
    const resetVersion = shallowRef(0);
    const hiddenInput = shallowRef(null);
    const submittedValue = computed(() => picker.value.value === null || isMisconfigured.value
        ? ''
        : toSubmittedText(picker.value.value));
    const isMisconfigured = computed(() => picker.errors.value.some((error) => error.code === 'configuration'));
    useNativeFormReset(() => hiddenInput.value, () => {
        picker.applyFormReset();
        resetVersion.value += 1;
    });
    // ---------------------------------------------------------------------------
    // Focus: both halves, both popups and the Occurrence part are one group
    const dateContentId = useGhostId('ghost-date-time-picker-calendar');
    const dateInput = shallowRef(null);
    const dateTrigger = shallowRef(null);
    const calendarFocus = shallowRef(null);
    const timeInput = shallowRef(null);
    const timeTrigger = shallowRef(null);
    const timeContent = shallowRef(null);
    const occurrenceElement = shallowRef(null);
    const DATE_PARTS = [dateInput, dateTrigger];
    const TIME_PARTS = [timeInput, timeTrigger, timeContent];
    function handleFocusOut(event) {
        const { target, relatedTarget } = event;
        // The calendar is modal and hands its focus back, and focus also stays when
        // the whole window goes into the background.
        if (picker.date.isOpen.value ||
            (target instanceof Element && target === target.ownerDocument.activeElement)) {
            return;
        }
        const isIn = (node, parts) => node instanceof Node && parts.some((part) => part.value?.contains(node));
        if (isIn(target, DATE_PARTS) && !isIn(relatedTarget, DATE_PARTS)) {
            picker.checkHalf('date');
        }
        if (isIn(target, TIME_PARTS) && !isIn(relatedTarget, TIME_PARTS)) {
            picker.checkHalf('time');
            picker.time.close();
        }
        const group = [...DATE_PARTS, ...TIME_PARTS, occurrenceElement];
        if (!isIn(relatedTarget, group))
            picker.commit();
    }
    // ---------------------------------------------------------------------------
    // Errors in the surrounding fields and form, by the date picker's rules (its
    // spec, "Field and form error flow amendment")
    /** The form also checks these, so its own messages win over them. */
    const VALUE_CODES = new Set([
        'required',
        'external-invalid',
    ]);
    const dateField = shallowRef(null);
    const timeField = shallowRef(null);
    const isExempt = computed(() => picker.isDisabled.value || picker.isReadonly.value);
    function fieldOf(error) {
        if (isExempt.value)
            return null;
        if (error.part === 'time')
            return timeField.value;
        // The whole value belongs to the date field, or to the only field there is.
        return error.part === 'date'
            ? dateField.value
            : (dateField.value ?? timeField.value);
    }
    function registerErrors(field) {
        return field.register({
            errors: () => picker.errors.value
                .filter((error) => fieldOf(error) === field)
                .map((error) => ({
                message: error.message,
                kind: VALUE_CODES.has(error.code) ? 'value' : 'draft',
            })),
            markAttempted() {
                if (!isExempt.value)
                    picker.markValidationAttempted();
            },
            clearAttempted: picker.clearValidationAttempted,
        });
    }
    watch([dateField, timeField], (fields, _previous, onCleanup) => {
        const removers = [...new Set(fields)]
            .filter((field) => field !== null)
            .map(registerErrors);
        onCleanup(() => {
            for (const remove of removers)
                remove();
        });
    }, 
    // Sync, so errors leave the field in the tick that the picker unmounts.
    { immediate: true, flush: 'sync' });
    function errorsOf(half) {
        return picker.errors.value.filter(({ part }) => part === half || (part === 'both' && half === 'date'));
    }
    /** Errors that the half's field does not show, so its input describes them. */
    function describedErrorsOf(half) {
        const field = half === 'date' ? dateField.value : timeField.value;
        return errorsOf(half).filter((error) => !field?.showsErrors.value || fieldOf(error) !== field);
    }
    function descriptionOf(half) {
        return describedErrorsOf(half)
            .map((error) => error.message)
            .join(' ');
    }
    // ---------------------------------------------------------------------------
    // Date half
    const hintId = useGhostId('ghost-date-time-picker-hint');
    const summaryId = useGhostId('ghost-date-time-picker-summary');
    const dateErrorId = useGhostId('ghost-date-time-picker-date-error');
    const form = computed(() => props.form);
    // The calendar makes the page behind it inert, so the browser cannot focus an
    // invalid input there. Its dialog shows the errors instead.
    const summaryElement = shallowRef(null);
    const isSummaryRequested = shallowRef(false);
    watch(picker.date.isOpen, (isOpen) => {
        if (!isOpen)
            isSummaryRequested.value = false;
    });
    async function handleDateInvalid(event) {
        picker.markValidationAttempted();
        if (!picker.date.isOpen.value)
            return;
        event.preventDefault();
        isSummaryRequested.value = true;
        await nextTick();
        summaryElement.value?.focus({ preventScroll: true });
    }
    provide(ghostDatePickerContextKey, {
        ...picker.date,
        errorsFor: () => errorsOf('date'),
        describedErrorsFor: () => describedErrorsOf('date'),
        openFromTrigger() {
            picker.checkHalf('date');
            picker.openCalendar();
        },
        handleFocusOut,
        contentId: dateContentId,
        hintId,
        errorId: () => dateErrorId.value,
        summaryId,
        form,
        minValue: minDate,
        maxValue: maxDate,
        isDateDisabled: computed(() => isDateUnavailable),
        weekStartsOn: computed(() => props.weekStartsOn),
        today: computed(() => props.today),
        // The date parts keep the text of their own family; the errors are ours.
        messages: useConfigMessages('datePicker', () => undefined),
        formatHint: computed(() => picker.messages.value.dateFormatHint),
        summaryErrors: computed(() => isSummaryRequested.value ? picker.errors.value : []),
        resetVersion,
        registerInput(_part, element) {
            dateInput.value = element;
        },
        inputElement: (part) => (part === 'single' ? dateInput.value : null),
        setTriggerElement(element) {
            dateTrigger.value = element;
        },
        triggerElement: dateTrigger,
        setSummaryElement(element) {
            summaryElement.value = element;
        },
        onInputInvalid: (event) => void handleDateInvalid(event),
        setHostField(_part, field) {
            dateField.value = field;
        },
        calendarFocus,
    });
    // ---------------------------------------------------------------------------
    // Time half
    const timeContentId = useGhostId('ghost-date-time-picker-times');
    const timeErrorId = useGhostId('ghost-date-time-picker-time-error');
    const timeContentCount = shallowRef(0);
    provide(ghostTimePickerContextKey, {
        ...picker.time,
        errors: computed(() => errorsOf('time')),
        canRevert: isTimeEdited,
        contentId: timeContentId,
        errorId: timeErrorId,
        form,
        hasContent: computed(() => timeContentCount.value > 0),
        registerContent: () => countIn(timeContentCount),
        inputElement: timeInput,
        triggerElement: timeTrigger,
        contentElement: timeContent,
        resetVersion,
        handleFocusOut,
        setHostField(field) {
            timeField.value = field;
        },
        describesErrors: computed(() => describedErrorsOf('time').length > 0),
    });
    function countIn(count) {
        count.value += 1;
        return () => {
            count.value -= 1;
        };
    }
    // ---------------------------------------------------------------------------
    // Occurrence
    const occurrencePartCount = shallowRef(0);
    const isChoiceOpen = computed(() => picker.occurrences.value.length > 0 &&
        picker.chosenOccurrence.value === undefined);
    provide(ghostDateTimePickerContextKey, {
        chooseOccurrence: picker.chooseOccurrence,
        chosenOccurrence: picker.chosenOccurrence,
        isDisabled: picker.isDisabled,
        isReadonly: picker.isReadonly,
        messages: picker.messages,
        occurrences: picker.occurrences,
        occurrenceTime,
        occurrenceError: computed(() => picker.errors.value.find((error) => error.code === 'occurrence')?.message),
        occurrenceElement,
        registerOccurrence: () => countIn(occurrencePartCount),
        focusTime() {
            timeInput.value?.focus({ preventScroll: true });
        },
        handleFocusOut,
    });
    if (process.env.NODE_ENV !== 'production') {
        onMounted(() => {
            watch(isChoiceOpen, (isOpen) => {
                if (isOpen && occurrencePartCount.value === 0) {
                    logGhostCode('GHOST176', { time: occurrenceTime.value });
                }
            }, { immediate: true });
        });
    }
    /** Long enough that typing `1:30 AM` announces one question, not three. */
    const TYPING_PAUSE = 700;
    /**
     * Reads the question while focus is still in a half, where nothing else tells
     * that it appeared. Focus in the choice reads its legend, and the shown error
     * says the same.
     */
    const announcement = shallowRef('');
    let announcementTimer;
    watch(() => isChoiceOpen.value &&
        occurrencePartCount.value > 0 &&
        !picker.errors.value.some((error) => error.code === 'occurrence')
        ? picker.messages.value.occurrence(occurrenceTime.value)
        : '', (question) => {
        clearTimeout(announcementTimer);
        announcement.value = '';
        if (question === '' || typeof document === 'undefined')
            return;
        announcementTimer = setTimeout(() => {
            if (!occurrenceElement.value?.contains(document.activeElement)) {
                announcement.value = question;
            }
        }, TYPING_PAUSE);
    });
    onBeforeUnmount(() => {
        clearTimeout(announcementTimer);
    });
    const __VLS_defaults = {
        timeZone: undefined,
        modelValue: undefined,
        defaultValue: undefined,
        minValue: undefined,
        maxValue: undefined,
        isDateDisabled: undefined,
        isTimeDisabled: undefined,
        step: 1,
        listStep: 30,
        hourCycle: undefined,
        weekStartsOn: undefined,
        today: undefined,
        defaultVisibleMonth: undefined,
        parseDate: undefined,
        formatDate: undefined,
        locale: undefined,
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
        const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_1({
            value: (__VLS_unwrap(slotValue, {})),
            pending: (picker.value.pending.value),
            errors: (picker.value.errors.value),
            occurrences: (picker.value.occurrences.value),
            chooseOccurrence: (picker.value.chooseOccurrence),
            clear: (picker.value.clear),
            openCalendar: (picker.value.openCalendar),
            openList: (picker.value.openList),
            close: (picker.value.close),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
            ref: "hiddenInput",
            type: "hidden",
            name: (__VLS_ctx.name),
            value: (__VLS_unwrap(submittedValue, {})),
            form: (props.form),
            disabled: (__VLS_ctx.disabled || undefined),
            'data-ghost-date-time-picker-value': "",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            id: (__VLS_unwrap(hintId, {})),
            ...{ style: (__VLS_unwrap(visuallyHiddenStyle, {})) },
            'data-part': "format-hint",
        });
        (picker.value.messages.value.dateFormatHint);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            id: (__VLS_unwrap(dateErrorId, {})),
            ...{ style: (__VLS_unwrap(visuallyHiddenStyle, {})) },
            'data-part': "error-description",
        });
        (descriptionOf('date'));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            id: (__VLS_unwrap(timeErrorId, {})),
            ...{ style: (__VLS_unwrap(visuallyHiddenStyle, {})) },
            'data-part': "error-description",
        });
        (descriptionOf('time'));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ style: (__VLS_unwrap(visuallyHiddenStyle, {})) },
            role: "status",
            'data-part': "announcement",
        });
        (__VLS_unwrap(announcement, {}));
        // @ts-ignore
        [slotValue, picker, picker, picker, picker, picker, picker, picker, picker, picker, name, submittedValue, disabled, hintId, visuallyHiddenStyle, visuallyHiddenStyle, visuallyHiddenStyle, visuallyHiddenStyle, dateErrorId, timeErrorId, announcement,];
        return {};
    };
    void [__VLS_template];
    return {};
})()) => ({}));
export default {};
