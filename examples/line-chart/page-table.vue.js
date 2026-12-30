import '@ghostvue/themes/recipes/line-chart.css';
import { GhostDataTable, GhostDataTablePreset, defineDataTableColumns, } from '@ghostvue/themes';
import { GhostLineChart, } from '@ghostvue/vue';
const weeks = [
    { start: '2027-01-04', opened: 14, closed: 9, open: 47 },
    { start: '2027-01-11', opened: 11, closed: 12, open: 46 },
    { start: '2027-01-18', opened: 17, closed: 10, open: 53 },
    { start: '2027-01-25', opened: 9, closed: 16, open: 46 },
    { start: '2027-02-01', opened: 8, closed: 19, open: 35 },
    { start: '2027-02-08', opened: 12, closed: 15, open: 32 },
    { start: '2027-02-15', opened: 6, closed: 13, open: 25 },
    { start: '2027-02-22', opened: 7, closed: 11, open: 21 },
];
const dayName = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
});
const weekName = (start) => dayName.format(new Date(start));
const points = weeks.map(({ start }) => ({
    key: start,
    label: weekName(start),
}));
const series = [
    { key: 'opened', label: 'Opened', values: valuesOf('opened') },
    { key: 'closed', label: 'Closed', values: valuesOf('closed') },
];
function valuesOf(measure) {
    return weeks.map((week) => ({ pointKey: week.start, value: week[measure] }));
}
const helper = defineDataTableColumns();
const columns = [
    helper.accessorKey('start', { header: 'Week' }),
    helper.accessorKey('opened', { header: 'Opened' }),
    helper.accessorKey('closed', { header: 'Closed' }),
    helper.accessorKey('open', { header: 'Still open' }),
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['findings-report__title']} */ ;
    /** @type {__VLS_StyleScopedClasses['findings-report__note']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ...{ class: "ghost-themed-scope findings-report" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    /** @type {__VLS_StyleScopedClasses['findings-report']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        ...{ class: "findings-report__title" },
    });
    /** @type {__VLS_StyleScopedClasses['findings-report__title']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "findings-report__note" },
    });
    /** @type {__VLS_StyleScopedClasses['findings-report__note']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostLineChart} */
    GhostLineChart;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        label: "Findings by week", points: (__VLS_unwrap(points, {})), series: (__VLS_unwrap(series, {})), valuesTable: "none", xLabel: "Week", yLabel: "Findings",
    }));
    const __VLS_2 = __VLS_1({
        label: "Findings by week",
        points: (__VLS_unwrap(points, {})),
        series: (__VLS_unwrap(series, {})),
        valuesTable: "none",
        xLabel: "Week",
        yLabel: "Findings",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    /** @ts-ignore @type { | typeof GhostDataTable | typeof GhostDataTable} */
    GhostDataTable;
    // @ts-ignore
    const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new __VLS_5({
        // @ts-ignore
        data: (__VLS_unwrap(weeks, {})), columns: (__VLS_unwrap(columns, {})), getRowId: ((week) => week.start), variant: "card", size: "sm", 'aria-label': "Findings by week",
    }));
    const __VLS_7 = __VLS_6({
        data: (__VLS_unwrap(weeks, {})),
        columns: (__VLS_unwrap(columns, {})),
        getRowId: ((week) => week.start),
        variant: "card",
        size: "sm",
        'aria-label': "Findings by week",
    }, ...__VLS_functionalComponentArgsRest(__VLS_6));
    var __VLS_8;
    const { default: __VLS_10 } = __VLS_nonNull(__VLS_8.slots);
    let __VLS_11;
    /** @ts-ignore @type { | typeof GhostDataTablePreset | typeof GhostDataTablePreset} */
    GhostDataTablePreset;
    // @ts-ignore
    const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
        // @ts-ignore
        columns: (__VLS_unwrap(columns, {})), showGlobalFilter: (false), containHorizontal: true, scrollLabel: "Findings by week table",
    }));
    const __VLS_13 = __VLS_12({
        columns: (__VLS_unwrap(columns, {})),
        showGlobalFilter: (false),
        containHorizontal: true,
        scrollLabel: "Findings by week table",
    }, ...__VLS_functionalComponentArgsRest(__VLS_12));
    var __VLS_14;
    const { default: __VLS_16 } = __VLS_nonNull(__VLS_14.slots);
    {
        const { start: __VLS_17 } = __VLS_nonNull(__VLS_14.slots);
        const [{ value }] = __VLS_vSlot(__VLS_nonNull(__VLS_17));
        (__VLS_unwrap(weekName, {})(value));
        // @ts-ignore
        [points, series, weeks, columns, columns, weekName,];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
