import { isIsoCalendarDate } from './query-builder-match.js';
/*
 * Relative dates (docs/components/query-builder-spec.md §Relative dates).
 * Part of the framework-neutral expression model, like the matcher: a server
 * that imports only `resolveQueryPeriod` ships no Vue and no date library.
 */
/** Every period with its English text, in the order the builder offers them. */
export const QUERY_PERIODS = {
    today: 'today',
    yesterday: 'yesterday',
    tomorrow: 'tomorrow',
    last7Days: 'the last 7 days',
    last30Days: 'the last 30 days',
    next7Days: 'the next 7 days',
    next30Days: 'the next 30 days',
    lastWeek: 'last week',
    thisWeek: 'this week',
    nextWeek: 'next week',
    lastMonth: 'last month',
    thisMonth: 'this month',
    nextMonth: 'next month',
    lastQuarter: 'last quarter',
    thisQuarter: 'this quarter',
    lastYear: 'last year',
    thisYear: 'this year',
};
export function isQueryPeriod(value) {
    return typeof value === 'string' && Object.hasOwn(QUERY_PERIODS, value);
}
/**
 * The first and last calendar date of a period, both included. Pass it to
 * `matchQueryExpression` as `resolvePeriod`, or use it to translate a
 * `during` rule for a server.
 *
 * - `today` is the app's to decide, as `'YYYY-MM-DD'`: it depends on a time
 *   zone that this function cannot know. Use one value for a whole run, so
 *   that every record is compared with the same day.
 * - `weekStartsOn` is the first day of the week, from `0` (Sunday) to `6`.
 *   Default `1` (Monday). It is not read from a locale, so a browser and a
 *   server agree.
 * - The last and next 7 or 30 days include today.
 *
 * @throws RangeError for an unknown period, a `today` that is not a calendar
 * date, or a `weekStartsOn` outside `0` to `6`.
 */
export function resolveQueryPeriod(period, options) {
    const { today, weekStartsOn = 1 } = options;
    if (!isIsoCalendarDate(today))
        throw new RangeError(`today "${today}" is not a YYYY-MM-DD calendar date`);
    if (![0, 1, 2, 3, 4, 5, 6].includes(weekStartsOn))
        throw new RangeError(`weekStartsOn ${String(weekStartsOn)} is not 0 to 6`);
    const year = Number(today.slice(0, 4));
    const month = Number(today.slice(5, 7)) - 1;
    const day = Number(today.slice(8));
    // UTC throughout, so the host's time zone and clock changes play no part.
    // `setUTCFullYear` carries overflow (day 0 is the last of the month before)
    // and, unlike `Date.UTC`, does not read years 0 to 99 as 1900 to 1999.
    const date = (monthIndex, dayOfMonth) => {
        const result = new Date(0);
        result.setUTCFullYear(year, monthIndex, dayOfMonth);
        return result.toISOString().slice(0, 10);
    };
    const days = (first, last) => ({
        start: date(month, day + first),
        end: date(month, day + last),
    });
    const months = (first, count) => ({
        start: date(first, 1),
        end: date(first + count, 0),
    });
    const week = (offset) => {
        const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();
        const first = offset * 7 - ((weekday - weekStartsOn + 7) % 7);
        return days(first, first + 6);
    };
    const quarter = month - (month % 3);
    switch (period) {
        case 'today':
            return days(0, 0);
        case 'yesterday':
            return days(-1, -1);
        case 'tomorrow':
            return days(1, 1);
        case 'last7Days':
            return days(-6, 0);
        case 'last30Days':
            return days(-29, 0);
        case 'next7Days':
            return days(0, 6);
        case 'next30Days':
            return days(0, 29);
        case 'lastWeek':
            return week(-1);
        case 'thisWeek':
            return week(0);
        case 'nextWeek':
            return week(1);
        case 'lastMonth':
            return months(month - 1, 1);
        case 'thisMonth':
            return months(month, 1);
        case 'nextMonth':
            return months(month + 1, 1);
        case 'lastQuarter':
            return months(quarter - 3, 3);
        case 'thisQuarter':
            return months(quarter, 3);
        case 'lastYear':
            return months(-12, 12);
        case 'thisYear':
            return months(0, 12);
        default:
            // Only an untyped caller gets here. The check is not made with
            // `QUERY_PERIODS`, which would put its texts in a server bundle.
            throw new RangeError(`"${String(period)}" is not a query period`);
    }
}
