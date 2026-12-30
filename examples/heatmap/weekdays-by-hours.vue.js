import '@ghostvue/themes/recipes/heatmap.css';
import { GhostHeatmap, } from '@ghostvue/vue';
const hours = Array.from({ length: 24 }, (_, hour) => ({
    key: String(hour),
    label: `${String(hour).padStart(2, '0')}:00`,
}));
/** Requests in each hour of the day, from 00:00. */
const day = (key, label, requests) => ({
    key,
    label,
    // The dash is an hour that nobody measured, which is not the same as 0.
    values: requests.split(' ').flatMap((value, hour) => {
        return value === '-'
            ? []
            : [{ pointKey: String(hour), value: Number(value) }];
    }),
});
const weekdays = [
    day('mon', 'Monday', '9 6 4 3 5 12 38 96 184 251 288 296 262 270 301 287 243 176 118 84 61 42 27 15'),
    day('tue', 'Tuesday', '11 7 - - 6 14 41 104 192 263 297 310 271 284 306 291 250 181 121 88 63 45 29 17'),
    day('wed', 'Wednesday', '10 6 5 4 6 13 40 101 188 257 291 302 266 279 304 288 247 178 119 86 62 44 28 16'),
    day('thu', 'Thursday', '12 8 5 4 7 15 42 103 190 259 294 305 268 281 303 285 241 174 116 85 64 46 30 18'),
    day('fri', 'Friday', '13 8 6 4 6 13 37 92 171 232 259 263 224 229 238 207 158 109 78 60 49 40 31 24'),
    day('sat', 'Saturday', '19 13 9 6 5 6 11 22 38 55 68 74 71 66 63 59 54 50 47 45 41 36 29 22'),
    day('sun', 'Sunday', '17 12 8 5 4 0 8 16 29 44 57 63 61 58 56 55 57 60 62 58 47 33 21 13'),
];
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
        label: "Requests by weekday and hour", points: (__VLS_unwrap(hours, {})), series: (__VLS_unwrap(weekdays, {})), seriesLabel: "Weekday",
    }));
    const __VLS_2 = __VLS_1({
        label: "Requests by weekday and hour",
        points: (__VLS_unwrap(hours, {})),
        series: (__VLS_unwrap(weekdays, {})),
        seriesLabel: "Weekday",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    // @ts-ignore
    [hours, weekdays,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
