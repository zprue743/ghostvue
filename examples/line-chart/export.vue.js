import { ref, useTemplateRef } from 'vue';
import { GhostLineChart, chartToPng, chartToSvg, } from '@ghostvue/vue';
/*
 * The CSV rules of the data table's export recipe (`data-table/csv-export`),
 * for the two arrays a chart already has. Plain TypeScript, so a test can read
 * the file back without a chart.
 */
/** A spreadsheet would run a label that starts with one of these. */
const guardFormula = (text) => /^[=+\-@\t\r\n＝＋－＠]/.test(text) ? `'${text}` : text;
/** RFC 4180 quoting, only when a field needs it. */
const quoteField = (field) => /[",\r\n]/.test(field) ? `"${field.replaceAll('"', '""')}"` : field;
/** One row per point and one column per series. A missing value stays empty. */
export function chartToCsv(heading, points, series) {
    const columns = series.map((entry) => new Map(entry.values.map(({ pointKey, value }) => [pointKey, value])));
    const rows = [
        [heading, ...series.map((entry) => entry.label)].map(guardFormula),
        ...points.map((point) => [
            guardFormula(point.label),
            // A number is data, so a minus sign stays as it is.
            ...columns.map((values) => {
                const value = values.get(point.key);
                return Number.isFinite(value) ? String(value) : '';
            }),
        ]),
    ];
    return rows.map((row) => `${row.map(quoteField).join(',')}\r\n`).join('');
}
export default {};
const __VLS_export = await (async () => {
    const weeks = Array.from({ length: 8 }, (_, i) => ({
        key: `week-${String(i + 1)}`,
        label: `Week ${String(i + 1)}`,
    }));
    // Week 5 was not counted, so it has no value.
    const values = (numbers) => weeks.flatMap((week, i) => {
        const value = numbers[i];
        return value === undefined ? [] : [{ pointKey: week.key, value }];
    });
    const series = [
        {
            key: 'opened',
            label: 'Opened',
            values: values([34, 41, 38, 52, undefined, 47, 39, 36]),
        },
        {
            key: 'closed',
            label: 'Closed, all teams',
            values: values([28, 36, 40, 44, undefined, 55, 48, 41]),
        },
    ];
    const title = 'Support tickets by week';
    const chart = useTemplateRef('chart');
    const hidden = ref([]);
    const status = ref('');
    function download(file, name) {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(file);
        link.download = name;
        link.click();
        // After the browser has started to read the file.
        setTimeout(() => {
            URL.revokeObjectURL(link.href);
        }, 1000);
        status.value = `Saved ${name}.`;
    }
    async function saveImage(type) {
        if (!chart.value)
            return;
        try {
            download(type === 'png'
                ? await chartToPng(chart.value, { title })
                : new Blob([chartToSvg(chart.value, { title })], {
                    type: 'image/svg+xml',
                }), `tickets.${type}`);
        }
        catch {
            // Nothing is drawn while both series are hidden.
            status.value = 'There is no chart to save. Show a series first.';
        }
    }
    function saveCsv() {
        // The byte order mark tells a spreadsheet that the text is UTF-8.
        const text = `\uFEFF${chartToCsv('Week', weeks, series)}`;
        download(new Blob([text], { type: 'text/csv;charset=utf-8' }), 'tickets.csv');
    }
    const __VLS_ctx = {};
    let __VLS_components;
    let __VLS_intrinsics;
    let __VLS_directives;
    void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
    const __VLS_template = () => {
        void {};
        /** @type {__VLS_StyleScopedClasses['chart-export__actions']} */ ;
        /** @type {__VLS_StyleScopedClasses['chart-export__actions']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "chart-export" },
        });
        /** @type {__VLS_StyleScopedClasses['chart-export']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.figure, __VLS_intrinsics.figure)({
            ...{ class: "line-chart-demo" },
        });
        /** @type {__VLS_StyleScopedClasses['line-chart-demo']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.figcaption, __VLS_intrinsics.figcaption)({
            ...{ class: "line-chart-demo__title" },
        });
        /** @type {__VLS_StyleScopedClasses['line-chart-demo__title']} */ ;
        (__VLS_unwrap(title, {}));
        let __VLS_0;
        /** @ts-ignore @type { | typeof GhostLineChart} */
        GhostLineChart;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ref: "chart", hiddenSeries: (__VLS_unwrap(hidden, {})), label: (__VLS_unwrap(title, {})), points: (__VLS_unwrap(weeks, {})), series: (__VLS_unwrap(series, {})), interactiveLegend: true,
        }));
        const __VLS_2 = __VLS_1({
            ref: "chart",
            hiddenSeries: (__VLS_unwrap(hidden, {})),
            label: (__VLS_unwrap(title, {})),
            points: (__VLS_unwrap(weeks, {})),
            series: (__VLS_unwrap(series, {})),
            interactiveLegend: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "chart-export__actions" },
            role: "group",
            'aria-label': "Save the chart",
        });
        /** @type {__VLS_StyleScopedClasses['chart-export__actions']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (...[$event]) => {
                    void $event;
                    return (saveImage('svg'));
                    // @ts-ignore
                    [title, title, hidden, weeks, series,];
                } },
            type: "button",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (...[$event]) => {
                    void $event;
                    return (saveImage('png'));
                    // @ts-ignore
                    [];
                } },
            type: "button",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (saveCsv) },
            type: "button",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "chart-export__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['chart-export__status']} */ ;
        (__VLS_unwrap(status, {}));
        // @ts-ignore
        [status,];
        return {};
    };
    void [__VLS_template];
    return (await import('vue')).defineComponent({});
})();
