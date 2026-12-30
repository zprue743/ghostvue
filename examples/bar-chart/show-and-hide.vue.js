import { ref } from 'vue';
import { GhostBarChart, } from '@ghostvue/vue';
/*
 * Hours by kind of work. A legend button takes its series out of the bars, the
 * totals and the table, and the scale fits what is left.
 */
const teams = ['Platform', 'Design', 'Mobile', 'Billing'].map((label) => ({ key: label.toLowerCase(), label }));
function work(key, label, hours) {
    return {
        key,
        label,
        values: teams.map((team, i) => ({
            pointKey: team.key,
            value: hours[i] ?? 0,
        })),
    };
}
const kinds = [
    work('planned', 'Planned', [96, 64, 88, 52]),
    work('support', 'Support', [22, 6, 14, 31]),
    work('meetings', 'Meetings', [18, 24, 16, 12]),
];
const orientation = ref('vertical');
const hidden = ref([]);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['show-and-hide-orientation']} */ ;
    /** @type {__VLS_StyleScopedClasses['show-and-hide-orientation']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.figure, __VLS_intrinsics.figure)({
        ...{ class: "bar-chart-demo" },
    });
    /** @type {__VLS_StyleScopedClasses['bar-chart-demo']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.figcaption, __VLS_intrinsics.figcaption)({
        ...{ class: "bar-chart-demo__title" },
    });
    /** @type {__VLS_StyleScopedClasses['bar-chart-demo__title']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "show-and-hide-orientation" },
    });
    /** @type {__VLS_StyleScopedClasses['show-and-hide-orientation']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.select, __VLS_intrinsics.select)({
        value: (__VLS_unwrap(orientation, {})),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.option, __VLS_intrinsics.option)({
        value: "vertical",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.option, __VLS_intrinsics.option)({
        value: "horizontal",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostBarChart} */
    GhostBarChart;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        hiddenSeries: (__VLS_unwrap(hidden, {})), label: "Hours by kind of work, last month", points: (__VLS_unwrap(teams, {})), series: (__VLS_unwrap(kinds, {})), orientation: (__VLS_unwrap(orientation, {})), interactiveLegend: true,
    }));
    const __VLS_2 = __VLS_1({
        hiddenSeries: (__VLS_unwrap(hidden, {})),
        label: "Hours by kind of work, last month",
        points: (__VLS_unwrap(teams, {})),
        series: (__VLS_unwrap(kinds, {})),
        orientation: (__VLS_unwrap(orientation, {})),
        interactiveLegend: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    // @ts-ignore
    [orientation, orientation, hidden, teams, kinds,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
