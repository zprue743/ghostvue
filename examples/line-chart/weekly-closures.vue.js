import '@ghostvue/themes/recipes/layout.css';
import { computed, nextTick, ref, shallowRef, useId } from 'vue';
import { GhostBadge, GhostCard } from '@ghostvue/themes';
import { GhostButton, GhostDataTable, GhostDataTablePreset, GhostInlineAlert, GhostLineChart, defineDataTableColumns, } from '@ghostvue/vue';
// ---- Data -------------------------------------------------------------------
const dayFormat = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
});
const DAY = 24 * 60 * 60 * 1000;
const firstMonday = Date.UTC(2027, 0, 4);
// The 52 ISO weeks of 2027, labeled with their Monday-to-Sunday dates.
const weeks = Array.from({ length: 52 }, (_, i) => {
    const start = firstMonday + i * 7 * DAY;
    return {
        key: `2027-W${String(i + 1).padStart(2, '0')}`,
        label: `Week ${String(i + 1)}`,
        description: `${dayFormat.format(start)} to ${dayFormat.format(start + 6 * DAY)}`,
    };
});
const teams = [
    { key: 'platform', label: 'Platform' },
    { key: 'design', label: 'Design' },
];
// Closed bugs per team and week. Platform closed nothing on record in week 3
// (no entry, so the chart shows a gap); weeks 5 and 6 tie.
const firstWeeks = {
    platform: [4, 5, undefined, 6, 3, 0],
    design: [2, 1, 3, 0, 3, 0],
};
function bugCount(team, week) {
    const fixed = firstWeeks[team];
    if (week <= fixed.length)
        return fixed[week - 1];
    return team === 'platform' ? (week * 7) % 15 : (week * 11 + 3) % 15;
}
const titles = [
    'Fix login redirect loop',
    'Login form loses focus',
    'Crash when exporting reports',
    'Stale cache after deploy',
    'Login button misaligned on mobile',
    'Timezone shift in due dates',
];
function seedIssues() {
    const issues = [];
    let next = 2000;
    for (const team of teams) {
        weeks.forEach((week, i) => {
            const count = bugCount(team.key, i + 1);
            if (count === undefined)
                return;
            for (let n = 0; n < count; n++) {
                // Platform's week 4 bugs are GV-1041 to GV-1046.
                const id = team.key === 'platform' && i === 3
                    ? `GV-${String(1041 + n)}`
                    : `GV-${String(next++)}`;
                issues.push({
                    id,
                    team: team.key,
                    closedWeek: week.key,
                    labels: ['bug'],
                    title: titles[n % titles.length] ?? 'Untitled',
                });
            }
            // One feature per team and week, so the filter changes the chart.
            issues.push({
                id: `GV-${String(next++)}`,
                team: team.key,
                closedWeek: week.key,
                labels: ['feature'],
                title: 'Ship requested improvement',
            });
        });
    }
    return issues;
}
// The issue source. The chart's counts are a snapshot of it; it can change
// after charting, as when GV-1047 closes below.
const source = shallowRef(seedIssues());
const filter = ref('bug');
const filterLabels = { bug: 'Bugs', feature: 'Features' };
function chartSeries(issues, label) {
    return teams.map((team) => {
        const counts = new Map();
        for (const issue of issues) {
            if (issue.team !== team.key || !issue.labels.includes(label))
                continue;
            counts.set(issue.closedWeek, (counts.get(issue.closedWeek) ?? 0) + 1);
        }
        return {
            key: team.key,
            label: team.label,
            team: team.key,
            // Weeks without a record stay missing rather than becoming zero, except
            // where the source reports a measured zero (week 4 for Design).
            values: weeks.flatMap((week, i) => {
                const value = counts.get(week.key);
                if (value !== undefined)
                    return [{ pointKey: week.key, value }];
                return label === 'bug' && bugCount(team.key, i + 1) === 0
                    ? [{ pointKey: week.key, value: 0 }]
                    : [];
            }),
        };
    });
}
const series = shallowRef(chartSeries(source.value, filter.value));
// "Chart an empty response" stands in for a source that returned nothing, so
// the chart shows its empty state and every tile says "No data".
const emptyResponse = ref(false);
function reloadChart() {
    series.value = emptyResponse.value
        ? []
        : chartSeries(source.value, filter.value);
}
// ---- KPI tiles --------------------------------------------------------------
/*
 * "Did it change?" for the latest complete week, composed from shipped parts:
 * a themed GhostCard per tile, a heading, text and a GhostBadge
 * (docs/plans/analytics-charts.md, recommendation step 1). Tiles read the same
 * charted series as the line chart, so they change only when it reloads.
 *
 * - Reading order is label, value, delta, in DOM order. Tiles hold no
 *   controls, so they add no Tab stops.
 * - The delta is text with its direction and comparison period ("Down 3 from
 *   Week 3"). The badge color and arrow repeat it and never carry it alone.
 * - A missing current value reads "No data", never 0, and gets no delta. A
 *   missing previous value makes the delta "Not comparable". A measured zero
 *   stays 0.
 * - The tone is the app's judgment for this metric: more closures are good.
 *   A metric such as opened bugs would pass `goodWhen: 'down'`, so the same
 *   sign gets the opposite tone.
 */
