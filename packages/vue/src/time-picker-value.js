/**
 * Bounds, steps and list times of GhostTimePicker. Not exported from the
 * barrel.
 */
import { Time } from '@internationalized/date';
import { MINUTES_PER_DAY } from './time-picker-text';
const DEFAULT_LIST_STEP = 30;
const MIN_LIST_STEP = 5;
const MAX_STEP = 720;
/** Rejects date-times, `Date` and strings that arrive from untyped callers. */
export function isPickerTime(value) {
    return value instanceof Time;
}
export function toMinutes(time) {
    return time.hour * 60 + time.minute;
}
export function fromMinutes(minutes) {
    return new Time(Math.floor(minutes / 60), minutes % 60);
}
/** `HH:mm`, or `HH:mm:ss` with seconds, as a native time input submits. */
export function toIsoTime(time) {
    const parts = [time.hour, time.minute];
    if (time.second > 0)
        parts.push(time.second);
    return parts.map((part) => String(part).padStart(2, '0')).join(':');
}
/** The times a picker allows, apart from single unavailable ones. */
export class TimeRange {
    min;
    max;
    step;
    /** Where steps and the list start. */
    start;
    constructor(min, max, step) {
        this.min = min;
        this.max = max;
        this.step = step;
        // The first whole minute, for a bound with seconds.
        this.start = min ? Math.ceil(toMinutes(min) + min.second / 60) : 0;
    }
    get runsThroughMidnight() {
        return Boolean(this.min && this.max && this.max.compare(this.min) < 0);
    }
    /** Orders times as the list does. A time after midnight follows its evening. */
    position(minutes) {
        return this.runsThroughMidnight && minutes < this.start
            ? minutes + MINUTES_PER_DAY
            : minutes;
    }
    includes(time) {
        const isAfterStart = !this.min || time.compare(this.min) >= 0;
        const isBeforeEnd = !this.max || time.compare(this.max) <= 0;
        return this.runsThroughMidnight
            ? isAfterStart || isBeforeEnd
            : isAfterStart && isBeforeEnd;
    }
    isOnStep(minutes) {
        return (this.position(minutes) - this.start) % this.step === 0;
    }
    /** The first allowed time from `minutes` on, for an error's example. */
    nextOnStep(minutes) {
        for (let offset = 0; offset < MINUTES_PER_DAY; offset += 1) {
            const candidate = (minutes + offset) % MINUTES_PER_DAY;
            if (this.isOnStep(candidate) && this.includes(fromMinutes(candidate))) {
                return candidate;
            }
        }
        return minutes;
    }
    /** Times of the list, in order. */
    list(listStep) {
        const wanted = Number.isFinite(listStep) ? listStep : DEFAULT_LIST_STEP;
        const every = Math.ceil(Math.max(wanted, MIN_LIST_STEP) / this.step) * this.step;
        const end = this.max
            ? this.position(toMinutes(this.max))
            : MINUTES_PER_DAY - 1;
        const times = [];
        for (let position = this.start; position <= end; position += every) {
            times.push(position % MINUTES_PER_DAY);
        }
        return times;
    }
}
/** What an untyped caller got wrong, or `null`. */
export function findConfigurationProblem(options) {
    const { step } = options;
    if (!Number.isInteger(step) || Number(step) < 1 || Number(step) > MAX_STEP) {
        return `step is ${String(step)} and must be a whole number from 1 to ${String(MAX_STEP)}`;
    }
    for (const key of ['minValue', 'maxValue']) {
        if (options[key] !== undefined && !isPickerTime(options[key])) {
            return `${key} is not a Time`;
        }
    }
    if (options.value !== null && !isPickerTime(options.value)) {
        return 'the value is not a Time or null';
    }
    return null;
}
/** ID of a list option, for `aria-activedescendant`. */
export function timePickerOptionId(contentId, option) {
    return `${contentId}-${String(toMinutes(option.time))}`;
}
