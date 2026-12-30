const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
/**
 * Whether `text` is a valid ISO calendar date `'YYYY-MM-DD'` (year 0001 or
 * later, a real day of that month).
 */
export function isIsoCalendarDate(text) {
    const match = ISO_DATE_RE.exec(text);
    if (!match)
        return false;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (year < 1 || month < 1 || month > 12 || day < 1)
        return false;
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    const daysInMonth = month === 2 ? (leap ? 29 : 28) : [4, 6, 9, 11].includes(month) ? 30 : 31;
    return day <= daysInMonth;
}
const defaultCompareText = (recordText, ruleText, operator) => {
    const left = recordText.toLowerCase();
    const right = ruleText.toLowerCase();
    if (operator === 'equals')
        return left === right;
    if (operator === 'contains')
        return left.includes(right);
    return left.startsWith(right);
};
function isFiniteNumber(value) {
    return typeof value === 'number' && Number.isFinite(value);
}
function isDate(value) {
    return typeof value === 'string' && isIsoCalendarDate(value);
}
function isRecordObject(value) {
    return typeof value === 'object' && value !== null;
}
function matchGroup(group, context) {
    const matches = (child) => child.kind === 'group'
        ? matchGroup(child, context)
        : matchRule(child, context);
    // `every` already returns true for no children; the explicit length check
    // keeps an empty OR root matching every record, as the semantics require.
    const matched = group.children.length === 0 ||
        (group.combinator === 'and'
            ? group.children.every(matches)
            : group.children.some(matches));
    return group.not ? !matched : matched;
}
/*
 * Every value comparison first checks the record value's type for the
 * operator. A missing value and a present value of the wrong type (an array,
 * a date-time string, a number under a text operator) both match nothing,
 * including the negative operators, so local results agree with a typed
 * server column where such a row could not exist.
 */
function matchRule(rule, { read, compareText, resolvePeriod }) {
    const actual = read(rule.field);
    const missing = actual === undefined || actual === null;
    const expected = rule.value;
    switch (rule.operator) {
        case 'isMissing':
            return missing;
        case 'isPresent':
            return !missing;
        case 'isEmpty':
            return actual === '';
        case 'isNotEmpty':
            return typeof actual === 'string' && actual !== '';
        case 'is':
            // Choice values are strings and boolean values are booleans; the rule
            // value's type says which field type the rule belongs to.
            return ((typeof expected === 'boolean' || typeof expected === 'string') &&
                typeof actual === typeof expected &&
                actual === expected);
        case 'isNot':
            return typeof actual === 'string' && actual !== expected;
        case 'isAnyOf':
        case 'isNoneOf': {
            if (typeof actual !== 'string' || !Array.isArray(expected))
                return false;
            const found = expected.includes(actual);
            return rule.operator === 'isAnyOf' ? found : !found;
        }
        case 'includesAny':
        case 'includesAll':
        case 'includesNone': {
            if (!Array.isArray(expected) ||
                !Array.isArray(actual) ||
                !actual.every((item) => typeof item === 'string')) {
                return false;
            }
            const has = (choice) => actual.some((item) => item === choice);
            if (rule.operator === 'includesAll')
                return expected.every(has);
            return expected.some(has) === (rule.operator === 'includesAny');
        }
        case 'equals':
        case 'notEquals': {
            const positive = rule.operator === 'equals';
            if (typeof expected === 'number') {
                if (!isFiniteNumber(actual))
                    return false;
                return positive ? actual === expected : actual !== expected;
            }
            return textMatch(actual, expected, 'equals', positive, compareText);
        }
        case 'contains':
            return textMatch(actual, expected, 'contains', true, compareText);
        case 'notContains':
            return textMatch(actual, expected, 'contains', false, compareText);
        case 'startsWith':
            return textMatch(actual, expected, 'startsWith', true, compareText);
        case 'lessThan':
            return (isFiniteNumber(actual) && isFiniteNumber(expected) && actual < expected);
        case 'lessThanOrEqual':
            return (isFiniteNumber(actual) && isFiniteNumber(expected) && actual <= expected);
        case 'greaterThan':
            return (isFiniteNumber(actual) && isFiniteNumber(expected) && actual > expected);
        case 'greaterThanOrEqual':
            return (isFiniteNumber(actual) && isFiniteNumber(expected) && actual >= expected);
        // Valid `YYYY-MM-DD` strings with a four-digit year order the same way
        // as the calendar dates they name, so string comparison is date order.
        case 'on':
            return isDate(actual) && actual === expected;
        case 'before':
            return isDate(actual) && typeof expected === 'string' && actual < expected;
        case 'after':
            return isDate(actual) && typeof expected === 'string' && actual > expected;
        case 'between':
            return matchBetween(actual, expected);
        case 'during':
            // Matching nothing would hide the missing option, and turn into every
            // record under NOT.
            if (!resolvePeriod) {
                throw new TypeError('matchQueryExpression needs the resolvePeriod option to match a "during" rule');
            }
            // Trusted like every value here; `resolveQueryPeriod` throws for any
            // other string.
            return matchBetween(actual, resolvePeriod(expected));
        default:
            // Input is trusted (see the TSDoc); an operator outside the model
            // matches nothing rather than throwing mid-filter.
            return false;
    }
}
function textMatch(actual, expected, operator, positive, compareText) {
    if (typeof actual !== 'string' || typeof expected !== 'string')
        return false;
    // The negative operators are derived here, never passed to `compareText`,
    // so a custom comparison cannot make `notEquals` disagree with `equals`.
    const matched = compareText(actual, expected, operator);
    return positive ? matched : !matched;
}
/** Both `between` forms include both ends. */
function matchBetween(actual, range) {
    if (!isRecordObject(range))
        return false;
    const { start, end, min, max } = range;
    if (typeof start === 'string' && typeof end === 'string') {
        return isDate(actual) && actual >= start && actual <= end;
    }
    if (isFiniteNumber(min) && isFiniteNumber(max)) {
        return isFiniteNumber(actual) && actual >= min && actual <= max;
    }
    return false;
}
/*
 * Own properties only: `Object.hasOwn` keeps a field id such as `constructor`
 * or `toString` from reading the prototype. `Reflect.get` (not the property
 * descriptor) still runs getters and is tracked by Vue's reactive proxies, so
 * a `computed` that filters reactive records updates when a value changes.
 *
 * `Reflect.has` comes first because `Object.hasOwn` goes through the
 * `getOwnPropertyDescriptor` trap, which Vue does not track. Its `has` trap
 * is tracked, so a field that is absent (never set, or deleted) still
 * re-runs the filter when it is added. A plain object pays one extra lookup.
 */