// Week 4 (index 3) is the latest complete week in this fixture.
const latestWeek = 3;
const numberFormat = new Intl.NumberFormat('en-US');
const nouns = {
    bug: ['bug', 'bugs'],
    feature: ['feature', 'features'],
};
function valueAt(entry, week) {
    const pointKey = weeks[week]?.key;
    return entry?.values.find((value) => value.pointKey === pointKey)?.value;
}
function buildTile(options) {
    const { key, current, previous, goodWhen } = options;
    const label = `${options.label}, ${weeks[latestWeek]?.label ?? ''}`;
    const period = weeks[latestWeek - 1]?.label ?? 'the previous week';
    if (current === undefined) {
        return { key, label, value: 'No data', unit: undefined, delta: undefined };
    }
    const [one, many] = nouns[filter.value];
    const unit = `${current === 1 ? one : many} closed`;
    const value = numberFormat.format(current);
    if (previous === undefined) {
        const text = `Not comparable: ${period} ${options.missingBefore}`;
        return {
            key,
            label,
            value,
            unit,
            delta: { text, tone: 'neutral', arrow: '' },
        };
    }
    const change = current - previous;
    if (change === 0) {
        const text = `No change from ${period}`;
        return {
            key,
            label,
            value,
            unit,
            delta: { text, tone: 'neutral', arrow: '' },
        };
    }
    const up = change > 0;
    return {
        key,
        label,
        value,
        unit,
        delta: {
            text: `${up ? 'Up' : 'Down'} ${numberFormat.format(Math.abs(change))} from ${period}`,
            // The metric's meaning picks the tone; the sign alone cannot.
            tone: up === (goodWhen === 'up') ? 'success' : 'warning',
            arrow: up ? '▲' : '▼',
        },
    };
}
const tiles = computed(() => {
    const byTeam = teams.map((team) => {
        const entry = series.value.find((item) => item.team === team.key);
        return {
            team,
            current: valueAt(entry, latestWeek),
            previous: valueAt(entry, latestWeek - 1),
        };
    });
    // More closures is good news for every tile here.
    const perTeam = byTeam.map(({ team, current, previous }) => buildTile({
        key: team.key,
        label: team.label,
        current,
        previous,
        missingBefore: 'has no data',
        goodWhen: 'up',
    }));
    // A total over an incomplete week would understate it, so the total needs
    // every team in both weeks and names the teams that are missing.
    const missingNow = byTeam.some((row) => row.current === undefined);
    const missingBefore = byTeam
        .filter((row) => row.previous === undefined)
        .map((row) => row.team.label);
    const sum = (pick) => byTeam.reduce((total, row) => total + (pick(row) ?? 0), 0);
    const total = buildTile({
        key: 'total',
        label: 'Both teams',
        current: missingNow ? undefined : sum((row) => row.current),
        previous: missingBefore.length > 0 ? undefined : sum((row) => row.previous),
        missingBefore: `is missing ${missingBefore.join(' and ')}`,
        goodWhen: 'up',
    });
    return [...perTeam, total];
});
// ---- Simulated server --------------------------------------------------------
const slowResponses = ref(false);
const failNextRequest = ref(false);
/** One page of matches, two records at a time, like a paged API. */
function fetchPage(query, cursor) {
    const fail = failNextRequest.value;
    failNextRequest.value = false;
    const delay = slowResponses.value ? 800 : 60;
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            if (fail) {
                reject(new Error('Network error'));
                return;
            }
            const matches = source.value.filter((issue) => issue.team === query.team &&
                issue.closedWeek === query.week &&
                issue.labels.includes(query.label));
            const end = cursor + 2;
            resolve({
                records: matches.slice(cursor, end),
                next: end < matches.length ? end : undefined,
            });
        }, delay);
    });
}
async function fetchAll(query) {
    const records = [];
    let cursor = 0;
    while (cursor !== undefined) {
        const page = await fetchPage(query, cursor);
        records.push(...page.records);
        cursor = page.next;
    }
    return records;
}
function closeSeventhIssue() {
    if (source.value.some((issue) => issue.id === 'GV-1047'))
        return;
    source.value = [
        ...source.value,
        {
            id: 'GV-1047',
            team: 'platform',
            closedWeek: '2027-W04',
            labels: ['bug'],
            title: 'Retry flaky export',
        },
    ];
}
// ---- Drill-down -------------------------------------------------------------
const chart = ref(null);
const heading = ref(null);
const countId = useId();
const results = shallowRef();
const announcement = ref('');
let requestNumber = 0;
const openedPoint = computed(() => results.value
    ? {
        seriesKey: results.value.activation.seriesKey,
        pointKey: results.value.activation.pointKey,
    }
    : undefined);
