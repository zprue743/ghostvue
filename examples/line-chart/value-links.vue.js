import '@ghostvue/themes/recipes/line-chart.css';
import { GhostLineChart, } from '@ghostvue/vue';
const weeks = [
    {
        key: '2027-W01',
        label: 'Jan 4',
        findings: ['Expired certificate', 'Open storage bucket'],
    },
    {
        key: '2027-W02',
        label: 'Jan 11',
        findings: ['Unused admin account', 'Weak password rule', 'Old web server'],
    },
    { key: '2027-W03', label: 'Jan 18', findings: ['Key in a build log'] },
    {
        key: '2027-W04',
        label: 'Jan 25',
        findings: [
            'Missing rate limit',
            'Debug page in production',
            'Shared account',
            'No backup test',
        ],
    },
];
const points = weeks;
const series = [
    {
        key: 'closed',
        label: 'Closed',
        values: weeks.map(({ key, findings }) => ({
            pointKey: key,
            value: findings.length,
        })),
    },
];
const weekId = (key) => `findings-${key}`;
// The links in the table and a press in the plot go to the same address.
const weekHref = (key) => `#${weekId(key)}`;
function open(key) {
    window.location.hash = weekHref(key);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ...{ class: "ghost-themed-scope closed-findings" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    /** @type {__VLS_StyleScopedClasses['closed-findings']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        ...{ class: "closed-findings__title" },
    });
    /** @type {__VLS_StyleScopedClasses['closed-findings__title']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostLineChart} */
    GhostLineChart;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onActivate': {} }, label: "Findings closed by week", points: (__VLS_unwrap(points, {})), series: (__VLS_unwrap(series, {})), activatable: true, defaultValuesTableOpen: true, getValueHref: (({ pointKey }) => __VLS_unwrap(weekHref, {})(pointKey)), xLabel: "Week", yLabel: "Findings",
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onActivate': {} },
        label: "Findings closed by week",
        points: (__VLS_unwrap(points, {})),
        series: (__VLS_unwrap(series, {})),
        activatable: true,
        defaultValuesTableOpen: true,
        getValueHref: (({ pointKey }) => __VLS_unwrap(weekHref, {})(pointKey)),
        xLabel: "Week",
        yLabel: "Findings",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.activate} */
        onActivate: (({ pointKey }) => open(pointKey)),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "closed-findings__weeks" },
    });
    /** @type {__VLS_StyleScopedClasses['closed-findings__weeks']} */ ;
    const __VLS_7 = __VLS_tryAsConstant((__VLS_unwrap(weeks, {})));
    for (const [week] of __VLS_vFor(__VLS_nonNull(__VLS_7))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            id: (__VLS_unwrap(weekId, {})(week.key)),
            key: (week.key),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
        (week.label);
        __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({});
        const __VLS_8 = __VLS_tryAsConstant((week.findings));
        for (const [finding] of __VLS_vFor(__VLS_nonNull(__VLS_8))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (finding),
            });
            (finding);
            // @ts-ignore
            [points, series, weekHref, weeks, weekId,];
        }
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
