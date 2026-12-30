import '@ghostvue/themes/recipes/bullet-chart.css';
import { GhostBulletChart } from '@ghostvue/vue';
/*
 * The same `max` makes the bars comparable. The text above each bar has the
 * numbers, so `details="hidden"` keeps the charts' tables for assistive
 * technology only.
 */
const teams = [
    { name: 'Support', closed: 52, goal: 45 },
    { name: 'Platform', closed: 31, goal: 40 },
    { name: 'Design', closed: 12, goal: 12 },
];
const max = Math.max(...teams.flatMap(({ closed, goal }) => [closed, goal]));
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "bullet-chart-list ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['bullet-chart-list']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(teams, {})));
    for (const [team] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (team.name),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            'aria-hidden': "true",
        });
        (team.name);
        (team.closed);
        (team.goal);
        let __VLS_1;
        /** @ts-ignore @type { | typeof GhostBulletChart} */
        GhostBulletChart;
        // @ts-ignore
        const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
            // @ts-ignore
            details: "hidden", label: (`${team.name}, closed this month`), segments: ([{ key: 'closed', label: 'Closed', value: team.closed }]), target: ({ label: 'Goal', value: team.goal }), max: (__VLS_unwrap(max, {})),
        }));
        const __VLS_3 = __VLS_2({
            details: "hidden",
            label: (`${team.name}, closed this month`),
            segments: ([{ key: 'closed', label: 'Closed', value: team.closed }]),
            target: ({ label: 'Goal', value: team.goal }),
            max: (__VLS_unwrap(max, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_2));
        // @ts-ignore
        [teams, max,];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