const resultsTitle = computed(() => results.value
    ? `${results.value.activation.series.label} · ${results.value.activation.point.label}`
    : '');
const countText = computed(() => {
    const current = results.value;
    if (current?.status !== 'loaded')
        return '';
    const now = current.records.length;
    const charted = current.activation.value;
    const noun = now === 1 ? 'issue' : 'issues';
    return now === charted
        ? `${String(now)} ${noun}`
        : `${String(now)} now · ${String(charted)} when charted`;
});
async function load(activation) {
    const request = ++requestNumber;
    results.value = { activation, request, status: 'loading', records: [] };
    announcement.value = '';
    try {
        const records = await fetchAll({
            team: activation.series.team,
            week: activation.pointKey,
            label: filter.value,
        });
        // A later activation or a filter change replaced this request.
        if (request !== requestNumber)
            return;
        results.value = { activation, request, status: 'loaded', records };
        announcement.value = countText.value.replace('·', ',');
    }
    catch {
        if (request !== requestNumber)
            return;
        results.value = { activation, request, status: 'failed', records: [] };
    }
}
async function onActivate(activation) {
    void load(activation);
    // Focus moves once, now, never when the response arrives.
    await nextTick();
    heading.value?.focus();
}
function retry() {
    if (results.value)
        void load(results.value.activation);
}
function backToChart() {
    const current = results.value;
    if (!current)
        return;
    const { activation } = current;
    if (!chart.value?.focusPoint(activation, { origin: activation.origin })) {
        chart.value?.focusPlot();
    }
}
function onQueryChange() {
    // Close the results and chart the new query; focus stays on the control.
    requestNumber++;
    results.value = undefined;
    announcement.value = '';
    reloadChart();
}
const helper = defineDataTableColumns();
const columns = [
    helper.accessorKey('id', { header: 'Issue' }),
    helper.accessorKey('title', { header: 'Title' }),
    helper.accessorKey('closedWeek', { header: 'Closed' }),
];
const search = ref('');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(results, {});
    __VLS_withDotValue(countText, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "line-chart-demo closures-demo" },
    });
    /** @type {__VLS_StyleScopedClasses['line-chart-demo']} */ ;
    /** @type {__VLS_StyleScopedClasses['closures-demo']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "closures-demo__header" },
    });
    /** @type {__VLS_StyleScopedClasses['closures-demo__header']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        ...{ class: "closures-demo__title" },
    });
    /** @type {__VLS_StyleScopedClasses['closures-demo__title']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "closures-demo__filter" },
    });
    /** @type {__VLS_StyleScopedClasses['closures-demo__filter']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.select, __VLS_intrinsics.select)({
        ...{ onChange: (onQueryChange) },
        value: (__VLS_unwrap(filter, {})),
    });
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(filterLabels, {})));
    for (const [text, value] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.option, __VLS_intrinsics.option)({
            key: (value),
            value: (value),
        });
        (text);
        // @ts-ignore
        [filter, filterLabels,];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        'data-layout': "grid",
        'data-layout-gap': "sm",
        ...{ class: "closures-demo__tiles" },
        'data-testid': "kpi-tiles",
    });
    /** @type {__VLS_StyleScopedClasses['closures-demo__tiles']} */ ;
    const __VLS_1 = __VLS_tryAsConstant((__VLS_unwrap(tiles, {})));
    for (const [tile] of __VLS_vFor(__VLS_nonNull(__VLS_1))) {
        let __VLS_2;
        /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
        GhostCard;
        // @ts-ignore
        const __VLS_3 = __VLS_asFunctionalComponent1(__VLS_2, new __VLS_2({
            // @ts-ignore
            key: (tile.key), ...{ class: "closures-demo__tile" }, dataTile: (tile.key),
        }));
        const __VLS_4 = __VLS_3({
            key: (tile.key),
            ...{ class: "closures-demo__tile" },
            dataTile: (tile.key),
        }, ...__VLS_functionalComponentArgsRest(__VLS_3));
        /** @type {__VLS_StyleScopedClasses['closures-demo__tile']} */ ;
        var __VLS_5;
        const { default: __VLS_7 } = __VLS_nonNull(__VLS_5.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({
            ...{ class: "closures-demo__tile-label" },
        });
        /** @type {__VLS_StyleScopedClasses['closures-demo__tile-label']} */ ;
        (tile.label);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "closures-demo__tile-value" },
        });
        /** @type {__VLS_StyleScopedClasses['closures-demo__tile-value']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "closures-demo__tile-number" },
        });
        /** @type {__VLS_StyleScopedClasses['closures-demo__tile-number']} */ ;
        (tile.value);
        if (tile.unit) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "closures-demo__tile-unit" },
            });
            /** @type {__VLS_StyleScopedClasses['closures-demo__tile-unit']} */ ;
            (` ${tile.unit}`);
        }
        if (tile.delta) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "closures-demo__tile-delta" },
            });
            /** @type {__VLS_StyleScopedClasses['closures-demo__tile-delta']} */ ;
            let __VLS_8;
            /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
            GhostBadge;
            // @ts-ignore
            const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
                // @ts-ignore
                tone: (tile.delta.tone),
            }));
            const __VLS_10 = __VLS_9({
                tone: (tile.delta.tone),
            }, ...__VLS_functionalComponentArgsRest(__VLS_9));
            var __VLS_11;
            const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
            if (tile.delta.arrow) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    'aria-hidden': "true",
                });
                (tile.delta.arrow);
            }
            (tile.delta.text);
            // @ts-ignore
            [tiles,];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    let __VLS_14;
    /** @ts-ignore @type { | typeof GhostLineChart} */
    GhostLineChart;
    // @ts-ignore
    const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
        // @ts-ignore
        ...{ 'onActivate': {} }, ref: "chart", label: "Weekly issue closures by team", points: (__VLS_unwrap(weeks, {})), series: (__VLS_unwrap(series, {})), openedPoint: (__VLS_unwrap(openedPoint, {})), xLabel: "Week", yLabel: "Issues closed", activatable: true,
    }));
    const __VLS_16 = __VLS_15({
        ...{ 'onActivate': {} },
        ref: "chart",
        label: "Weekly issue closures by team",
        points: (__VLS_unwrap(weeks, {})),
        series: (__VLS_unwrap(series, {})),
        openedPoint: (__VLS_unwrap(openedPoint, {})),
        xLabel: "Week",
        yLabel: "Issues closed",
        activatable: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_15));
    let __VLS_19;
    const __VLS_20 = {
        /** @type {typeof __VLS_19.activate} */
        onActivate: (onActivate),
    };
    void __VLS_20;
    var __VLS_17;
    var __VLS_18;
    __VLS_asFunctionalElement1(__VLS_intrinsics.fieldset, __VLS_intrinsics.fieldset)({
        ...{ class: "closures-demo__controls" },
    });
    /** @type {__VLS_StyleScopedClasses['closures-demo__controls']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.legend, __VLS_intrinsics.legend)({});
    let __VLS_21;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
        // @ts-ignore
        ...{ 'onClick': {} }, type: "button",
    }));
    const __VLS_23 = __VLS_22({
        ...{ 'onClick': {} },
        type: "button",
    }, ...__VLS_functionalComponentArgsRest(__VLS_22));
    let __VLS_26;
    const __VLS_27 = {
        /** @type {typeof __VLS_26.click} */
        onClick: (closeSeventhIssue),
    };
    void __VLS_27;
    var __VLS_24;
    var __VLS_25;
    const { default: __VLS_28 } = __VLS_nonNull(__VLS_24.slots);
    // @ts-ignore
    [weeks, series, openedPoint,];
    let __VLS_29;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
        // @ts-ignore
        ...{ 'onClick': {} }, type: "button",
    }));
    const __VLS_31 = __VLS_30({
        ...{ 'onClick': {} },
        type: "button",
    }, ...__VLS_functionalComponentArgsRest(__VLS_30));
    let __VLS_34;
    const __VLS_35 = {
        /** @type {typeof __VLS_34.click} */
        onClick: (reloadChart),
    };
    void __VLS_35;
    var __VLS_32;
    var __VLS_33;
    const { default: __VLS_36 } = __VLS_nonNull(__VLS_32.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        type: "checkbox",
    });
    (__VLS_unwrap(slowResponses, {}));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        type: "checkbox",
    });
    (__VLS_unwrap(failNextRequest, {}));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        ...{ onChange: (onQueryChange) },
        type: "checkbox",
    });
    (__VLS_unwrap(emptyResponse, {}));
    if (results.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            ...{ class: "closures-demo__results" },
            'aria-labelledby': (`${__VLS_unwrap(countId, {})}-heading`),
        });
        /** @type {__VLS_StyleScopedClasses['closures-demo__results']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({
            id: (`${__VLS_unwrap(countId, {})}-heading`),
            ref: "heading",
            tabindex: "-1",
            'aria-describedby': (countText.value ? __VLS_unwrap(countId, {}) : undefined),
        });
        (__VLS_unwrap(resultsTitle, {}));
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            id: (__VLS_unwrap(countId, {})),
            ...{ class: "closures-demo__count" },
        });
        /** @type {__VLS_StyleScopedClasses['closures-demo__count']} */ ;
        (results.value.status === 'loading' ? 'Loading issues…' : countText.value);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "closures-demo__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['closures-demo__status']} */ ;
        (__VLS_unwrap(announcement, {}));
        let __VLS_37;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
            // @ts-ignore
            ...{ 'onClick': {} }, type: "button",
        }));
        const __VLS_39 = __VLS_38({
            ...{ 'onClick': {} },
            type: "button",
        }, ...__VLS_functionalComponentArgsRest(__VLS_38));
        let __VLS_42;
        const __VLS_43 = {
            /** @type {typeof __VLS_42.click} */
            onClick: (backToChart),
        };
        void __VLS_43;
        var __VLS_40;
        var __VLS_41;
        const { default: __VLS_44 } = __VLS_nonNull(__VLS_40.slots);
        // @ts-ignore
        [slowResponses, failNextRequest, emptyResponse, results, results, countId, countId, countId, countId, countText, countText, resultsTitle, announcement,];
        if (results.value.status === 'failed') {
            let __VLS_45;
            /** @ts-ignore @type { | typeof GhostInlineAlert | typeof GhostInlineAlert} */
            GhostInlineAlert;
            // @ts-ignore
            const __VLS_46 = __VLS_asFunctionalComponent1(__VLS_45, new __VLS_45({
                // @ts-ignore
                headingLevel: (4), as: "section",
            }));
            const __VLS_47 = __VLS_46({
                headingLevel: (4),
                as: "section",
            }, ...__VLS_functionalComponentArgsRest(__VLS_46));
            var __VLS_48;
            const { default: __VLS_50 } = __VLS_nonNull(__VLS_48.slots);
            {
                const { title: __VLS_51 } = __VLS_nonNull(__VLS_48.slots);
                // @ts-ignore
                [results,];
            }
            {
                const { message: __VLS_52 } = __VLS_nonNull(__VLS_48.slots);
                // @ts-ignore
                [];
            }
            {
                const { actions: __VLS_53 } = __VLS_nonNull(__VLS_48.slots);
                let __VLS_54;
                /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
                GhostButton;
                // @ts-ignore
                const __VLS_55 = __VLS_asFunctionalComponent1(__VLS_54, new __VLS_54({
                    // @ts-ignore
                    ...{ 'onClick': {} }, type: "button",
                }));
                const __VLS_56 = __VLS_55({
                    ...{ 'onClick': {} },
                    type: "button",
                }, ...__VLS_functionalComponentArgsRest(__VLS_55));
                let __VLS_59;
                const __VLS_60 = {
                    /** @type {typeof __VLS_59.click} */
                    onClick: (retry),
                };
                void __VLS_60;
                var __VLS_57;
                var __VLS_58;
                const { default: __VLS_61 } = __VLS_nonNull(__VLS_57.slots);
                // @ts-ignore
                [];
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
        }
        if (results.value.status === 'loaded') {
            let __VLS_62;
            /** @ts-ignore @type { | typeof GhostDataTable | typeof GhostDataTable} */
            GhostDataTable;
            // @ts-ignore
            const __VLS_63 = __VLS_asFunctionalComponent1(__VLS_62, new __VLS_62({
                // @ts-ignore
                globalFilter: (__VLS_unwrap(search, {})), data: (results.value.records), columns: (__VLS_unwrap(columns, {})), getRowId: ((row) => row.id), 'aria-label': (`Issues for ${__VLS_unwrap(resultsTitle, {})}`),
            }));
            const __VLS_64 = __VLS_63({
                globalFilter: (__VLS_unwrap(search, {})),
                data: (results.value.records),
                columns: (__VLS_unwrap(columns, {})),
                getRowId: ((row) => row.id),
                'aria-label': (`Issues for ${__VLS_unwrap(resultsTitle, {})}`),
            }, ...__VLS_functionalComponentArgsRest(__VLS_63));
            var __VLS_65;
            const { default: __VLS_67 } = __VLS_nonNull(__VLS_65.slots);
            let __VLS_68;
            /** @ts-ignore @type { | typeof GhostDataTablePreset | typeof GhostDataTablePreset} */
            GhostDataTablePreset;
            // @ts-ignore
            const __VLS_69 = __VLS_asFunctionalComponent1(__VLS_68, new __VLS_68({
                // @ts-ignore
                columns: (__VLS_unwrap(columns, {})), layoutSlots: (['footer']), searchLabel: "Search issues", emptyTitle: "No issues", emptyHeadingLevel: (4),
            }));
            const __VLS_70 = __VLS_69({
                columns: (__VLS_unwrap(columns, {})),
                layoutSlots: (['footer']),
                searchLabel: "Search issues",
                emptyTitle: "No issues",
                emptyHeadingLevel: (4),
            }, ...__VLS_functionalComponentArgsRest(__VLS_69));
            var __VLS_71;
            const { default: __VLS_73 } = __VLS_nonNull(__VLS_71.slots);
            {
                const { footer: __VLS_74 } = __VLS_nonNull(__VLS_71.slots);
                const [{ rowCount }] = __VLS_vSlot(__VLS_nonNull(__VLS_74));
                (rowCount);
                (results.value.records.length);
                // @ts-ignore
                [results, results, results, resultsTitle, search, columns, columns,];
            }
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
