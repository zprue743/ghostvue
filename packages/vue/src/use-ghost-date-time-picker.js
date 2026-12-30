import { toCalendarDate, toTime, } from '@internationalized/date';
import { computed, shallowRef, toValue, watch } from 'vue';
import { isValidTimeZone, normalizeSpaces, readZoneName } from './clock-changes';
import { isPickerDate } from './date-picker-value';
import { DateTimeRules, dateTimeKey, findDateTimeProblem, isDateTime, isSameMinute, } from './date-time-picker-value';
import { logGhostCode } from './dev-codes';
import { dateTimePickerMessageDefaults, } from './ghost-date-time-picker';
import { defaultTimePickerMessages, } from './ghost-time-picker';
import { fromMinutes, isPickerTime, toMinutes } from './time-picker-value';
import { useControllableState } from './use-controllable-state';
import { createGhostDatePickerState } from './use-ghost-date-picker';
import { createGhostTimePickerState } from './use-ghost-time-picker';
const NO_EDITS = {};
/**
 * Value, halves and clock-change rules of a date and time picker.
 *
 * Each half is a date or time picker whose value is what its input holds. The
 * committed value changes only when both halves name one moment, so it is never
 * half-finished, shifted by a clock change, or one of two occurrences that
 * nobody chose.
 */
