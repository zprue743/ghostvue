import '@ghostvue/themes/recipes/heatmap.css';
import { GhostHeatmap, } from '@ghostvue/vue';
const DAY = 24 * 60 * 60 * 1000;
const firstMonday = Date.UTC(2024, 0, 1);
const yearEnd = Date.UTC(2025, 0, 1);
const weeks = Array.from({ length: 53 }, (_, index) => ({
    key: String(index),
    label: String(index + 1),
    starts: firstMonday + index * 7 * DAY,
}));
/** Sample deployments. The week from April 8 was not recorded. */
function deployments(week, weekday) {
    if (week === 14 || weeks[week] === undefined)
        return undefined;
    if (firstMonday + (week * 7 + weekday) * DAY >= yearEnd)
        return undefined;
    if (weekday > 4)
        return week % 9 === 4 ? 1 : 0;
    const busier = Math.floor(week / 13);
    return ((week * 5 + weekday * 3) % 7) + busier;
}
const weekdays = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
].map((label, weekday) => ({
    key: label,
    label,
    values: weeks.flatMap(({ key }, week) => {
        const value = deployments(week, weekday);
        return value === undefined ? [] : [{ pointKey: key, value }];
    }),
}));
const date = new Intl.DateTimeFormat('en-US', {
    dateStyle: 'full',
    timeZone: 'UTC',
});
const messages = {
    cellName: ({ seriesIndex, pointIndex }, text) => `${date.format(firstMonday + (pointIndex * 7 + seriesIndex) * DAY)}: ${text}`,
};
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "chart-page ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['chart-page']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostHeatmap} */
    GhostHeatmap;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        label: "Deployments on each day of 2024", points: (__VLS_unwrap(weeks, {})), series: (__VLS_unwrap(weekdays, {})), seriesLabel: "Week", showValues: (false), messages: (__VLS_unwrap(messages, {})),
    }));
    const __VLS_2 = __VLS_1({
        label: "Deployments on each day of 2024",
        points: (__VLS_unwrap(weeks, {})),
        series: (__VLS_unwrap(weekdays, {})),
        seriesLabel: "Week",
        showValues: (false),
        messages: (__VLS_unwrap(messages, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    // @ts-ignore
    [weeks, weekdays, messages,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
