export const ghostDateTimePickerContextKey = Symbol('ghost-date-time-picker');
/**
 * English defaults beside those of the time picker. Merged on use: a spread at
 * the top level counts as a side effect, which keeps the text in every bundle.
 */
export const dateTimePickerMessageDefaults = {
    required: 'Enter a date and time.',
    externalInvalid: 'Check this date and time.',
    dateFormatHint: 'YYYY-MM-DD',
    dateParse: (formatHint) => `Enter a valid date (${formatHint}).`,
    dateOutOfRange: (min, max) => {
        if (min === undefined)
            return `Choose a date on or before ${max ?? ''}.`;
        if (max === undefined)
            return `Choose a date on or after ${min}.`;
        return `Choose a date from ${min} to ${max}.`;
    },
    dateUnavailable: 'This date is not available.',
    dateUncommitted: 'Confirm this date.',
    dateMissing: 'Enter a date.',
    timeMissing: 'Enter a time.',
    skippedTime: ({ time, date, zone, from, to }) => `${time} does not occur on ${date} in ${zone}. Clocks go forward from ${from} to ${to}. Choose a time before ${from} or from ${to}.`,
    occurrence: (time) => `Which ${time}?`,
    occurrenceOption: ({ which, time, offset }) => `${which === 'first' ? 'First' : 'Second'} ${time} (${offset})`,
    occurrenceMissing: (time) => `Choose which ${time}.`,
};