export function useGhostDateTimePicker(options = {}) {
    const { state } = createGhostDateTimePickerState(options);
    return state;
}
/** Shared implementation behind {@link useGhostDateTimePicker}. */
export function createGhostDateTimePickerState(options) {
    // Captured once: the kind of value is fixed, and a form reset restores the
    // initial default.
    const isZoned = toValue(options.timeZone) !== undefined;
    const resetValue = toValue(options.defaultValue) ?? null;
    const value = useControllableState({
        prop: () => toValue(options.modelValue),
        defaultValue: resetValue,
        onChange: (next) => {
            options.onValueChange?.(next);
        },
    });
    const locale = computed(() => toValue(options.locale) ?? 'en-US');
    const isDisabled = computed(() => Boolean(toValue(options.disabled)));
    const isReadonly = computed(() => Boolean(toValue(options.readonly)));
    const isRequired = computed(() => Boolean(toValue(options.required)));
    const isEditable = computed(() => !isDisabled.value && !isReadonly.value);
    const messages = computed(() => ({
        ...defaultTimePickerMessages,
        ...dateTimePickerMessageDefaults,
        ...toValue(options.messages),
    }));
    // ---------------------------------------------------------------------------
    // Configuration and rules
    const configurationProblem = computed(() => findDateTimeProblem({
        isZoned,
        timeZone: toValue(options.timeZone),
        value: value.value,
        min: toValue(options.minValue),
        max: toValue(options.maxValue),
    }));
    if (process.env.NODE_ENV !== 'production') {
        watch(configurationProblem, (problem) => {
            if (problem)
                logGhostCode('GHOST177', { problem });
        }, { immediate: true });
    }
    const rules = computed(() => {
        const timeZone = toValue(options.timeZone);
        // An unknown zone and bounds of the other kind cannot be computed with.
        // The configuration error is shown instead, and nothing is committed.
        const known = (bound) => isDateTime(bound, isZoned) ? bound : undefined;
        return new DateTimeRules(timeZone !== undefined && isValidTimeZone(timeZone)
            ? timeZone
            : undefined, known(toValue(options.minValue)), known(toValue(options.maxValue)));
    });
    // ---------------------------------------------------------------------------
    // Halves
    const committed = computed(() => {
        const current = value.value;
        return current && isDateTime(current, isZoned)
            ? rules.value.split(current)
            : null;
    });
    const edits = shallowRef(NO_EDITS);
    const dateValue = computed(() => edits.value.date === undefined
        ? (committed.value?.date ?? null)
        : edits.value.date);
    const timeValue = computed(() => edits.value.time === undefined
        ? (committed.value?.time ?? null)
        : edits.value.time);
    const minDate = computed(() => rules.value.minParts?.date);
    const maxDate = computed(() => rules.value.maxParts?.date);
    // Another zone shows the same value differently, and a draft stays.
    const draftKey = () => dateTimeKey(value.value);
    const { state: dateHalf, readDate, formatDate, } = createGhostDatePickerState({
        modelValue: dateValue,
        minValue: minDate,
        maxValue: maxDate,
        isDateDisabled: () => isDateUnavailable,
        locale,
        weekStartsOn: () => toValue(options.weekStartsOn),
        today: () => toValue(options.today),
        defaultVisibleMonth: () => toValue(options.defaultVisibleMonth),
        parse: () => toValue(options.parseDate),
        format: () => toValue(options.formatDate),
        formatHint: () => messages.value.dateFormatHint,
        disabled: isDisabled,
        readonly: isReadonly,
        validationMessage: () => dateMessage,
        onValueChange: (next) => {
            edits.value = { ...edits.value, date: isPickerDate(next) ? next : null };
        },
    }, { draftKey });
    const { state: timeHalf, readMinutes, formatTime, } = createGhostTimePickerState({
        modelValue: timeValue,
        step: () => toValue(options.step),
        listStep: () => toValue(options.listStep),
        hourCycle: () => toValue(options.hourCycle),
        locale,
        disabled: isDisabled,
        readonly: isReadonly,
        messages,
        onValueChange: (next) => {
            edits.value = { ...edits.value, time: next };
        },
    }, {
        draftKey,
        isOptionDisabled: (minutes) => !canChooseTime.value(fromMinutes(minutes)),
        isBlocked: () => configurationProblem.value !== null,
    });
    function isDateUnavailable(date) {
        return (Boolean(toValue(options.isDateDisabled)?.(date)) ||
            !rules.value.occurs(date));
    }
    function isTimeUnavailable(date, time) {
        return Boolean(toValue(options.isTimeDisabled)?.(time, date));
    }
    /** Whether the list offers a time. Before there is a date it offers all. */
    const canChooseTime = computed(() => {
        const date = dateHalf.isDirty('single') ? null : dateValue.value;
        if (!date)
            return () => true;
        const isAllowed = rules.value.createTimeFilter(date);
        return (time) => isAllowed(time) && !isTimeUnavailable(date, time);
    });
    // ---------------------------------------------------------------------------
    // Repeated times
    const choice = shallowRef(null);
    /** What the inputs say now, already while typing. */
    const reading = computed(() => {
        const date = readDate.value;
        const minutes = readMinutes.value;
        if (!date || minutes === null || configurationProblem.value)
            return null;
        const time = fromMinutes(minutes);
        return isTimeUnavailable(date, time) ? null : rules.value.read(date, time);
    });
    const occurrences = computed(() => reading.value?.kind === 'repeated' ? [...reading.value.occurrences] : []);
    function choiceKey([first]) {
        return first?.toString() ?? '';
    }
    function findChosen(candidates) {
        // The committed value has made its choice already.
        const isChosen = choice.value?.key === choiceKey(candidates);
        const current = isChosen ? choice.value?.occurrence : value.value;
        return candidates.find((candidate) => current ? isSameMinute(candidate, current) : false);
    }
    const chosenOccurrence = computed(() => findChosen(occurrences.value));
    // ---------------------------------------------------------------------------
    // Messages
    function dateMessage(error) {
        const { minParts, maxParts } = rules.value;
        switch (error.code) {
            case 'min':
            case 'max':
                return messages.value.dateOutOfRange(minParts && formatDate(minParts.date), maxParts && formatDate(maxParts.date));
            case 'unavailable':
                return messages.value.dateUnavailable;
            default:
                return messages.value.dateParse(messages.value.dateFormatHint);
        }
    }
    function outOfRangeMessage(date) {
        const timeOn = (bound) => bound?.date.compare(date) === 0
            ? formatTime(toMinutes(bound.time))
            : undefined;
        return messages.value.outOfRange(timeOn(rules.value.minParts), timeOn(rules.value.maxParts));
    }
    function describeSkippedTime(gap) {
        const { gapStart, gapEnd, date, typed } = gap;
        const longDate = { weekday: 'long', month: 'long', day: 'numeric' };
        const write = (format, at) => normalizeSpaces(new Intl.DateTimeFormat(locale.value, {
            ...format,
            timeZone: 'UTC',
        }).format(at.toDate('UTC')));
        const isOneDate = toCalendarDate(gapStart).compare(toCalendarDate(gapEnd)) === 0;
        const edge = (at) => isOneDate
            ? formatTime(toMinutes(toTime(at)))
            : write({
                ...longDate,
                hour: 'numeric',
                minute: '2-digit',
                hourCycle: timeHalf.hourCycle.value,
            }, at);
        return {
            time: formatTime(toMinutes(typed)),
            date: write(longDate, gapStart.set(date)),
            zone: readZoneName(rules.value.timeZone ?? '', locale.value, gapStart.toDate('UTC')),
            from: edge(gapStart),
            to: edge(gapEnd),
        };
    }
    // ---------------------------------------------------------------------------
    // Errors
    /** Set by **Enter** and by leaving the picker: shows what is missing. */
    const isMissingShown = shallowRef(false);
    const isValidationAttempted = shallowRef(false);
    const isDateEdited = computed(() => dateHalf.isDirty('single') ||
        !isEqual(dateValue.value, committed.value?.date ?? null, (a, b) => a.compare(b)));
    const isTimeEdited = computed(() => timeHalf.pending.value ||
        !isEqual(timeValue.value, committed.value?.time ?? null, (a, b) => toMinutes(a) - toMinutes(b)));
    const pending = computed(() => isDateEdited.value || isTimeEdited.value);
    function errorOf(code, part, message) {
        return { code, part, message };
    }
    /** What each input says by itself. */
    const halfErrors = computed(() => [
        ...dateHalf.errors.value
            // The dialog shows the calendar's own errors.
            .filter((error) => error !== dateHalf.calendarError.value)
            .map(({ code, message }) => errorOf(code === 'min' || code === 'max'
            ? 'out-of-range'
            : code, 'date', message)),
        ...timeHalf.errors.value.map(({ code, message }) => errorOf(code, 'time', message)),
    ]);
    /** What the checked date and time say together. */
    const checkedReading = computed(() => {
        const date = dateValue.value;
        const time = timeValue.value;
        if (!date || !isPickerTime(time))
            return null;
        if (isTimeUnavailable(date, time))
            return 'unavailable';
        const current = value.value;
        // An untouched value is a moment already, seconds and occurrence included.
        if (!pending.value && !choice.value && current) {
            return rules.value.includes(current)
                ? { kind: 'moment', value: current }
                : { kind: 'out-of-range' };
        }
        return rules.value.read(date, time);
    });
    const pairError = computed(() => {
        const checked = checkedReading.value;
        const date = dateValue.value;
        // A date without any allowed time has its own error.
        if (!checked || !date || halfErrors.value.length > 0)
            return null;
        if (checked === 'unavailable') {
            return errorOf('unavailable', 'time', messages.value.unavailable);
        }
        if (checked.kind === 'out-of-range') {
            return errorOf('out-of-range', 'time', outOfRangeMessage(date));
        }
        if (checked.kind === 'skipped') {
            const skipped = describeSkippedTime(checked.gap);
            return errorOf('skipped-time', 'time', messages.value.skippedTime(skipped));
        }
        return null;
    });
    const occurrenceTime = computed(() => occurrences.value.length > 0 && readMinutes.value !== null
        ? formatTime(readMinutes.value)
        : '');
    const missingError = computed(() => {
        const hasDate = dateHalf.displayText('single').trim() !== '';
        const hasTime = timeHalf.text.value.trim() !== '';
        if (hasDate !== hasTime) {
            return hasDate
                ? errorOf('incomplete', 'time', messages.value.timeMissing)
                : errorOf('incomplete', 'date', messages.value.dateMissing);
        }
        const time = occurrenceTime.value;
        return time === '' || chosenOccurrence.value
            ? null
            : errorOf('occurrence', 'time', messages.value.occurrenceMissing(time));
    });
    const uncommittedErrors = computed(() => {
        const result = [];
        if (isDateEdited.value) {
            const message = messages.value.dateUncommitted;
            result.push(errorOf('uncommitted', 'date', message));
        }
        if (isTimeEdited.value) {
            const message = messages.value.uncommitted;
            result.push(errorOf('uncommitted', 'time', message));
        }
        return result;
    });
    /** `isRevealed` adds what is hidden until a submit attempt. */
    function collectErrors(isRevealed) {
        if (configurationProblem.value) {
            const message = 'This date and time picker is misconfigured.';
            return [errorOf('configuration', 'both', message)];
        }
        const found = [...halfErrors.value];
        if (pairError.value)
            found.push(pairError.value);
        if (missingError.value && (isRevealed || isMissingShown.value)) {
            found.push(missingError.value);
        }
        // "Confirm this date" helps only when nothing else is wrong.
        if (isRevealed && found.length === 0)
            found.push(...uncommittedErrors.value);
        if (toValue(options.invalid)) {
            const message = messages.value.externalInvalid;
            found.push(errorOf('external-invalid', 'both', message));
        }
        return found;
    }
    const isEmpty = computed(() => value.value === null &&
        dateHalf.displayText('single') === '' &&
        timeHalf.text.value === '');
    const errors = computed(() => {
        const found = collectErrors(isValidationAttempted.value);
        if (isValidationAttempted.value && isRequired.value && isEmpty.value) {
            found.unshift(errorOf('required', 'both', messages.value.required));
        }
        return found;
    });
    // Kept in sync while typing, so that an unfinished pair blocks a native
    // submit before any error is visible.
    const blockingErrors = computed(() => collectErrors(true));
    function validityOf(half) {
        if (isDisabled.value)
            return '';
        return (blockingErrors.value.find(({ part }) => part === half || (part === 'both' && half === 'date'))?.message ?? '');
    }
    // ---------------------------------------------------------------------------
    // Commits
    function clearDrafts() {
        edits.value = NO_EDITS;
        choice.value = null;
        isMissingShown.value = false;
        dateHalf.revertText();
        timeHalf.revertText();
    }
    function setValue(next) {
        const current = value.value;
        const isSame = next && current && isDateTime(current, isZoned)
            ? isSameMinute(next, current)
            : next === current;
        // The same minute keeps the seconds of the current value.
        if (!isSame)
            value.value = next;
        clearDrafts();
    }
    /** The value that the checked halves stand for, or `undefined`. */
    function resolvePair() {
        if (halfErrors.value.length > 0 || pairError.value)
            return undefined;
        if (!dateValue.value && !timeValue.value)
            return null;
        const checked = checkedReading.value;
        if (!checked || checked === 'unavailable')
            return undefined;
        if (checked.kind === 'moment')
            return checked.value;
        return checked.kind === 'repeated'
            ? findChosen(checked.occurrences)
            : undefined;
    }
    /** Commits the halves when they name one moment, without any new error. */
    function commitIfComplete() {
        if (!isEditable.value || configurationProblem.value)
            return false;
        if (dateHalf.isDirty('single') || timeHalf.pending.value)
            return false;
        if (!pending.value && !choice.value) {
            isMissingShown.value = false;
            return true;
        }
        const next = resolvePair();
        if (next === undefined)
            return false;
        setValue(next);
        return true;
    }
    function checkHalf(half) {
        if (half === 'date')
            dateHalf.commitText();
        else
            timeHalf.commitText();
    }
    function commit() {
        if (!isEditable.value)
            return false;
        checkHalf('date');
        checkHalf('time');
        const isCommitted = commitIfComplete();
        if (!isCommitted)
            isMissingShown.value = true;
        return isCommitted;
    }
    function chooseOccurrence(occurrence) {
        if (!isEditable.value)
            return;
        const candidates = occurrences.value;
        const chosen = candidates.find((item) => item.compare(occurrence) === 0);
        if (!chosen)
            return;
        choice.value = { key: choiceKey(candidates), occurrence: chosen };
        checkHalf('date');
        checkHalf('time');
        commitIfComplete();
    }
    function selectCalendarDate(date) {
        dateHalf.selectCalendarDate(date);
        if (!dateHalf.calendarError.value)
            commitIfComplete();
    }
    function selectOption(option) {
        timeHalf.selectOption(option);
        commitIfComplete();
    }
    /** **Escape** restores one half, and leaves the other as it is. */
    function revertHalf(half) {
        const { date, time } = edits.value;
        if (half === 'date') {
            edits.value = time === undefined ? NO_EDITS : { time };
            dateHalf.revertText();
        }
        else {
            edits.value = date === undefined ? NO_EDITS : { date };
            timeHalf.revertText();
        }
        if (!pending.value)
            isMissingShown.value = false;
    }
    function openCalendar() {
        if (!configurationProblem.value)
            dateHalf.openCalendar();
    }
    function close() {
        dateHalf.close();
        timeHalf.close();
    }
    function clear() {
        if (!isEditable.value)
            return;
        if (value.value !== null)
            value.value = null;
        clearDrafts();
        close();
    }
    function applyFormReset() {
        // A controlled parent owns its value, so only the drafts go.
        const isControlled = toValue(options.modelValue) !== undefined;
        if (!isControlled && value.value !== resetValue)
            value.value = resetValue;
        clearDrafts();
        close();
        isValidationAttempted.value = false;
    }
    function markValidationAttempted() {
        isValidationAttempted.value = true;
    }
    function clearValidationAttempted() {
        isValidationAttempted.value = false;
    }
    // A value from the app replaces the edits. The picker's own commits have
    // already cleared them. A new zone alone keeps them.
    watch(draftKey, clearDrafts);
    const shared = {
        isRequired,
        pending,
        commitText: commit,
        markValidationAttempted,
        clearValidationAttempted,
        clear,
        applyFormReset,
    };
    const state = {
        value,
        messages,
        isDisabled,
        isReadonly,
        pending,
        errors,
        occurrences,
        chosenOccurrence,
        chooseOccurrence,
        date: {
            ...dateHalf,
            ...shared,
            isDirty: () => isDateEdited.value,
            validityMessage: () => validityOf('date'),
            selectCalendarDate,
            openCalendar,
            revertText: () => {
                revertHalf('date');
            },
        },
        time: {
            ...timeHalf,
            ...shared,
            validityMessage: computed(() => validityOf('time')),
            selectOption,
            revertText: () => {
                revertHalf('time');
            },
        },
        checkHalf,
        commit,
        markValidationAttempted,
        clearValidationAttempted,
        clear,
        openCalendar,
        openList: timeHalf.openList,
        close,
        applyFormReset,
    };
    return {
        state,
        isTimeEdited,
        occurrenceTime,
        minDate,
        maxDate,
        isDateUnavailable,
    };
}
function isEqual(a, b, compare) {
    return a && b ? compare(a, b) === 0 : a === b;
}
