export const ghostCalendarContextKey = Symbol('ghostCalendarContext');
function componentHostElement(host) {
    return host.$el instanceof HTMLElement ? host.$el : null;
}
export function resolveCalendarHtmlElement(host) {
    if (host instanceof HTMLElement) {
        return host;
    }
    if (typeof host === 'object' &&
        host !== null &&
        '$el' in host &&
        typeof host === 'object') {
        return componentHostElement(host);
    }
    return null;
}
export function isCalendarRangeValue(value) {
    return (value !== undefined &&
        typeof value === 'object' &&
        'start' in value &&
        'end' in value);
}
export function calendarDurationMonths(count) {
    return { months: count };
}
export function calendarDurationYears(count) {
    return { years: count };
}