function readOwnValue(record, fieldId) {
    return Reflect.has(record, fieldId) && Object.hasOwn(record, fieldId)
        ? Reflect.get(record, fieldId)
        : undefined;
}
/**
 * Whether one record matches an expression under the query builder's
 * reference semantics. Pure and synchronous; it never mutates the expression
 * or the record. Filter a list with
 * `records.filter((record) => matchQueryExpression(applied, record))`.
 *
 * - `null` matches every record, so the builder's `applied` value can be
 *   passed before the first Apply. An empty root matches every record
 *   whatever its combinator; NOT on a group is the exact complement.
 * - A missing value (`undefined` or `null`) matches only `isMissing`. It
 *   matches no value comparison, including `isNot`, `isNoneOf`, `notEquals`
 *   and `notContains`.
 * - A present value of the wrong type for the operator also matches no value
 *   comparison, including the negative ones: choice operators need a string
 *   (an array is wrong-typed), `includesAny`, `includesAll` and
 *   `includesNone` an array of strings, boolean `is` a boolean, number
 *   operators a finite number, and date operators a valid `'YYYY-MM-DD'`
 *   string (a date-time string or an impossible date is wrong-typed; convert
 *   other shapes in `getValue`). An empty array is a present value.
 * - `during` needs `resolvePeriod`, which gives the dates of a period for the
 *   day the app calls today. Without it, reaching such a rule throws a
 *   `TypeError`.
 * - Text operators need a string. `compareText` decides `equals`, `contains`
 *   and `startsWith` (default: case-insensitive with `toLowerCase()`, no
 *   trimming); `notEquals` and `notContains` are their complement.
 * - The expression is trusted: pass the builder's `applied` value, an `apply`
 *   payload or a `valid` result of `validateQueryExpression`. It is not
 *   validated here; run untrusted input through `validateQueryExpression`
 *   first.
 */
export function matchQueryExpression(expression, record, options) {
    if (expression === null)
        return true;
    const getValue = options?.getValue;
    const read = getValue
        ? (fieldId) => getValue(record, fieldId)
        : (fieldId) => readOwnValue(record, fieldId);
    return matchGroup(expression.root, {
        read,
        compareText: options?.compareText ?? defaultCompareText,
        resolvePeriod: options?.resolvePeriod,
    });
}
