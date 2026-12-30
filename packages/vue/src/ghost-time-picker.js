export const ghostTimePickerContextKey = Symbol('ghost-time-picker');
/** English defaults. Internal to the package. */
export const defaultTimePickerMessages = {
    trigger: 'Choose a time',
    list: 'Times',
    parse: (example) => `Enter a time like ${example}.`,
    dayPeriod: 'Add AM or PM.',
    outOfRange: (min, max) => {
        if (min === undefined)
            return `Choose a time no later than ${max ?? ''}.`;
        if (max === undefined)
            return `Choose a time no earlier than ${min}.`;
        return `Choose a time from ${min} to ${max}.`;
    },
    step: (minutes, example) => `Choose a time in steps of ${String(minutes)} minutes, like ${example}.`,
    unavailable: 'This time is not available.',
    required: 'Enter a time.',
    externalInvalid: 'Check this time.',
    uncommitted: 'Confirm this time.',
};
