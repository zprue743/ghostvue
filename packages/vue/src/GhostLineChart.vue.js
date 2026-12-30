import { asMeasured, percent, slotKey, DASH_ARRAY, MARKER_BOX, indexChart as indexLineChart, isOpenMarker, isValidDomain, keepReferenceBands, keepReferenceLines, markerPath, observationAt, pointRatios, px, seriesCues, LINE_CHART_GEOMETRY, at, drawLineChart, keepReferencePoints, } from '@ghostvue/core/chart-parts';
import { computed, onMounted, shallowRef, useTemplateRef, watch, } from 'vue';
import ChartTableAction from './ChartTableAction.vue';
import { refKey } from './chart-model';
import { logGhostCode } from './dev-codes';
import { useConfigMessages } from './ghost-config-provider';
import GhostVisuallyHidden from './GhostVisuallyHidden.vue';
import { insideMarkerBox, inspectAt, readGeometry, resolveLineChartMessages, resolvePress, } from './line-chart-model';
import { useChartInteraction, useChartMeasurement, useChartValues, useChartValuesTable, warnAboutChartData, warnAboutReferences, } from './use-chart-interaction';
import { useChartLegend } from './use-chart-legend';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    /*
     * Headless GhostLineChart (docs/components/line-chart-spec.md). The drawing
     * is a decorative, `aria-hidden` native SVG; interaction and semantics live
     * in a positioned HTML grid layer over it, with series as rows and points as
     * cells (spec L3). The grid holds one roving Tab stop. Cells have no
     * listeners: pointer, click and key handling is delegated to the grid.
     *
     * Every pixel coordinate comes from one layout per data or size change. HTML
     * boxes are positioned in percentages of that layout and the SVG scales
     * with `preserveAspectRatio="none"`, so the server layout at `initialSize`
     * scales into the real box until the first measurement replaces it.
     *
     * Native attributes, `class` and `style` fall through to the root.
     */
    const props = withDefaults(defineProps(), {
        xLabel: undefined,
        yLabel: undefined,
        yDomain: undefined,
        pointPosition: undefined,
        curve: 'linear',
        area: false,
        referenceLines: () => [],
        referenceBands: () => [],
        referencePoints: () => [],
        formatValue: undefined,
        locale: undefined,
        dir: undefined,
        activatable: false,
        getValueHref: undefined,
        openedPoint: undefined,
        directLabels: 'auto',
        narrowBelow: 480,
        valuesTable: 'toggle',
        valuesTableOpen: undefined,
        defaultValuesTableOpen: false,
        initialSize: () => ({ width: 640, height: 320 }),
        interactiveLegend: false,
        hiddenSeries: undefined,
        defaultHiddenSeries: () => [],
        linkedPoint: undefined,
        messages: undefined,
    });
    const configMessages = useConfigMessages('lineChart', () => props.messages);
    const emit = defineEmits();
    const __VLS_slots = defineSlots();
    void __VLS_slots;
    const baseId = useGhostId('ghost-line-chart');
    const summaryId = computed(() => `${baseId.value}-summary`);
    const tableId = computed(() => `${baseId.value}-table`);
    const plotRef = useTemplateRef('plot');
    const gridRef = useTemplateRef('grid');
    const readoutRef = useTemplateRef('readout');
    const emptyRef = useTemplateRef('empty');
    const toggleRef = useTemplateRef('toggle');
    const rootRef = useTemplateRef('root');
    const bandRef = useTemplateRef('band');
    const text = computed(() => resolveLineChartMessages(configMessages.value));
    // ---- Data ------------------------------------------------------------------------------
    const fullIndex = computed(() => indexLineChart(props.series, props.points));
    const isEmpty = computed(() => fullIndex.value.series.length === 0 || fullIndex.value.points.length === 0);
    const { index, hiddenSeries: hiddenEntries, allHidden, dimmed, itemAttributes, toolbarListeners, } = useChartLegend({
        all: fullIndex,
        interactive: () => props.interactiveLegend,
        hidden: () => props.hiddenSeries,
        defaultHidden: props.defaultHiddenSeries,
        onChange: (hidden) => {
            emit('update:hiddenSeries', hidden);
        },
        dir: () => dir.value,
    });
    /* Shown in place of the grid, and announced when focus goes there. */
    const emptyText = computed(() => allHidden.value ? text.value.allHidden : text.value.empty);
    /* Apart from the layout, so a resize does not call the application again. */
    const placement = computed(() => props.pointPosition
        ? pointRatios(fullIndex.value.points, props.pointPosition)
        : {});
    const { formatMeasured, formatNumber, isActivatable, tableHref } = useChartValues(props);
    const referenceLines = computed(() => keepReferenceLines(props.referenceLines));
    const referenceBands = computed(() => keepReferenceBands(props.referenceBands));
    const referencePoints = computed(() => keepReferencePoints(props.referencePoints, index.value));
    // ---- Size, geometry and direction ------------------------------------------------------
    const { size, geometry, dir, measure } = useChartMeasurement({
        elements: { root: rootRef, plot: plotRef },
        dir: () => props.dir,
        initialSize: props.initialSize,
        defaultGeometry: LINE_CHART_GEOMETRY,
        readGeometry,
    });
    const layoutMode = computed(() => size.value.width < props.narrowBelow ? 'narrow' : 'wide');
    // A stylesheet can size labels per `data-layout`, which no resize would report.
    watch(layoutMode, measure, { flush: 'post' });
    const showDirectLabels = computed(() => props.directLabels === 'always' ||
        (props.directLabels === 'auto' && layoutMode.value === 'wide'));
    const plan = computed(() => drawLineChart(props, {
        ...size.value,
        index: index.value,
        geometry: geometry.value,
        dir: dir.value,
        ratios: placement.value.ratios,
        directLabels: showDirectLabels.value,
        referenceLines: referenceLines.value,
        referenceBands: referenceBands.value,
        marks: referencePoints.value,
        markWidths: markWidths.value,
        formatValue: formatNumber,
    }));
    const drawing = computed(() => plan.value.drawing);
    /** Position and size of a box inside an area, both in layout pixels. */
    function percentBox(box, area) {
        return {
            left: percent(box.left - area.left, area.width),
            top: percent(box.top - area.top, area.height),
            width: percent(box.width, area.width),
            height: percent(box.height, area.height),
        };
    }
    const rows = computed(() => {
        const idx = index.value;
        const { frame, centers } = plan.value;
        const { region } = frame;
        const messages = text.value;
        return idx.series.map((series, rowIndex) => ({
            ...at(drawing.value.series, rowIndex),
            series,
            cells: idx.points.map((point, pointIndex) => {
                const observation = observationAt(idx, rowIndex, pointIndex);
                const measured = asMeasured(observation);
                const valueText = measured ? formatMeasured(measured) : messages.noData;
                const center = centers[rowIndex]?.[pointIndex];
                const box = center
                    ? {
                        left: center.x - MARKER_BOX / 2,
                        top: center.y - MARKER_BOX / 2,
                        width: MARKER_BOX,
                        height: MARKER_BOX,
                    }
                    : {
                        ...frame.column(pointIndex),
                        top: region.top,
                        height: region.height,
                    };
                return {
                    key: slotKey(series.key, point.key),
                    pointKey: point.key,
                    observation,
                    valueText,
                    name: messages.cellName(observation, valueText),
                    activatable: measured !== undefined && isActivatable(measured),
                    style: percentBox(box, region),
                };
            }),
        }));
    });
    const anyActivatable = computed(() => rows.value.some((row) => row.cells.some((cell) => cell.activatable)));
    /* The drawing is aria-hidden, so this is the only text the lines have. */
    const referenceTexts = computed(() => {
        const messages = text.value;
        const lines = referenceLines.value.map((line) => ({
            line,
            valueText: formatNumber(line.value),
        }));
        const bands = referenceBands.value.map((band) => ({
            band,
            fromText: formatNumber(band.from),
            toText: formatNumber(band.to),
        }));
        const marks = referencePoints.value;
        return [
            lines.length > 0 && {
                part: 'lines',
                text: messages.referenceLineSummary(lines),
            },
            bands.length > 0 && {
                part: 'bands',
                text: messages.referenceBandSummary(bands),
            },
            marks.length > 0 && {
                part: 'points',
                text: messages.referencePointSummary(marks),
            },
        ].filter((entry) => entry !== false);
    });
    const summaryText = computed(() => [
        // With every series hidden, the text in place of the grid says so.
        ...(allHidden.value
            ? []
            : [
                text.value.summary({
                    series: index.value.series,
                    points: index.value.points,
                }),
                anyActivatable.value && text.value.activateHint,
                ...referenceTexts.value.map((entry) => entry.text),
            ]),
        hiddenEntries.value.length > 0 &&
            text.value.hiddenSummary(hiddenEntries.value),
    ]
        .filter(Boolean)
        .join(' '));
    const legend = computed(() => fullIndex.value.series.map((series, seriesIndex) => ({
        ...seriesCues(series, seriesIndex),
        series,
        seriesIndex,
    })));
    const openedKey = computed(() => refKey(props.openedPoint));
    // ---- Drawing ---------------------------------------------------------------------------
    /* Widths of the drawn labels of the marked points, which decide their side and
     * line. Empty on the server and in the first render. */
    const markWidths = shallowRef([]);
    function measureMarks() {
        const labels = plotRef.value?.querySelectorAll('[data-part="reference-point-label"]') ?? [];
        const widths = Array.from(labels, (label) => 
        // Not in a test DOM. Unlike a box on the page, free of any transform.
        'getComputedTextLength' in label ? label.getComputedTextLength() : 0);
        if (String(widths) !== String(markWidths.value))
            markWidths.value = widths;
    }
    onMounted(measureMarks);
    watch([referencePoints, size, geometry], measureMarks, { flush: 'post' });
    const gridStyle = computed(() => ({
        position: 'absolute',
        ...percentBox(drawing.value.region, { ...drawing.value, left: 0, top: 0 }),
        touchAction: 'pan-y',
    }));
    const bandStyle = computed(() => {
        const { region, height } = drawing.value;
        return {
            position: 'absolute',
            left: '0',
            right: '0',
            top: '0',
            height: percent(region.top, height),
        };
    });
    // ---- Interaction -----------------------------------------------------------------------
    const { tabStopKey, focusVisibleKey, cellRef, tableButtonRef, statusMessage, pressActivates, inspected, inspectedKey, readoutVisible, gridListeners, onAreaPointerleave, onTableButtonClick, focusPoint, focusPlot, } = useChartInteraction({
        index,
        dir,
        elements: {
            plot: plotRef,
            grid: gridRef,
            readout: readoutRef,
            empty: emptyRef,
            tableToggle: toggleRef,
        },
        layoutSize: () => drawing.value,
        inspectAt: (x, y) => inspectAt(plan.value.frame, plan.value.centers, x, y),
        resolvePress: (x, y, focused) => {
            const { frame, centers } = plan.value;
            const resolved = resolvePress(frame, centers, x, y, focused);
            return {
                ...resolved,
                inside: insideMarkerBox(centers, resolved, x, y),
                onFocused: resolved.rule !== 3,
            };
        },
        isActivatable,
        messages: () => ({ ...text.value, empty: emptyText.value }),
        onActivate: (activation) => {
            emit('activate', activation);
        },
        linkedPoint: () => props.linkedPoint,
        onInspect: (ref) => {
            emit('inspect', ref);
        },
        // The readout band sits directly above the grid, so a pointer can move onto it.
        keepsInspection: (target) => (gridRef.value?.contains(target) ?? false) ||
            (bandRef.value?.contains(target) ?? false),
    });
    // ---- Readout ---------------------------------------------------------------------------
    const readout = computed(() => {
        const slot = inspected.value;
        if (!slot)
            return undefined;
        const idx = index.value;
        const point = idx.points[slot.pointIndex];
        const active = idx.series[slot.seriesIndex];
        if (!point || !active)
            return undefined;
        const readoutRows = rows.value.map((row) => {
            const cell = row.cells[slot.pointIndex];
            return {
                series: row.series,
                seriesIndex: row.seriesIndex,
                value: cell?.observation.value,
                text: cell?.valueText ?? text.value.noData,
                marker: row.marker,
                dash: row.dash,
            };
        });
        const { frame: layout } = plan.value;
        const x = layout.x(slot.pointIndex);
        const fromStart = layout.dir === 'rtl' ? layout.width - x : x;
        return {
            point,
            rows: readoutRows,
            activeSeriesKey: active.key,
            guideX: px(x),
            side: fromStart <= layout.width / 2 ? 'start' : 'end',
            style: { '--ghost-line-chart-readout-x': percent(x, layout.width) },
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
    const tableRows = computed(() => index.value.points.map((point, pointIndex) => ({
        key: point.key,
        point,
        cells: rows.value.flatMap((row) => {
            const cell = row.cells[pointIndex];
            if (!cell)
                return [];
            return [
                {
                    key: row.key,
                    cell,
                    context: text.value.tableButtonContext(cell.observation),
                },
            ];
        }),
    })));
    // ---- Development warnings --------------------------------------------------------------
    if (process.env.NODE_ENV !== 'production') {
        warnAboutChartData({
            input: () => [props.series, props.points],
            codes: {
                duplicateKey: 'GHOST112',
                duplicateValue: 'GHOST113',
                droppedValue: 'GHOST114',
                outsideDomain: 'GHOST115',
                invalidDomain: 'GHOST116',
            },
            index,
            domain: () => props.yDomain,
            size: ['GhostLineChart', 260],
            isUsableDomain: isValidDomain,
            isOutside: (_slot, value, [low, high]) => value < low || value > high,
        });
        watch(() => placement.value.invalid?.key, (key) => {
            if (key !== undefined)
                logGhostCode('GHOST119', { key });
        }, { immediate: true });
        watch([() => props.area, () => props.yDomain], ([area, domain]) => {
            if (!area || !isValidDomain(domain))
                return;
            const [low, high] = domain;
            if (low > 0 || high < 0)
                logGhostCode('GHOST120', { low: String(low), high: String(high) });
        }, { immediate: true });
        warnAboutReferences({
            codes: { line: 'GHOST117', band: 'GHOST121', outside: 'GHOST118' },
            lines: () => props.referenceLines,
            bands: () => props.referenceBands,
            domain: () => (isValidDomain(props.yDomain) ? props.yDomain : undefined),
        });
        watch([() => props.referencePoints, index], ([marks, { pointPosition }]) => {
            marks.forEach((mark, position) => {
                const known = pointPosition.has(mark.pointKey);
                if (known && mark.label.trim() !== '')
                    return;
                logGhostCode('GHOST121', {
                    prop: 'referencePoints',
                    position: String(position),
                    problem: known
                        ? 'an empty label'
                        : `the unknown point key "${mark.pointKey}"`,
                });
            });
        }, { immediate: true });
    }
    // ---- Exposed ---------------------------------------------------------------------------
    let __VLS_exposed;
    defineExpose({ focusPoint, focusPlot });
    const __VLS_defaults = {
        xLabel: undefined,
        yLabel: undefined,
        yDomain: undefined,
        pointPosition: undefined,
        curve: 'linear',
        area: false,
        referenceLines: () => [],
        referenceBands: () => [],
        referencePoints: () => [],
        formatValue: undefined,
        locale: undefined,
        dir: undefined,
        activatable: false,
        getValueHref: undefined,
        openedPoint: undefined,
        directLabels: 'auto',
        narrowBelow: 480,
        valuesTable: 'toggle',
        valuesTableOpen: undefined,
        defaultValuesTableOpen: false,
        initialSize: () => ({ width: 640, height: 320 }),
        interactiveLegend: false,
        hiddenSeries: undefined,
        defaultHiddenSeries: () => [],
        linkedPoint: undefined,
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
        __VLS_withDotValue(legend, {});
        __VLS_withDotValue(text, {});
        __VLS_withDotValue(DASH_ARRAY, {});
        __VLS_withDotValue(allHidden, {});
        __VLS_withDotValue(drawing, {});
        __VLS_withDotValue(rows, {});
        __VLS_withDotValue(readout, {});
        __VLS_withDotValue(readoutVisible, {});
        __VLS_withDotValue(index, {});
        __VLS_withDotValue(pressActivates, {});
        __VLS_withDotValue(openedKey, {});
        __VLS_withDotValue(tabStopKey, {});
        __VLS_withDotValue(inspectedKey, {});
        __VLS_withDotValue(focusVisibleKey, {});
        __VLS_withDotValue(tableOpen, {});
        __VLS_withDotValue(tableShown, {});
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ref: "root",
            ...{ class: "ghost-line-chart" },
            'data-part': "root",
            'data-ghost-line-chart': true,
            'data-layout': (__VLS_unwrap(layoutMode, {})),
            'data-dir': (__VLS_unwrap(dir, {})),
        });
        /** @type {__VLS_StyleScopedClasses['ghost-line-chart']} */ ;
        if (!isEmpty.value) {
            if (__VLS_ctx.interactiveLegend || legend.value.length > 1) {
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
                const __VLS_6 = __VLS_tryAsConstant((legend.value));
                for (const [row] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
                    const __VLS_7 = (__VLS_ctx.interactiveLegend ? 'button' : 'li');
                    // @ts-ignore
                    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
                        // @ts-ignore
                        key: (row.series.key), ...(__VLS_unwrap(itemAttributes, {})(row.series)), dataPart: "legend-item", dataSeriesIndex: (row.seriesIndex), dataMarker: (row.marker), dataDash: (row.dash),
                    }));
                    const __VLS_9 = __VLS_8({
                        key: (row.series.key),
                        ...(__VLS_unwrap(itemAttributes, {})(row.series)),
                        dataPart: "legend-item",
                        dataSeriesIndex: (row.seriesIndex),
                        dataMarker: (row.marker),
                        dataDash: (row.dash),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
                    var __VLS_10;
                    const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
                    __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
                        'data-part': "legend-sample",
                        'aria-hidden': "true",
                        focusable: "false",
                        width: "28",
                        height: "12",
                        viewBox: "0 0 28 12",
                    });
                    __VLS_asFunctionalElement1(__VLS_intrinsics.line)({
                        x1: "0",
                        y1: "6",
                        x2: "28",
                        y2: "6",
                        stroke: "currentColor",
                        'stroke-width': "2",
                        'stroke-dasharray': (DASH_ARRAY.value[row.dash]),
                    });
                    __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                        d: (__VLS_unwrap(markerPath, {})(row.marker, 14, 6)),
                        fill: (__VLS_unwrap(isOpenMarker, {})(row.marker) ? 'none' : 'currentColor'),
                        stroke: "currentColor",
                        'stroke-width': "1.5",
                    });
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
                    (row.series.label);
                    // @ts-ignore
                    [layoutMode, dir, isEmpty, interactiveLegend, interactiveLegend, interactiveLegend, interactiveLegend, interactiveLegend, legend, legend, text, toolbarListeners, itemAttributes, DASH_ARRAY, markerPath, isOpenMarker,];
                    // @ts-ignore
                    [];
                }
                // @ts-ignore
                [];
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
            [summaryId, summaryText,];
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
                    viewBox: (drawing.value.viewBox),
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
                    __VLS_asFunctionalElement1(__VLS_intrinsics.line)({
                        key: (`grid-${tick.key}`),
                        'data-part': "gridline",
                        x1: (drawing.value.region.left),
                        x2: (drawing.value.regionRight),
                        y1: (tick.y),
                        y2: (tick.y),
                        stroke: "currentColor",
                        'stroke-opacity': "0.15",
                    });
                    // @ts-ignore
                    [allHidden, emptyText, drawing, drawing, drawing, drawing,];
                }
                const __VLS_20 = __VLS_tryAsConstant((drawing.value.yTicks));
                for (const [tick] of __VLS_vFor(__VLS_nonNull(__VLS_20))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.text, __VLS_intrinsics.text)({
                        key: (`tick-${tick.key}`),
                        'data-part': "tick",
                        x: (drawing.value.yTickX),
                        y: (tick.y),
                        'text-anchor': (drawing.value.yTickAnchor),
                        'dominant-baseline': "middle",
                        fill: "currentColor",
                    });
                    (tick.text);
                    // @ts-ignore
                    [drawing, drawing, drawing,];
                }
                if (drawing.value.yTitle && __VLS_ctx.yLabel) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.text, __VLS_intrinsics.text)({
                        'data-part': "axis-title",
                        x: (drawing.value.yTitle.x),
                        y: (drawing.value.yTitle.y),
                        transform: (`rotate(${drawing.value.yTitle.rotate} ${drawing.value.yTitle.x} ${drawing.value.yTitle.y})`),
                        'text-anchor': "middle",
                        'dominant-baseline': "middle",
                        fill: "currentColor",
                    });
                    (__VLS_ctx.yLabel);
                }
                __VLS_asFunctionalElement1(__VLS_intrinsics.g, __VLS_intrinsics.g)({
                    'data-part': "axis-x",
                });
                const __VLS_21 = __VLS_tryAsConstant((drawing.value.xTicks));
                for (const [tick] of __VLS_vFor(__VLS_nonNull(__VLS_21))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.text, __VLS_intrinsics.text)({
                        key: (tick.key),
                        'data-part': "tick",
                        x: (tick.x),
                        y: (drawing.value.xTickY),
                        'text-anchor': "middle",
                        fill: "currentColor",
                    });
                    (tick.text);
                    // @ts-ignore
                    [drawing, drawing, drawing, drawing, drawing, drawing, drawing, drawing, yLabel, yLabel,];
                }
                if (drawing.value.xTitle && __VLS_ctx.xLabel) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.text, __VLS_intrinsics.text)({
                        'data-part': "axis-title",
                        x: (drawing.value.xTitle.x),
                        y: (drawing.value.xTitle.y),
                        'text-anchor': "middle",
                        fill: "currentColor",
                    });
                    (__VLS_ctx.xLabel);
                }
                __VLS_asFunctionalElement1(__VLS_intrinsics.line)({
                    'data-part': "baseline",
                    x1: (drawing.value.region.left),
                    x2: (drawing.value.regionRight),
                    y1: (drawing.value.baselineY),
                    y2: (drawing.value.baselineY),
                    stroke: "currentColor",
                });
                const __VLS_22 = __VLS_tryAsConstant((drawing.value.bands));
                for (const [band] of __VLS_vFor(__VLS_nonNull(__VLS_22))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                        key: (band.index),
                    });
                    __VLS_asFunctionalElement1(__VLS_intrinsics.g, __VLS_intrinsics.g)({
                        'data-part': "reference-band",
                        'data-reference-index': (band.index),
                    });
                    __VLS_asFunctionalElement1(__VLS_intrinsics.rect)({
                        x: (drawing.value.region.left),
                        y: (band.y),
                        width: (drawing.value.region.width),
                        height: (band.height),
                        fill: "currentColor",
                        'fill-opacity': "0.08",
                    });
                    const __VLS_23 = __VLS_tryAsConstant((band.ends));
                    for (const [end] of __VLS_vFor(__VLS_nonNull(__VLS_23))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.line)({
                            key: (end),
                            x1: (drawing.value.region.left),
                            x2: (drawing.value.regionRight),
                            y1: (end),
                            y2: (end),
                            stroke: "currentColor",
                            'stroke-width': "1",
                        });
                        // @ts-ignore
                        [drawing, drawing, drawing, drawing, drawing, drawing, drawing, drawing, drawing, drawing, drawing, drawing, xLabel, xLabel,];
                    }
                    // @ts-ignore
                    [];
                }
                const __VLS_24 = __VLS_tryAsConstant((drawing.value.series));
                for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_24))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                        key: (entry.key),
                    });
                    const __VLS_25 = __VLS_tryAsConstant((entry.areas));
                    for (const [d, runIndex] of __VLS_vFor(__VLS_nonNull(__VLS_25))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                            key: (runIndex),
                            'data-part': "area",
                            'data-dimmed': (__VLS_unwrap(dimmed, {})(entry.key)),
                            'data-series-index': (entry.seriesIndex),
                            d: (d),
                            fill: "currentColor",
                            'fill-opacity': "0.15",
                        });
                        // @ts-ignore
                        [drawing, dimmed,];
                    }
                    // @ts-ignore
                    [];
                }
                const __VLS_26 = __VLS_tryAsConstant((drawing.value.references));
                for (const [reference] of __VLS_vFor(__VLS_nonNull(__VLS_26))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                        key: (reference.index),
                    });
                    __VLS_asFunctionalElement1(__VLS_intrinsics.line)({
                        'data-part': "reference-line",
                        'data-reference-index': (reference.index),
                        x1: (drawing.value.region.left),
                        x2: (drawing.value.regionRight),
                        y1: (reference.y),
                        y2: (reference.y),
                        stroke: "currentColor",
                        'stroke-width': "1",
                        'stroke-dasharray': "12 4",
                    });
                    // @ts-ignore
                    [drawing, drawing, drawing,];
                }
                const __VLS_27 = __VLS_tryAsConstant((drawing.value.marks));
                for (const [mark, markIndex] of __VLS_vFor(__VLS_nonNull(__VLS_27))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                        key: (markIndex),
                    });
                    __VLS_asFunctionalElement1(__VLS_intrinsics.line)({
                        'data-part': "reference-point",
                        'data-reference-index': (markIndex),
                        x1: (mark.x),
                        x2: (mark.x),
                        y1: (drawing.value.region.top),
                        y2: (drawing.value.regionBottom),
                        stroke: "currentColor",
                        'stroke-width': "1",
                        'stroke-dasharray': "2 4",
                    });
                    // @ts-ignore
                    [drawing, drawing, drawing,];
                }
                const __VLS_28 = __VLS_tryAsConstant((drawing.value.series));
                for (const [entry, rowIndex] of __VLS_vFor(__VLS_nonNull(__VLS_28))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.g, __VLS_intrinsics.g)({
                        key: (entry.key),
                        'data-part': "series",
                        'data-dimmed': (__VLS_unwrap(dimmed, {})(entry.key)),
                        'data-series-index': (entry.seriesIndex),
                        'data-marker': (entry.marker),
                        'data-dash': (entry.dash),
                    });
                    const __VLS_29 = __VLS_tryAsConstant((entry.lines));
                    for (const [d, runIndex] of __VLS_vFor(__VLS_nonNull(__VLS_29))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                            key: (runIndex),
                            'data-part': "line",
                            d: (d),
                            fill: "none",
                            stroke: "currentColor",
                            'stroke-width': "2",
                            'stroke-linejoin': "round",
                            'stroke-linecap': "round",
                            'stroke-dasharray': (entry.dashArray),
                        });
                        // @ts-ignore
                        [drawing, dimmed,];
                    }
                    const __VLS_30 = __VLS_tryAsConstant((entry.points));
                    for (const [point] of __VLS_vFor(__VLS_nonNull(__VLS_30))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                            key: (point.key),
                            'data-part': "marker",
                            d: (point.d),
                            fill: (entry.open ? 'none' : 'currentColor'),
                            stroke: "currentColor",
                            'stroke-width': "1.5",
                            'data-activatable': (rows.value[rowIndex]?.cells[point.pointIndex]?.activatable
                                ? ''
                                : undefined),
                            'data-isolated': (point.isolated ? '' : undefined),
                            'data-clipped': (point.clipped ? '' : undefined),
                        });
                        // @ts-ignore
                        [rows,];
                    }
                    // @ts-ignore
                    [];
                }
                const __VLS_31 = __VLS_tryAsConstant((drawing.value.bands));
                for (const [band] of __VLS_vFor(__VLS_nonNull(__VLS_31))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.text, __VLS_intrinsics.text)({
                        key: (band.index),
                        'data-part': "reference-band-label",
                        'data-reference-index': (band.index),
                        x: (drawing.value.referenceLabelX),
                        y: (band.labelY),
                        'text-anchor': (drawing.value.labelAnchor),
                        'dominant-baseline': "middle",
                        fill: "currentColor",
                        stroke: "Canvas",
                        'stroke-width': "3",
                        'paint-order': "stroke",
                    });
                    (band.label);
                    // @ts-ignore
                    [drawing, drawing, drawing,];
                }
                const __VLS_32 = __VLS_tryAsConstant((drawing.value.references));
                for (const [reference] of __VLS_vFor(__VLS_nonNull(__VLS_32))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.text, __VLS_intrinsics.text)({
                        key: (reference.index),
                        'data-part': "reference-label",
                        'data-reference-index': (reference.index),
                        x: (drawing.value.referenceLabelX),
                        y: (reference.labelY),
                        'text-anchor': (drawing.value.labelAnchor),
                        'dominant-baseline': "middle",
                        fill: "currentColor",
                        stroke: "Canvas",
                        'stroke-width': "3",
                        'paint-order': "stroke",
                    });
                    (reference.label);
                    // @ts-ignore
                    [drawing, drawing, drawing,];
                }
                const __VLS_33 = __VLS_tryAsConstant((drawing.value.marks));
                for (const [mark, markIndex] of __VLS_vFor(__VLS_nonNull(__VLS_33))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.text, __VLS_intrinsics.text)({
                        key: (markIndex),
                        'data-part': "reference-point-label",
                        'data-reference-index': (markIndex),
                        x: (mark.labelX),
                        y: (mark.labelY),
                        'text-anchor': (mark.anchor),
                        'dominant-baseline': "middle",
                        fill: "currentColor",
                        stroke: "Canvas",
                        'stroke-width': "3",
                        'paint-order': "stroke",
                    });
                    (mark.label);
                    // @ts-ignore
                    [drawing,];
                }
                if (readout.value) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.line)({
                        'data-part': "guide",
                        x1: (readout.value.guideX),
                        x2: (readout.value.guideX),
                        y1: (drawing.value.region.top),
                        y2: (drawing.value.regionBottom),
                        stroke: "currentColor",
                        'stroke-opacity': "0.5",
                    });
                }
                const __VLS_34 = __VLS_tryAsConstant((drawing.value.directLabels));
                for (const [directLabel] of __VLS_vFor(__VLS_nonNull(__VLS_34))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.text, __VLS_intrinsics.text)({
                        key: (directLabel.key),
                        'data-part': "direct-label",
                        'data-dimmed': (__VLS_unwrap(dimmed, {})(directLabel.key)),
                        'data-series-index': (directLabel.seriesIndex),
                        'data-marker': (directLabel.marker),
                        'data-dash': (directLabel.dash),
                        x: (directLabel.x),
                        y: (directLabel.y),
                        'text-anchor': (drawing.value.labelAnchor),
                        'dominant-baseline': "middle",
                        fill: "currentColor",
                    });
                    (directLabel.label);
                    // @ts-ignore
                    [drawing, drawing, drawing, drawing, dimmed, readout, readout, readout,];
                }
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    ...{ onPointerleave: (...[$event]) => {
                            void $event;
                            if (!(!isEmpty.value))
                                throw 0;
                            if (!!(allHidden.value))
                                throw 0;
                            return (__VLS_unwrap(onAreaPointerleave, {})($event));
                            // @ts-ignore
                            [onAreaPointerleave,];
                        } },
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
                    const __VLS_36 = __VLS_asFunctionalSlot(__VLS_slots.readout);
                    __VLS_36({
                        point: (readout.value.point),
                        rows: (readout.value.rows),
                        activeSeriesKey: (readout.value.activeSeriesKey),
                    });
                    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                        'data-part': "readout-heading",
                    });
                    (readout.value.point.label);
                    const __VLS_37 = __VLS_tryAsConstant((readout.value.rows));
                    for (const [row] of __VLS_vFor(__VLS_nonNull(__VLS_37))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                            key: (row.series.key),
                            'data-part': "readout-row",
                            'data-series-index': (row.seriesIndex),
                            'data-marker': (row.marker),
                            'data-dash': (row.dash),
                        });
                        (row.series.label);
                        (row.text);
                        // @ts-ignore
                        [readout, readout, readout, readout, readout, readout, readout, readout, bandStyle, readoutVisible,];
                    }
                }
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    ref: "grid",
                    role: "grid",
                    'data-part': "grid",
                    'aria-label': (__VLS_ctx.label),
                    'aria-readonly': "true",
                    'aria-rowcount': (rows.value.length),
                    'aria-colcount': (index.value.points.length),
                    'aria-describedby': (__VLS_unwrap(summaryId, {})),
                    'data-press-activates': (pressActivates.value ? '' : undefined),
                    ...{ style: (__VLS_unwrap(gridStyle, {})) },
                });
                (__VLS_unwrap(gridListeners, {}));
                const __VLS_38 = __VLS_tryAsConstant((rows.value));
                for (const [row, rowIndex] of __VLS_vFor(__VLS_nonNull(__VLS_38))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                        key: (row.key),
                        role: "row",
                        'data-part': "row",
                        'aria-rowindex': (rowIndex + 1),
                        'aria-label': (row.series.label),
                        'data-series-index': (row.seriesIndex),
                    });
                    const __VLS_39 = __VLS_tryAsConstant((row.cells));
                    for (const [cell, pointIndex] of __VLS_vFor(__VLS_nonNull(__VLS_39))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
                            key: (cell.pointKey),
                            ref: (__VLS_unwrap(cellRef, {})(row.key, cell.pointKey)),
                            role: "gridcell",
                            'data-part': "cell",
                            'aria-colindex': (pointIndex + 1),
                            'aria-label': (cell.name),
                            'aria-current': (openedKey.value === cell.key ? 'true' : undefined),
                            tabindex: (tabStopKey.value === cell.key ? 0 : -1),
                            'data-missing': (cell.observation.value === undefined ? '' : undefined),
                            'data-activatable': (cell.activatable ? '' : undefined),
                            'data-opened': (openedKey.value === cell.key ? '' : undefined),
                            'data-inspected': (inspectedKey.value === cell.key ? '' : undefined),
                            'data-focus-visible': (focusVisibleKey.value === cell.key ? '' : undefined),
                            ...{ style: (cell.style) },
                            ...{ style: {} },
                        });
                        // @ts-ignore
                        [summaryId, rows, rows, label, index, pressActivates, gridStyle, gridListeners, cellRef, openedKey, openedKey, tabStopKey, inspectedKey, focusVisibleKey,];
                    }
                    // @ts-ignore
                    [];
                }
            }
            if (!allHidden.value && __VLS_ctx.valuesTable === 'toggle') {
                __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                    ...{ onClick: (...[$event]) => {
                            void $event;
                            if (!(!isEmpty.value))
                                throw 0;
                            if (!(!allHidden.value && __VLS_ctx.valuesTable === 'toggle'))
                                throw 0;
                            return (__VLS_unwrap(toggleTable, {})());
                            // @ts-ignore
                            [allHidden, valuesTable, toggleTable,];
                        } },
                    ref: "toggle",
                    type: "button",
                    'data-part': "table-toggle",
                    'aria-expanded': (tableOpen.value),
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
                const __VLS_40 = __VLS_tryAsConstant((__VLS_unwrap(referenceTexts, {})));
                for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_40))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                        key: (entry.part),
                    });
                    (' ');
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        'data-part': (`caption-reference-${entry.part}`),
                    });
                    (entry.text);
                    // @ts-ignore
                    [text, text, text, allHidden, label, tableOpen, tableOpen, tableOpen, tableId, tableId, tableShown, referenceTexts,];
                }
                __VLS_asFunctionalElement1(__VLS_intrinsics.thead, __VLS_intrinsics.thead)({});
                __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({});
                __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
                    scope: "col",
                });
                (__VLS_ctx.xLabel ?? text.value.pointColumn);
                const __VLS_41 = __VLS_tryAsConstant((rows.value));
                for (const [row] of __VLS_vFor(__VLS_nonNull(__VLS_41))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
                        key: (row.key),
                        scope: "col",
                    });
                    (row.series.label);
                    // @ts-ignore
                    [text, xLabel, rows,];
                }
                __VLS_asFunctionalElement1(__VLS_intrinsics.tbody, __VLS_intrinsics.tbody)({});
                const __VLS_42 = __VLS_tryAsConstant((__VLS_unwrap(tableRows, {})));
                for (const [tableRow] of __VLS_vFor(__VLS_nonNull(__VLS_42))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({
                        key: (tableRow.key),
                    });
                    __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
                        scope: "row",
                    });
                    (tableRow.point.label);
                    if (tableRow.point.description) {
                        (tableRow.point.description);
                    }
                    const __VLS_43 = __VLS_tryAsConstant((tableRow.cells));
                    for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_43))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({
                            key: (entry.key),
                        });
                        if (entry.cell.activatable) {
                            const __VLS_44 = ChartTableAction || ChartTableAction;
                            // @ts-ignore
                            const __VLS_45 = __VLS_asFunctionalComponent1(__VLS_44, new __VLS_44({
                                // @ts-ignore
                                ...{ 'onPress': {} }, register: (__VLS_unwrap(tableButtonRef, {})(entry.key, tableRow.key)), href: (__VLS_unwrap(tableHref, {})(entry.cell.observation)), opened: (openedKey.value === entry.cell.key),
                            }));
                            const __VLS_46 = __VLS_45({
                                ...{ 'onPress': {} },
                                register: (__VLS_unwrap(tableButtonRef, {})(entry.key, tableRow.key)),
                                href: (__VLS_unwrap(tableHref, {})(entry.cell.observation)),
                                opened: (openedKey.value === entry.cell.key),
                            }, ...__VLS_functionalComponentArgsRest(__VLS_45));
                            let __VLS_49;
                            const __VLS_50 = {
                                /** @type {typeof __VLS_49.press} */
                                onPress: (...[$event]) => {
                                    void $event;
                                    if (!(!isEmpty.value))
                                        throw 0;
                                    if (!(!allHidden.value && tableShown.value))
                                        throw 0;
                                    if (!(entry.cell.activatable))
                                        throw 0;
                                    return (__VLS_unwrap(onTableButtonClick, {})(entry.key, tableRow.key));
                                    // @ts-ignore
                                    [openedKey, tableRows, tableButtonRef, tableHref, onTableButtonClick,];
                                },
                            };
                            void __VLS_50;
                            var __VLS_47;
                            var __VLS_48;
                            const { default: __VLS_51 } = __VLS_nonNull(__VLS_47.slots);
                            (entry.cell.valueText);
                            const __VLS_52 = GhostVisuallyHidden || GhostVisuallyHidden;
                            // @ts-ignore
                            const __VLS_53 = __VLS_asFunctionalComponent1(__VLS_52, new __VLS_52({
                            // @ts-ignore
                            }));
                            const __VLS_54 = __VLS_53({}, ...__VLS_functionalComponentArgsRest(__VLS_53));
                            var __VLS_55;
                            const { default: __VLS_57 } = __VLS_nonNull(__VLS_55.slots);
                            (entry.context);
                            // @ts-ignore
                            [];
                            // @ts-ignore
                            [];
                        }
                        else {
                            (entry.cell.valueText);
                        }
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
            const __VLS_59 = __VLS_asFunctionalSlot(__VLS_slots.empty);
            __VLS_59({});
            (__VLS_unwrap(emptyText, {}));
        }
        const __VLS_60 = GhostVisuallyHidden || GhostVisuallyHidden;
        // @ts-ignore
        const __VLS_61 = __VLS_asFunctionalComponent1(__VLS_60, new __VLS_60({
            // @ts-ignore
            dataPart: "status", role: "status",
        }));
        const __VLS_62 = __VLS_61({
            dataPart: "status",
            role: "status",
        }, ...__VLS_functionalComponentArgsRest(__VLS_61));
        var __VLS_63;
        const { default: __VLS_65 } = __VLS_nonNull(__VLS_63.slots);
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
