import { isValidDomain, percent, px, slotKey, isOpenMarker, markerPath, } from '@ghostvue/core/chart-parts';
import { computed, useTemplateRef, watch } from 'vue';
import ChartTableAction from './ChartTableAction.vue';
import { refKey } from './chart-model';
import { logGhostCode } from './dev-codes';
import { useConfigLocale, useConfigMessages } from './ghost-config-provider';
import GhostVisuallyHidden from './GhostVisuallyHidden.vue';
import { SCATTER_GEOMETRY, cellRadius, createScatterMoves, defaultScatterChartMessages, insideCell, largestSize, layoutScatter, markAt, overlappingMarks, readScatterGeometry, repairScatterStop, scatterIndex, scatterRows, } from './scatter-chart-model';
import { useChartInteraction, useChartMeasurement, useChartValuesTable, } from './use-chart-interaction';
import { useChartLegend } from './use-chart-legend';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    /*
     * Headless GhostScatterChart (docs/components/scatter-chart-spec.md). Built
     * as GhostLineChart is: a decorative SVG under a positioned HTML grid, with
     * series as rows and one Tab stop. Here each row has points of its own, in the
     * order of their x values.
     *
     * Native attributes, `class` and `style` fall through to the root.
     */
    const props = withDefaults(defineProps(), {
        sizeLabel: undefined,
        xDomain: undefined,
        yDomain: undefined,
        formatX: undefined,
        formatY: undefined,
        formatSize: undefined,
        activatable: false,
        getValueHref: undefined,
        openedPoint: undefined,
        locale: undefined,
        dir: undefined,
        valuesTable: 'toggle',
        valuesTableOpen: undefined,
        defaultValuesTableOpen: false,
        initialSize: () => ({ width: 640, height: 320 }),
        interactiveLegend: false,
        hiddenSeries: undefined,
        defaultHiddenSeries: () => [],
        messages: undefined,
    });
    const emit = defineEmits();
    const __VLS_slots = defineSlots();
    void __VLS_slots;
    const baseId = useGhostId('ghost-scatter-chart');
    const summaryId = computed(() => `${baseId.value}-summary`);
    const tableId = computed(() => `${baseId.value}-table`);
    const plotRef = useTemplateRef('plot');
    const gridRef = useTemplateRef('grid');
    const readoutRef = useTemplateRef('readout');
    const emptyRef = useTemplateRef('empty');
    const toggleRef = useTemplateRef('toggle');
    const rootRef = useTemplateRef('root');
    const bandRef = useTemplateRef('band');
    const configMessages = useConfigMessages('scatterChart', () => props.messages);
    const text = computed(() => ({
        ...defaultScatterChartMessages,
        ...configMessages.value,
    }));
    // ---- Data ------------------------------------------------------------------------------
    const fullIndex = computed(() => scatterIndex(scatterRows(props.series)));
    const isEmpty = computed(() => fullIndex.value.points.length === 0);
    const { index: shownIndex, hiddenSeries: hiddenEntries, dimmed, itemAttributes, toolbarListeners, } = useChartLegend({
        all: fullIndex,
        interactive: () => props.interactiveLegend,
        hidden: () => props.hiddenSeries,
        defaultHidden: props.defaultHiddenSeries,
        onChange: (hidden) => {
            emit('update:hiddenSeries', hidden);
        },
        dir: () => dir.value,
    });
    /* A series without points stays in the legend and has no row. */
    const index = computed(() => scatterIndex(shownIndex.value.series.filter(({ points }) => points.length > 0)));
    const allHidden = computed(() => !isEmpty.value && index.value.points.length === 0);
    /* Shown in place of the grid, and announced when focus goes there. */
    const emptyText = computed(() => allHidden.value ? text.value.allHidden : text.value.empty);
    // ---- Values ----------------------------------------------------------------------------
    const locale = useConfigLocale(props);
    const numberFormat = computed(() => new Intl.NumberFormat(locale.value));
    const axes = computed(() => [
        { axis: 'x', label: props.xLabel, format: props.formatX },
        { axis: 'y', label: props.yLabel, format: props.formatY },
        ...(props.sizeLabel === undefined
            ? []
            : [
                {
                    axis: 'size',
                    label: props.sizeLabel,
                    format: props.formatSize,
                },
            ]),
    ]);
    /** One number of one axis as text. Without a point for ticks and ranges. */
    function measure({ axis, label, format }, value, point) {
        return {
            axis,
            label,
            text: value === undefined
                ? text.value.noData
                : // Called without a second argument, as its type says.
                    !format
                        ? numberFormat.value.format(value)
                        : point
                            ? format(value, point)
                            : format(value),
        };
    }
    const isActivatable = (observation) => typeof props.activatable === 'function'
        ? props.activatable(observation)
        : props.activatable;
    /* The text of every shown point, in index order. Apart from the layout, so a
     * resize does not call the application again. */
    const cells = computed(() => index.value.points.map((point) => {
        const { observation } = point;
        const measures = axes.value.map((entry) => measure(entry, point[entry.axis], observation.point));
        return {
            point,
            observation,
            measures,
            name: text.value.cellName(observation, measures),
            activatable: isActivatable(observation),
        };
    }));
    const sizeNote = computed(() => {
        const size = axes.value[2];
        const largest = largestSize(index.value.points);
        return size && largest !== undefined
            ? text.value.sizeNote(measure(size, largest))
            : undefined;
    });
    const summaryText = computed(() => {
        const { points } = index.value;
        const range = (entry) => {
            const values = points.map((point) => point[entry.axis] ?? 0);
            const least = values.reduce((a, b) => Math.min(a, b));
            const most = values.reduce((a, b) => Math.max(a, b));
            return { ...measure(entry, least), toText: measure(entry, most).text };
        };
        return [
            // With every point hidden, the text in place of the grid says so.
            ...(allHidden.value
                ? []
                : [
                    text.value.summary({
                        series: shownIndex.value.series.map(({ source }) => source),
                        pointCount: points.length,
                        ranges: axes.value.slice(0, 2).map(range),
                        dir: dir.value,
                    }),
                    cells.value.some(({ activatable }) => activatable) &&
                        text.value.activateHint,
                ]),
            hiddenEntries.value.length > 0 &&
                text.value.hiddenSummary(hiddenEntries.value.map(({ source }) => source)),
        ]
            .filter(Boolean)
            .join(' ');
    });
    const openedKey = computed(() => refKey(props.openedPoint));
    // ---- Size and layout -------------------------------------------------------------------
    const { size, geometry, dir } = useChartMeasurement({
        elements: { root: rootRef, plot: plotRef },
        dir: () => props.dir,
        initialSize: props.initialSize,
        defaultGeometry: SCATTER_GEOMETRY,
        readGeometry: readScatterGeometry,
    });
    /* Room for the axis titles, added to the axis areas. */
    const TITLE_SIZE = 16;
    const NARROW_REGION = 120;
    const sized = computed(() => props.sizeLabel !== undefined);
    const titleSize = computed(() => TITLE_SIZE * geometry.value.textScale);
    const layout = computed(() => layoutScatter({
        points: index.value.points,
        size: size.value,
        geometry: {
            ...geometry.value,
            yAxisWidth: geometry.value.yAxisWidth + titleSize.value,
            xAxisHeight: geometry.value.xAxisHeight + titleSize.value,
        },
        dir: dir.value,
        sized: sized.value,
        xDomain: props.xDomain,
        yDomain: props.yDomain,
    }));
    /* A row of the grid with its cells, each with its position in the index. */
    const rows = computed(() => index.value.series.map((row, rowIndex) => ({
        ...row,
        rowIndex,
        positions: row.points.map(({ key }) => ({
            key,
            position: index.value.pointPosition.get(key) ?? 0,
        })),
    })));
    const columnCount = computed(() => Math.max(...rows.value.map(({ points }) => points.length)));
    const cellStyles = computed(() => {
        const { region, marks } = layout.value;
        return marks.map((mark) => {
            const half = cellRadius(mark);
            return {
                left: percent(mark.x - half - region.left, region.width),
                top: percent(mark.y - half - region.top, region.height),
                width: percent(2 * half, region.width),
                height: percent(2 * half, region.height),
            };
        });
    });
    // ---- Drawing ---------------------------------------------------------------------------
    const rowOf = (point) => fullIndex.value.series[point.observation.seriesIndex];
    /*
     * An outline keeps overlapping marks apart: around a filled mark in the color
     * behind it, around a bubble in its own.
     */
    function paint(marker, state) {
        const open = isOpenMarker(marker) || state !== undefined;
        const bubble = sized.value;
        return {
            fill: open ? 'none' : 'currentColor',
            'fill-opacity': bubble ? 0.25 : undefined,
            stroke: open || bubble ? 'currentColor' : 'Canvas',
            'stroke-width': open || bubble ? 1.5 : 1,
            'stroke-dasharray': state === 'missing' ? '3 1.7' : undefined,
            'data-size': state,
        };
    }
    /* The marks in index order, as attributes of their path. */
    const drawn = computed(() => cells.value.flatMap(({ point, activatable }, position) => {
        const mark = layout.value.marks[position];
        const row = rowOf(point);
        if (!mark || !row)
            return [];
        const { marker, seriesIndex } = row;
        const state = sized.value && !point.size
            ? point.size === undefined
                ? 'missing'
                : 'zero'
            : undefined;
        return [
            {
                key: point.key,
                seriesKey: row.key,
                seriesIndex,
                marker,
                mark,
                attributes: {
                    d: markerPath(marker, mark.x, mark.y, mark.r),
                    ...paint(marker, state),
                    'data-activatable': activatable ? '' : undefined,
                    'data-clipped': mark.clipped ? '' : undefined,
                },
            },
        ];
    }));
    /*
     * Largest first, so a small mark is never under a big one. Marks of one series
     * that follow each other share a group; with equal marks that is one for each
     * series.
     */
    const groups = computed(() => {
        const result = [];
        for (const entry of [...drawn.value].sort((a, b) => b.mark.r - a.mark.r)) {
            const last = result[result.length - 1];
            if (last?.marks[0]?.seriesIndex === entry.seriesIndex)
                last.marks.push(entry);
            else
                result.push({ key: entry.key, marks: [entry] });
        }
        return result;
    });
    const drawing = computed(() => {
        const { width, region, xTicks, yTicks } = layout.value;
        const rtl = dir.value === 'rtl';
        const right = region.left + region.width;
        const bottom = region.top + region.height;
        const { textScale } = geometry.value;
        const titleInset = 10 * textScale;
        const [x, y] = axes.value;
        const ticks = (entry, list) => list.map(({ value, at }) => ({
            key: value,
            at: px(at),
            text: entry ? measure(entry, value).text : '',
        }));
        return {
            region,
            right,
            bottom,
            /* The side of the y axis. */
            start: rtl ? right : region.left,
            yTickX: px(rtl ? right + 6 : region.left - 6),
            yTickAnchor: rtl ? 'start' : 'end',
            xTicks: ticks(x, xTicks),
            yTicks: ticks(y, yTicks),
            xTickY: px(bottom + 16 * textScale),
            xTitleY: px(bottom + (16 + TITLE_SIZE) * textScale),
            /* A title that is wider than a narrow region starts below the y axis. */
            ...(region.width < NARROW_REGION * textScale
                ? {
                    xTitleX: px(rtl ? region.left : right),
                    xTitleAnchor: rtl ? 'start' : 'end',
                }
                : {
                    xTitleX: px(region.left + region.width / 2),
                    xTitleAnchor: 'middle',
                }),
            yTitleX: px(rtl ? width - titleInset : titleInset),
            yTitleY: px(region.top + region.height / 2),
            yTitleAngle: rtl ? 90 : -90,
        };
    });
    const gridStyle = computed(() => {
        const { region, width, height } = layout.value;
        return {
            position: 'absolute',
            left: percent(region.left, width),
            top: percent(region.top, height),
            width: percent(region.width, width),
            height: percent(region.height, height),
            touchAction: 'pan-y',
        };
    });
    const bandStyle = computed(() => {
        const { region, height } = layout.value;
        return {
            position: 'absolute',
            left: '0',
            right: '0',
            top: '0',
            height: percent(region.top, height),
        };
    });
    // ---- Interaction -----------------------------------------------------------------------
    const { move, reset } = createScatterMoves();
    function slotOf(key) {
        const { seriesPosition, pointPosition, points } = index.value;
        const pointIndex = pointPosition.get(key);
        const point = pointIndex === undefined ? undefined : points[pointIndex];
        const seriesIndex = point && seriesPosition.get(point.observation.seriesKey);
        return pointIndex === undefined || seriesIndex === undefined
            ? undefined
            : { seriesIndex, pointIndex };
    }
    /* The mark that the pointer was near last. */
    let pointed = '';
    /** The mark at a position, or the last one until the pointer nears another. */
    function inspectAt(x, y) {
        const position = markAt(layout.value.marks, x, y);
        const near = position === undefined ? undefined : index.value.points[position];
        if (near)
            pointed = near.key;
        return near || pointerSlot.value ? slotOf(pointed) : undefined;
    }
    const { tabStopKey, focusVisibleKey, cellRef, tableButtonRef, statusMessage, pointerSlot, pressActivates, inspected, inspectedKey, readoutVisible, gridListeners, onAreaPointerleave, onTableButtonClick, focusPoint, focusPlot, } = useChartInteraction({
        index,
        dir,
        elements: {
            plot: plotRef,
            grid: gridRef,
            readout: readoutRef,
            empty: emptyRef,
            tableToggle: toggleRef,
        },
        layoutSize: () => layout.value,
        inspectAt,
        resolvePress: (x, y, focused) => {
            const inside = (position) => {
                const mark = layout.value.marks[position];
                return mark !== undefined && insideCell(mark, x, y);
            };
            if (focused && inside(focused.pointIndex))
                return { ...focused, inside: true, onFocused: true };
            const slot = inspectAt(x, y);
            return (slot && { ...slot, inside: inside(slot.pointIndex), onFocused: false });
        },
        isActivatable: ({ point }) => isActivatable(point.observation),
        messages: () => ({
            empty: emptyText.value,
            // Every cell has a value here.
            noDataToOpen: () => '',
            notOpenable: ({ point }) => text.value.notOpenable(point.observation),
        }),
        onActivate: ({ point, origin }) => {
            emit('activate', { ...point.observation, origin });
        },
        move,
        repair: repairScatterStop,
        // The readout band sits directly above the grid, so a pointer can move onto it.
        keepsInspection: (target) => (gridRef.value?.contains(target) ?? false) ||
            (bandRef.value?.contains(target) ?? false),
    });
    // ---- Readout ---------------------------------------------------------------------------
    const readout = computed(() => {
        const position = inspected.value?.pointIndex ?? -1;
        const cell = cells.value[position];
        const entry = drawn.value[position];
        if (!cell || !entry)
            return undefined;
        const { width, marks } = layout.value;
        const { x, y } = entry.mark;
        const fraction = width > 0 ? x / width : 0;
        return {
            entry,
            x: px(x),
            y: px(y),
            slot: {
                ...cell.observation,
                measures: cell.measures,
                marker: entry.marker,
                overlapping: overlappingMarks(marks, position),
            },
            side: (dir.value === 'rtl' ? 1 - fraction : fraction) <= 0.5 ? 'start' : 'end',
            style: { '--ghost-scatter-chart-readout-x': percent(x, width) },
        };
    });
    // ---- Values table ----------------------------------------------------------------------
    const { tableOpen, tableShown, toggleTable } = useChartValuesTable({
        mode: () => props.valuesTable,
        open: () => props.valuesTableOpen,
        defaultOpen: props.defaultValuesTableOpen,
        onChange: (open) => {
            emit('update:valuesTableOpen', open);
        },
    });
    // ---- Development warnings --------------------------------------------------------------
    if (process.env.NODE_ENV !== 'production') {
        watch([() => props.series, () => props.sizeLabel], ([series, sizeLabel]) => {
            let count = 0;
            scatterRows(series, ({ kind, series: key, point, value }) => {
                if (kind === 'series')
                    logGhostCode('GHOST238', { kind, key });
                else if (kind === 'point')
                    logGhostCode('GHOST238', { kind, key: `${key}/${point ?? ''}` });
                else if (kind === 'number' || sizeLabel !== undefined)
                    logGhostCode(kind === 'number' ? 'GHOST239' : 'GHOST240', {
                        series: key,
                        point: point ?? '',
                        value: String(value),
                    });
            }).forEach(({ points }) => (count += points.length));
            if (count > 500 || series.length > 8)
                logGhostCode('GHOST241', {
                    points: String(count),
                    series: String(series.length),
                });
        }, { immediate: true });
        watch(() => ({ xDomain: props.xDomain, yDomain: props.yDomain }), (domains) => {
            for (const [prop, domain] of Object.entries(domains)) {
                if (domain && !isValidDomain(domain))
                    logGhostCode('GHOST242', {
                        prop,
                        low: String(domain[0]),
                        high: String(domain[1]),
                    });
            }
        }, { immediate: true });
    }
    // ---- Exposed ---------------------------------------------------------------------------
    let __VLS_exposed;
    defineExpose({
        focusPoint: ({ seriesKey, pointKey }, options) => {
            reset();
            return focusPoint({ seriesKey, pointKey: slotKey(seriesKey, pointKey) }, options);
        },
        focusPlot,
    });
    const __VLS_defaults = {
        sizeLabel: undefined,
        xDomain: undefined,
        yDomain: undefined,
        formatX: undefined,
        formatY: undefined,
        formatSize: undefined,
        activatable: false,
        getValueHref: undefined,
        openedPoint: undefined,
        locale: undefined,
        dir: undefined,
        valuesTable: 'toggle',
        valuesTableOpen: undefined,
        defaultValuesTableOpen: false,
        initialSize: () => ({ width: 640, height: 320 }),
        interactiveLegend: false,
        hiddenSeries: undefined,
        defaultHiddenSeries: () => [],
        messages: undefined,
    };
    void __VLS_defaults;
    const __VLS_ctx = {
        ...{},
        ...{},
        ...{},
        ...{},
    };
    let __VLS_components;
    let __VLS_intrinsics;
    let __VLS_directives;
    void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
    const __VLS_template = () => {
        __VLS_withDotValue(isEmpty, {});
        __VLS_withDotValue(text, {});
        __VLS_withDotValue(fullIndex, {});
        __VLS_withDotValue(sizeNote, {});
        __VLS_withDotValue(allHidden, {});
        __VLS_withDotValue(layout, {});
        __VLS_withDotValue(drawing, {});
        __VLS_withDotValue(readout, {});
        __VLS_withDotValue(readoutVisible, {});
        __VLS_withDotValue(rows, {});
        __VLS_withDotValue(pressActivates, {});
        __VLS_withDotValue(cells, {});
        __VLS_withDotValue(openedKey, {});
        __VLS_withDotValue(tabStopKey, {});
        __VLS_withDotValue(inspectedKey, {});
        __VLS_withDotValue(focusVisibleKey, {});
        __VLS_withDotValue(cellStyles, {});
        __VLS_withDotValue(tableOpen, {});
        __VLS_withDotValue(tableShown, {});
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ref: "root",
            ...{ class: "ghost-scatter-chart" },
            'data-part': "root",
            'data-ghost-scatter-chart': true,
            'data-dir': (__VLS_unwrap(dir, {})),
        });
        /** @type {__VLS_StyleScopedClasses['ghost-scatter-chart']} */ ;
        if (!isEmpty.value) {
            const __VLS_0 = (__VLS_ctx.interactiveLegend ? 'div' : 'ul');
            // @ts-ignore
            const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
                // @ts-ignore
                role: (__VLS_ctx.interactiveLegend ? 'toolbar' : undefined), dataPart: "legend", 'aria-label': (text.value.legendLabel),
            }));
            const __VLS_2 = __VLS_1({
                role: (__VLS_ctx.interactiveLegend ? 'toolbar' : undefined),
                dataPart: "legend",
                'aria-label': (text.value.legendLabel),
            }, ...__VLS_functionalComponentArgsRest(__VLS_1));
            (__VLS_ctx.interactiveLegend ? __VLS_unwrap(toolbarListeners, {}) : {});
            var __VLS_3;
            const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
            const __VLS_6 = __VLS_tryAsConstant((fullIndex.value.series));
            for (const [row] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
                const __VLS_7 = (__VLS_ctx.interactiveLegend ? 'button' : 'li');
                // @ts-ignore
                const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
                    // @ts-ignore
                    key: (row.key), ...(__VLS_unwrap(itemAttributes, {})(row)), dataPart: "legend-item", dataSeriesIndex: (row.seriesIndex), dataMarker: (row.marker),
                }));
                const __VLS_9 = __VLS_8({
                    key: (row.key),
                    ...(__VLS_unwrap(itemAttributes, {})(row)),
                    dataPart: "legend-item",
                    dataSeriesIndex: (row.seriesIndex),
                    dataMarker: (row.marker),
                }, ...__VLS_functionalComponentArgsRest(__VLS_8));
                var __VLS_10;
                const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
                __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
                    'data-part': "legend-sample",
                    'aria-hidden': "true",
                    focusable: "false",
                    width: "12",
                    height: "12",
                    viewBox: "0 0 12 12",
                });
                __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                    d: (__VLS_unwrap(markerPath, {})(row.marker, 6, 6)),
                    ...(paint(row.marker)),
                });
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
                (row.label);
                // @ts-ignore
                [dir, isEmpty, interactiveLegend, interactiveLegend, interactiveLegend, interactiveLegend, text, toolbarListeners, fullIndex, itemAttributes, markerPath,];
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
            if (sizeNote.value) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                    'data-part': "size-note",
                });
                (sizeNote.value);
            }
            const __VLS_13 = GhostVisuallyHidden || GhostVisuallyHidden;
            // @ts-ignore
            const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
                // @ts-ignore
                id: (__VLS_unwrap(summaryId, {})), as: "div", dataPart: "summary",
            }));
            const __VLS_15 = __VLS_14({
                id: (__VLS_unwrap(summaryId, {})),
                as: "div",
                dataPart: "summary",
            }, ...__VLS_functionalComponentArgsRest(__VLS_14));
            var __VLS_16;
            const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
            (__VLS_unwrap(summaryText, {}));
            // @ts-ignore
            [sizeNote, sizeNote, summaryId, summaryText,];
            if (allHidden.value) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    ref: "empty",
                    'data-part': "all-hidden",
                    tabindex: "-1",
                });
                (__VLS_unwrap(emptyText, {}));
            }
            else {
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    ref: "plot",
                    'data-part': "plot",
                    ...{ style: {} },
                });
                __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
                    'data-part': "drawing",
                    'aria-hidden': "true",
                    focusable: "false",
                    width: "100%",
                    height: "100%",
                    viewBox: (`0 0 ${__VLS_unwrap(px, {})(layout.value.width)} ${__VLS_unwrap(px, {})(layout.value.height)}`),
                    preserveAspectRatio: "none",
                    direction: "ltr",
                    'font-size': "12",
                    ...{ style: {} },
                });
                __VLS_asFunctionalElement1(__VLS_intrinsics.g, __VLS_intrinsics.g)({
                    'data-part': "axis-y",
                });
                const __VLS_19 = __VLS_tryAsConstant((drawing.value.yTicks));
                for (const [tick] of __VLS_vFor(__VLS_nonNull(__VLS_19))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                        key: (tick.key),
                    });
                    __VLS_asFunctionalElement1(__VLS_intrinsics.line)({
                        'data-part': "gridline",
                        x1: (drawing.value.region.left),
                        x2: (drawing.value.right),
                        y1: (tick.at),
                        y2: (tick.at),
                        stroke: "currentColor",
                        'stroke-opacity': "0.15",
                    });
                    __VLS_asFunctionalElement1(__VLS_intrinsics.text, __VLS_intrinsics.text)({
                        'data-part': "tick",
                        x: (drawing.value.yTickX),
                        y: (tick.at),
                        'text-anchor': (drawing.value.yTickAnchor),
                        'dominant-baseline': "middle",
                        fill: "currentColor",
                    });
                    (tick.text);
                    // @ts-ignore
                    [allHidden, emptyText, px, px, layout, layout, drawing, drawing, drawing, drawing, drawing,];
                }
                __VLS_asFunctionalElement1(__VLS_intrinsics.text, __VLS_intrinsics.text)({
                    'data-part': "axis-title",
                    x: (drawing.value.yTitleX),
                    y: (drawing.value.yTitleY),
                    transform: (`rotate(${drawing.value.yTitleAngle} ${drawing.value.yTitleX} ${drawing.value.yTitleY})`),
                    'text-anchor': "middle",
                    'dominant-baseline': "middle",
                    fill: "currentColor",
                });
                (__VLS_ctx.yLabel);
                __VLS_asFunctionalElement1(__VLS_intrinsics.g, __VLS_intrinsics.g)({
                    'data-part': "axis-x",
                });
                const __VLS_20 = __VLS_tryAsConstant((drawing.value.xTicks));
                for (const [tick] of __VLS_vFor(__VLS_nonNull(__VLS_20))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                        key: (tick.key),
                    });
                    __VLS_asFunctionalElement1(__VLS_intrinsics.line)({
                        'data-part': "gridline",
                        x1: (tick.at),
                        x2: (tick.at),
                        y1: (drawing.value.region.top),
                        y2: (drawing.value.bottom),
                        stroke: "currentColor",
                        'stroke-opacity': "0.15",
                    });
                    __VLS_asFunctionalElement1(__VLS_intrinsics.text, __VLS_intrinsics.text)({
                        'data-part': "tick",
                        x: (tick.at),
                        y: (drawing.value.xTickY),
                        'text-anchor': "middle",
                        fill: "currentColor",
                    });
                    (tick.text);
                    // @ts-ignore
                    [drawing, drawing, drawing, drawing, drawing, drawing, drawing, drawing, drawing, yLabel,];
                }
                __VLS_asFunctionalElement1(__VLS_intrinsics.text, __VLS_intrinsics.text)({
                    'data-part': "axis-title",
                    x: (drawing.value.xTitleX),
                    y: (drawing.value.xTitleY),
                    'text-anchor': (drawing.value.xTitleAnchor),
                    fill: "currentColor",
                });
                (__VLS_ctx.xLabel);
                const __VLS_21 = __VLS_tryAsConstant((__VLS_unwrap(groups, {})));
                for (const [group] of __VLS_vFor(__VLS_nonNull(__VLS_21))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.g, __VLS_intrinsics.g)({
                        key: (group.key),
                        'data-part': "series",
                        'data-dimmed': (__VLS_unwrap(dimmed, {})(group.marks[0]?.seriesKey ?? '')),
                        'data-series-index': (group.marks[0]?.seriesIndex),
                        'data-marker': (group.marks[0]?.marker),
                    });
                    const __VLS_22 = __VLS_tryAsConstant((group.marks));
                    for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_22))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                            key: (entry.key),
                            'data-part': "marker",
                            ...(entry.attributes),
                        });
                        // @ts-ignore
                        [drawing, drawing, drawing, xLabel, groups, dimmed,];
                    }
                    // @ts-ignore
                    [];
                }
                if (readout.value) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                        'data-part': "guide",
                        d: (`M ${drawing.value.start} ${readout.value.y} H ${readout.value.x} V ${drawing.value.bottom}`),
                        fill: "none",
                        stroke: "currentColor",
                        'stroke-opacity': "0.5",
                    });
                    __VLS_asFunctionalElement1(__VLS_intrinsics.g, __VLS_intrinsics.g)({
                        'data-part': "series",
                        'data-inspected': true,
                        'data-series-index': (readout.value.entry.seriesIndex),
                        'data-marker': (readout.value.entry.marker),
                    });
                    __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                        'data-part': "marker",
                        'data-inspected': true,
                        ...(readout.value.entry.attributes),
                    });
                }
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    ...{ onPointerleave: (__VLS_unwrap(onAreaPointerleave, {})) },
                    ref: "band",
                    'data-part': "readout-band",
                    ...{ style: (__VLS_unwrap(bandStyle, {})) },
                });
                if (readout.value && readoutVisible.value) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                        ref: "readout",
                        'data-part': "readout",
                        'aria-hidden': "true",
                        'data-side': (readout.value.side),
                        ...{ style: (readout.value.style) },
                    });
                    const __VLS_24 = __VLS_asFunctionalSlot(__VLS_slots.readout);
                    __VLS_24({
                        ...(readout.value.slot),
                    });
                    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                        'data-part': "readout-heading",
                    });
                    (readout.value.slot.point.label);
                    const __VLS_25 = __VLS_tryAsConstant((readout.value.slot.measures));
                    for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_25))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                            key: (entry.axis),
                            'data-part': "readout-row",
                        });
                        (entry.label);
                        (entry.text);
                        // @ts-ignore
                        [drawing, drawing, readout, readout, readout, readout, readout, readout, readout, readout, readout, readout, readout, readout, onAreaPointerleave, bandStyle, readoutVisible,];
                    }
                    if (readout.value.slot.overlapping) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                            'data-part': "readout-overlap",
                        });
                        (text.value.overlapping(readout.value.slot.overlapping));
                    }
                }
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    ...{ onClick: (__VLS_unwrap(reset, {})) },
                    ref: "grid",
                    role: "grid",
                    'data-part': "grid",
                    'aria-label': (__VLS_ctx.label),
                    'aria-readonly': "true",
                    'aria-rowcount': (rows.value.length),
                    'aria-colcount': (__VLS_unwrap(columnCount, {})),
                    'aria-describedby': (__VLS_unwrap(summaryId, {})),
                    'data-press-activates': (pressActivates.value ? '' : undefined),
                    ...{ style: (__VLS_unwrap(gridStyle, {})) },
                });
                (__VLS_unwrap(gridListeners, {}));
                const __VLS_26 = __VLS_tryAsConstant((rows.value));
                for (const [row] of __VLS_vFor(__VLS_nonNull(__VLS_26))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                        key: (row.key),
                        role: "row",
                        'data-part': "row",
                        'aria-rowindex': (row.rowIndex + 1),
                        'aria-label': (row.label),
                        'data-series-index': (row.seriesIndex),
                    });
                    const __VLS_27 = __VLS_tryAsConstant((row.positions));
                    for (const [{ key, position }, place] of __VLS_vFor(__VLS_nonNull(__VLS_27))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
                            key: (key),
                            ref: (__VLS_unwrap(cellRef, {})(row.key, key)),
                            role: "gridcell",
                            'data-part': "cell",
                            'aria-colindex': (place + 1),
                            'aria-label': (cells.value[position]?.name),
                            'aria-current': (openedKey.value === key ? 'true' : undefined),
                            tabindex: (tabStopKey.value === __VLS_unwrap(slotKey, {})(row.key, key) ? 0 : -1),
                            'data-activatable': (cells.value[position]?.activatable ? '' : undefined),
                            'data-opened': (openedKey.value === key ? '' : undefined),
                            'data-inspected': (inspectedKey.value === __VLS_unwrap(slotKey, {})(row.key, key) ? '' : undefined),
                            'data-focus-visible': (focusVisibleKey.value === __VLS_unwrap(slotKey, {})(row.key, key) ? '' : undefined),
                            ...{ style: (cellStyles.value[position]) },
                            ...{ style: {} },
                        });
                        // @ts-ignore
                        [text, summaryId, readout, readout, reset, label, rows, rows, columnCount, pressActivates, gridStyle, gridListeners, cellRef, cells, cells, openedKey, openedKey, tabStopKey, slotKey, slotKey, slotKey, inspectedKey, focusVisibleKey, cellStyles,];
                    }
                    // @ts-ignore
                    [];
                }
            }
            if (!allHidden.value && __VLS_ctx.valuesTable === 'toggle') {
                __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                    ...{ onClick: (__VLS_unwrap(toggleTable, {})) },
                    ref: "toggle",
                    type: "button",
                    'data-part': "table-toggle",
                    'aria-expanded': (tableOpen.value ? 'true' : 'false'),
                    'aria-controls': (__VLS_unwrap(tableId, {})),
                    'data-open': (tableOpen.value ? '' : undefined),
                });
                (tableOpen.value ? text.value.hideTable : text.value.showTable);
            }
            if (!allHidden.value && tableShown.value) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.table, __VLS_intrinsics.table)({
                    id: (__VLS_unwrap(tableId, {})),
                    'data-part': "table",
                });
                __VLS_asFunctionalElement1(__VLS_intrinsics.caption, __VLS_intrinsics.caption)({});
                (text.value.tableCaption(__VLS_ctx.label));
                __VLS_asFunctionalElement1(__VLS_intrinsics.thead, __VLS_intrinsics.thead)({});
                __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({});
                if (fullIndex.value.series.length > 1) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
                        scope: "col",
                    });
                    (text.value.legendLabel);
                }
                __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
                    scope: "col",
                });
                (text.value.pointColumn);
                const __VLS_28 = __VLS_tryAsConstant((__VLS_unwrap(axes, {})));
                for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_28))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
                        key: (entry.axis),
                        scope: "col",
                    });
                    (entry.label);
                    // @ts-ignore
                    [text, text, text, text, text, fullIndex, allHidden, allHidden, label, valuesTable, toggleTable, tableOpen, tableOpen, tableOpen, tableId, tableId, tableShown, axes,];
                }
                __VLS_asFunctionalElement1(__VLS_intrinsics.tbody, __VLS_intrinsics.tbody)({});
                const __VLS_29 = __VLS_tryAsConstant((cells.value));
                for (const [cell] of __VLS_vFor(__VLS_nonNull(__VLS_29))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({
                        key: (cell.point.key),
                    });
                    if (fullIndex.value.series.length > 1) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({});
                        (cell.observation.series.label);
                    }
                    __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
                        scope: "row",
                    });
                    if (cell.activatable) {
                        const __VLS_30 = ChartTableAction || ChartTableAction;
                        // @ts-ignore
                        const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
                            // @ts-ignore
                            ...{ 'onPress': {} }, register: (__VLS_unwrap(tableButtonRef, {})(cell.observation.seriesKey, cell.point.key)), href: (__VLS_ctx.getValueHref?.(cell.observation)), opened: (openedKey.value === cell.point.key),
                        }));
                        const __VLS_32 = __VLS_31({
                            ...{ 'onPress': {} },
                            register: (__VLS_unwrap(tableButtonRef, {})(cell.observation.seriesKey, cell.point.key)),
                            href: (__VLS_ctx.getValueHref?.(cell.observation)),
                            opened: (openedKey.value === cell.point.key),
                        }, ...__VLS_functionalComponentArgsRest(__VLS_31));
                        let __VLS_35;
                        const __VLS_36 = {
                            /** @type {typeof __VLS_35.press} */
                            onPress: (...[$event]) => {
                                void $event;
                                if (!(!isEmpty.value))
                                    throw 0;
                                if (!(!allHidden.value && tableShown.value))
                                    throw 0;
                                if (!(cell.activatable))
                                    throw 0;
                                return (__VLS_unwrap(onTableButtonClick, {})(cell.observation.seriesKey, cell.point.key));
                                // @ts-ignore
                                [fullIndex, cells, openedKey, tableButtonRef, getValueHref, onTableButtonClick,];
                            },
                        };
                        void __VLS_36;
                        var __VLS_33;
                        var __VLS_34;
                        const { default: __VLS_37 } = __VLS_nonNull(__VLS_33.slots);
                        (cell.point.label);
                        const __VLS_38 = GhostVisuallyHidden || GhostVisuallyHidden;
                        // @ts-ignore
                        const __VLS_39 = __VLS_asFunctionalComponent1(__VLS_38, new __VLS_38({
                        // @ts-ignore
                        }));
                        const __VLS_40 = __VLS_39({}, ...__VLS_functionalComponentArgsRest(__VLS_39));
                        var __VLS_41;
                        const { default: __VLS_43 } = __VLS_nonNull(__VLS_41.slots);
                        (text.value.tableButtonContext(cell.observation));
                        // @ts-ignore
                        [text,];
                        // @ts-ignore
                        [];
                    }
                    else {
                        (cell.point.label);
                    }
                    const __VLS_44 = __VLS_tryAsConstant((cell.measures));
                    for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_44))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({
                            key: (entry.axis),
                        });
                        (entry.text);
                        // @ts-ignore
                        [];
                    }
                    // @ts-ignore
                    [];
                }
            }
        }
        else {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ref: "empty",
                'data-part': "empty",
                tabindex: "-1",
            });
            const __VLS_46 = __VLS_asFunctionalSlot(__VLS_slots.empty);
            __VLS_46({});
            (__VLS_unwrap(emptyText, {}));
        }
        const __VLS_47 = GhostVisuallyHidden || GhostVisuallyHidden;
        // @ts-ignore
        const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
            // @ts-ignore
            dataPart: "status", role: "status",
        }));
        const __VLS_49 = __VLS_48({
            dataPart: "status",
            role: "status",
        }, ...__VLS_functionalComponentArgsRest(__VLS_48));
        var __VLS_50;
        const { default: __VLS_52 } = __VLS_nonNull(__VLS_50.slots);
        (__VLS_unwrap(statusMessage, {}));
        // @ts-ignore
        [emptyText, statusMessage,];
        // @ts-ignore
        [];
        return {};
    };
    void [__VLS_template];
    return {};
})()) => ({}));
export default {};
