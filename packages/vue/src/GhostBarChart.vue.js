import { SHARE_DOMAIN, PATTERN_ORDER, isBarDomain, missingCell, patternTile, rectPath, seriesPattern, stackPoints, asMeasured, at, indexChart, observationAt, percent, px, slotKey, keepReferenceBands, keepReferenceLines, BAR_CHART_GEOMETRY, barValueLabels, drawBarChart, } from '@ghostvue/core/chart-parts';
import { computed, onMounted, shallowRef, useTemplateRef, watch, } from 'vue';
import { inspectBarAt, readBarChartGeometry, resolveBarChartMessages, resolveBarPress, } from './bar-chart-model';
import { applyMove, shareText, refKey } from './chart-model';
import { logGhostCode } from './dev-codes';
import { useConfigMessages } from './ghost-config-provider';
import ChartTableAction from './ChartTableAction.vue';
import GhostVisuallyHidden from './GhostVisuallyHidden.vue';
import { useChartInteraction, useChartMeasurement, useChartValues, useChartValuesTable, warnAboutChartData, warnAboutReferences, } from './use-chart-interaction';
import { useChartLegend } from './use-chart-legend';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    /*
     * Headless GhostBarChart (docs/components/bar-chart-spec.md). Built like
     * GhostLineChart: a decorative, `aria-hidden` native SVG under a positioned
     * HTML grid that holds one roving Tab stop. Grid rows and columns match the
     * screen, so in `horizontal` rows are points and columns are series.
     *
     * Every pixel coordinate comes from one layout per data or size change; HTML
     * boxes are percentages of it and the SVG scales with it.
     *
     * Native attributes, `class` and `style` fall through to the root.
     */
    const props = withDefaults(defineProps(), {
        orientation: 'vertical',
        layout: 'stacked',
        pointLabel: undefined,
        valueLabel: undefined,
        valueDomain: undefined,
        totals: undefined,
        valueLabels: false,
        referenceLines: () => [],
        referenceBands: () => [],
        formatValue: undefined,
        locale: undefined,
        dir: undefined,
        activatable: false,
        getValueHref: undefined,
        openedPoint: undefined,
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
    const configMessages = useConfigMessages('barChart', () => props.messages);
    const emit = defineEmits();
    const __VLS_slots = defineSlots();
    void __VLS_slots;
    const baseId = useGhostId('ghost-bar-chart');
    const summaryId = computed(() => `${baseId.value}-summary`);
    const tableId = computed(() => `${baseId.value}-table`);
    const rootRef = useTemplateRef('root');
    const plotRef = useTemplateRef('plot');
    const gridRef = useTemplateRef('grid');
    const readoutRef = useTemplateRef('readout');
    const emptyRef = useTemplateRef('empty');
    const toggleRef = useTemplateRef('toggle');
    const text = computed(() => resolveBarChartMessages(configMessages.value));
    const vertical = computed(() => props.orientation === 'vertical');
    // ---- Data ------------------------------------------------------------------------------
    const fullIndex = computed(() => indexChart(props.series, props.points));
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
    const { locale, formatMeasured, formatNumber, isActivatable, tableHref } = useChartValues(props);
    const stacks = computed(() => stackPoints(index.value, props.orientation, props.layout));
    /* Shares are rounded before; the digits are for a target such as 99.5%. */
    const percentFormat = computed(() => new Intl.NumberFormat(locale.value, {
        style: 'percent',
        maximumFractionDigits: 2,
    }));
    const formatPercent = (share) => percentFormat.value.format(share);
    /* Value ticks and references. */
    const formatAxis = (value) => props.layout === 'percent' ? formatPercent(value) : formatNumber(value);
    const referenceLines = computed(() => keepReferenceLines(props.referenceLines));
    const referenceBands = computed(() => keepReferenceBands(props.referenceBands));
    /* The drawing is aria-hidden, so this is the only text the references have. */
    const referenceTexts = computed(() => {
        const messages = text.value;
        const lines = referenceLines.value.map((line) => ({
            line,
            valueText: formatAxis(line.value),
        }));
        const bands = referenceBands.value.map((band) => ({
            band,
            fromText: formatAxis(band.from),
            toText: formatAxis(band.to),
        }));
        return [
            lines.length > 0 && {
                part: 'lines',
                text: messages.referenceLineSummary(lines),
            },
            bands.length > 0 && {
                part: 'bands',
                text: messages.referenceBandSummary(bands),
            },
        ].filter((entry) => entry !== false);
    });
    /* By point; `undefined` when totals are not shown. */
    const totals = computed(() => {
        const shown = props.totals ?? props.layout !== 'grouped';
        if (!shown || index.value.series.length < 2)
            return undefined;
        const { noData, incompleteTotal } = text.value;
        return stacks.value.map(({ total, incomplete }) => {
            const valueText = total === undefined ? noData : formatNumber(total);
            return {
                value: total,
                incomplete,
                text: incomplete && total !== undefined
                    ? incompleteTotal(valueText)
                    : valueText,
            };
        });
    });
    // ---- Layout ----------------------------------------------------------------------------
    const { size, geometry, dir, measure } = useChartMeasurement({
        elements: { root: rootRef, plot: plotRef },
        dir: () => props.dir,
        initialSize: props.initialSize,
        defaultGeometry: BAR_CHART_GEOMETRY,
        readGeometry: readBarChartGeometry,
    });
    // A stylesheet can set the sizes per `data-orientation` and `data-bar-layout`, and
    // the plot can keep its own size, so no resize would report the change.
    watch([() => props.orientation, () => props.layout], measure, {
        flush: 'post',
    });
    const valueLabels = computed(() => props.valueLabels
        ? barValueLabels(index.value, stacks.value, props.layout, formatMeasured, (pointIndex) => totals.value?.[pointIndex]?.text)
        : []);
    /*
     * Sizes of the texts whose place depends on them, by part and text. Empty on the
     * server and in the first render, which then have no value labels.
     */
    const textSizes = shallowRef(new Map());
    const sizeKey = (part, label) => `${part} ${label}`;
    const sizedTexts = computed(() => [
        ...valueLabels.value.map((label) => ['value-label', label.text]),
        ...(vertical.value
            ? []
            : [
                ...referenceLines.value.map(({ label }) => ['reference-label', label]),
                ...referenceBands.value.map(({ label }) => ['reference-band-label', label]),
            ]),
    ]);
    function measureTexts() {
        const sizes = new Map();
        const drawing = plotRef.value?.querySelector('[data-part="drawing"]');
        if (drawing && sizedTexts.value.length > 0) {
            // One element for all of them, gone before the browser paints.
            const probe = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            drawing.append(probe);
            for (const [part, label] of sizedTexts.value) {
                const key = sizeKey(part, label);
                if (sizes.has(key))
                    continue;
                probe.setAttribute('data-part', part);
                probe.textContent = label;
                // Not in a test DOM. Unlike a box on the page, free of any transform.
                if (!('getBBox' in probe))
                    break;
                const { width, height } = probe.getBBox();
                sizes.set(key, { width, height });
            }
            probe.remove();
        }
        if (JSON.stringify([...sizes]) !== JSON.stringify([...textSizes.value]))
            textSizes.value = sizes;
    }
    onMounted(measureTexts);
    watch([sizedTexts, size, geometry], measureTexts, { flush: 'post' });
    const plan = computed(() => drawBarChart(props, {
        ...size.value,
        index: index.value,
        stacks: stacks.value,
        geometry: geometry.value,
        dir: dir.value,
        referenceLines: referenceLines.value,
        referenceBands: referenceBands.value,
        valueLabels: valueLabels.value,
        textSize: (part, label) => textSizes.value.get(sizeKey(part, label)),
        formatAxis,
    }));
    const drawing = computed(() => plan.value.drawing);
    /* Every series, for the legend. The place in the full list decides the cues. */
    const legend = computed(() => fullIndex.value.series.map((series, seriesIndex) => {
        const pattern = seriesPattern(series, seriesIndex);
        const tile = patternTile(pattern);
        const patternId = `${baseId.value}-pattern-${String(seriesIndex)}`;
        return {
            series,
            seriesIndex,
            pattern,
            patternId,
            tile,
            fill: tile ? `url(#${patternId})` : 'currentColor',
            hidden: !index.value.seriesPosition.has(series.key),
        };
    }));
    /* The shown series, in step with `index`. */
    const seriesModels = computed(() => legend.value.filter(({ hidden }) => !hidden));
    /* `[series][point]`, in both orientations. */
    const cells = computed(() => {
        const idx = index.value;
        const { frame, segments } = plan.value;
        const { region } = frame;
        const messages = text.value;
        return idx.series.map((series, seriesIndex) => idx.points.map((point, pointIndex) => {
            const observation = observationAt(idx, seriesIndex, pointIndex);
            const measured = asMeasured(observation);
            const { shares } = at(stacks.value, pointIndex);
            const share = shares?.[seriesIndex];
            let valueText = measured ? formatMeasured(measured) : messages.noData;
            if (measured && props.layout === 'percent')
                valueText =
                    share === undefined
                        ? messages.valueWithoutShare(valueText)
                        : messages.valueWithShare(valueText, shareText(share, formatPercent));
            const box = frame.place(segments[pointIndex]?.[seriesIndex]?.cell ??
                missingCell(frame, pointIndex, seriesIndex));
            return {
                key: slotKey(series.key, point.key),
                seriesIndex,
                pointIndex,
                observation,
                valueText,
                share,
                name: messages.cellName(observation, valueText, totals.value?.[pointIndex]),
                activatable: measured !== undefined && isActivatable(measured),
                style: {
                    left: percent(box.left - region.left, region.width),
                    top: percent(box.top - region.top, region.height),
                    width: percent(box.width, region.width),
                    height: percent(box.height, region.height),
                },
            };
        }));
    });
    /* The grid as it reads on screen: rows of series, or rows of points. */
    const gridRows = computed(() => vertical.value
        ? index.value.series.map((series, seriesIndex) => ({
            key: series.key,
            label: series.label,
            seriesIndex,
            cells: cells.value[seriesIndex] ?? [],
        }))
        : index.value.points.map((point, pointIndex) => ({
            key: point.key,
            label: point.label,
            seriesIndex: undefined,
            cells: cells.value.flatMap((row) => row[pointIndex] ?? []),
        })));
    const summary = computed(() => {
        const { series, points } = index.value;
        const messages = text.value;
        return [
            // With every series hidden, the text in place of the grid says so.
            !allHidden.value &&
                messages.summary({ series, points, layout: props.layout }),
            cells.value.some((row) => row.some((cell) => cell.activatable)) &&
                messages.activateHint,
            ...(allHidden.value ? [] : referenceTexts.value.map((entry) => entry.text)),
            hiddenEntries.value.length > 0 &&
                messages.hiddenSummary(hiddenEntries.value),
        ]
            .filter(Boolean)
            .join(' ');
    });
    const openedKey = computed(() => refKey(props.openedPoint));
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
        layoutSize: () => plan.value.frame,
        inspectAt: (x, y) => inspectBarAt(plan.value.frame, plan.value.segments, x, y),
        resolvePress: (x, y, focused, touch) => {
            const { frame, segments } = plan.value;
            return resolveBarPress(frame, segments, x, y, focused, touch);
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
        // Leaving the grid sideways and then going up reaches the readout (spec B7).
        keepsInspection: (target) => plotRef.value?.contains(target) ?? false,
        pointRows: () => !vertical.value,
        move: ({ series, points }, { seriesIndex, pointIndex }, move) => {
            if (vertical.value)
                return applyMove({ seriesIndex, pointIndex }, move, series.length, points.length);
            // Moves are named for series rows; with point rows the axes swap.
            const next = applyMove({ seriesIndex: pointIndex, pointIndex: seriesIndex }, move, points.length, series.length);
            return { seriesIndex: next.pointIndex, pointIndex: next.seriesIndex };
        },
    });
    // ---- Drawing ---------------------------------------------------------------------------
    const gridStyle = computed(() => {
        const { region, width, height } = plan.value.frame;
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
        const { frame, readoutHeight } = plan.value;
        return {
            position: 'absolute',
            left: '0',
            right: '0',
            top: '0',
            height: percent(readoutHeight, frame.height),
        };
    });
    // ---- Readout ---------------------------------------------------------------------------
    const readout = computed(() => {
        const slot = inspected.value;
        if (!slot)
            return undefined;
        const point = index.value.points[slot.pointIndex];
        const active = index.value.series[slot.seriesIndex];
        const stack = stacks.value[slot.pointIndex];
        if (!point || !active || !stack)
            return undefined;
        const rows = seriesModels.value.flatMap(({ series, seriesIndex, pattern }, rowIndex) => {
            const cell = cells.value[rowIndex]?.[slot.pointIndex];
            return cell
                ? [
                    {
                        series,
                        seriesIndex,
                        value: cell.observation.value,
                        text: cell.valueText,
                        share: cell.share,
                        pattern,
                    },
                ]
                : [];
        });
        const { frame } = plan.value;
        // The column's center, or the far end of the row's bar.
        const anchor = frame.place({
            valueStart: frame.valueOffset(stack.high > 0 ? stack.high : stack.low),
            valueSize: 0,
            pointStart: frame.pointCenter(slot.pointIndex),
            pointSize: 0,
        });
        const fraction = frame.width > 0 ? anchor.left / frame.width : 0;
        return {
            point,
            rows,
            total: totals.value?.[slot.pointIndex],
            activeSeriesKey: active.key,
            guide: rectPath(frame.place({
                valueStart: 0,
                valueSize: frame.valueLength,
                pointStart: slot.pointIndex * frame.space,
                pointSize: frame.space,
            })),
            side: (frame.dir === 'rtl' ? 1 - fraction : fraction) <= 0.5 ? 'start' : 'end',
            style: {
                '--ghost-bar-chart-readout-x': `${String(px(fraction * 100))}%`,
            },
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
        point,
        cells: cells.value.flatMap((row) => row[pointIndex] ?? []),
        total: totals.value?.[pointIndex],
    })));
    // ---- Development warnings --------------------------------------------------------------
    if (process.env.NODE_ENV !== 'production') {
        warnAboutChartData({
            input: () => [props.series, props.points],
            codes: {
                duplicateKey: 'GHOST150',
                duplicateValue: 'GHOST151',
                droppedValue: 'GHOST152',
                outsideDomain: 'GHOST153',
                invalidDomain: 'GHOST154',
            },
            index,
            domain: () => (props.layout === 'percent' ? undefined : props.valueDomain),
            size: ['GhostBarChart', 60],
            isUsableDomain: isBarDomain,
            isOutside: ({ seriesIndex, pointIndex }) => plan.value.segments[pointIndex]?.[seriesIndex]?.clipped ?? false,
        });
        watch(() => fullIndex.value.series.find((series, seriesIndex) => seriesIndex >= PATTERN_ORDER.length && series.pattern === undefined)?.key, (series) => {
            if (series === undefined)
                return;
            logGhostCode('GHOST155', {
                series,
                count: String(PATTERN_ORDER.length),
            });
        }, { immediate: true });
        watch(() => props.layout === 'percent' && props.valueDomain !== undefined, (ignored) => {
            if (ignored)
                logGhostCode('GHOST156', {});
        }, { immediate: true });
        watch([() => props.layout, index], ([layout, { series, points, values }]) => {
            if (layout !== 'percent')
                return;
            for (const [seriesIndex, row] of values.entries()) {
                const pointIndex = row.findIndex((value) => value !== undefined && value < 0);
                if (pointIndex < 0)
                    continue;
                logGhostCode('GHOST157', {
                    series: at(series, seriesIndex).key,
                    point: at(points, pointIndex).key,
                    value: String(row[pointIndex]),
                });
                return;
            }
        }, { immediate: true });
        warnAboutReferences({
            codes: { line: 'GHOST158', band: 'GHOST158', outside: 'GHOST159' },
            lines: () => props.referenceLines,
            bands: () => props.referenceBands,
            domain: () => {
                if (props.layout === 'percent')
                    return SHARE_DOMAIN;
                return isBarDomain(props.valueDomain) ? props.valueDomain : undefined;
            },
        });
    }
    // ---- Exposed ---------------------------------------------------------------------------
    let __VLS_exposed;
    defineExpose({ focusPoint, focusPlot });
    const __VLS_defaults = {
        orientation: 'vertical',
        layout: 'stacked',
        pointLabel: undefined,
        valueLabel: undefined,
        valueDomain: undefined,
        totals: undefined,
        valueLabels: false,
        referenceLines: () => [],
        referenceBands: () => [],
        formatValue: undefined,
        locale: undefined,
        dir: undefined,
        activatable: false,
        getValueHref: undefined,
        openedPoint: undefined,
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
        __VLS_withDotValue(allHidden, {});
        __VLS_withDotValue(drawing, {});
        __VLS_withDotValue(readout, {});
        __VLS_withDotValue(cells, {});
        __VLS_withDotValue(inspectedKey, {});
        __VLS_withDotValue(readoutVisible, {});
        __VLS_withDotValue(gridRows, {});
        __VLS_withDotValue(vertical, {});
        __VLS_withDotValue(index, {});
        __VLS_withDotValue(pressActivates, {});
        __VLS_withDotValue(openedKey, {});
        __VLS_withDotValue(tabStopKey, {});
        __VLS_withDotValue(focusVisibleKey, {});
        __VLS_withDotValue(tableOpen, {});
        __VLS_withDotValue(tableShown, {});
        __VLS_withDotValue(totals, {});
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ref: "root",
            ...{ class: "ghost-bar-chart" },
            'data-part': "root",
            'data-ghost-bar-chart': true,
            'data-orientation': (__VLS_ctx.orientation),
            'data-bar-layout': (props.layout),
            'data-dir': (__VLS_unwrap(dir, {})),
        });
        /** @type {__VLS_StyleScopedClasses['ghost-bar-chart']} */ ;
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
                for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
                    const __VLS_7 = (__VLS_ctx.interactiveLegend ? 'button' : 'li');
                    // @ts-ignore
                    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
                        // @ts-ignore
                        key: (entry.series.key), ...(__VLS_unwrap(itemAttributes, {})(entry.series)), dataPart: "legend-item", dataSeriesIndex: (entry.seriesIndex), dataPattern: (entry.pattern),
                    }));
                    const __VLS_9 = __VLS_8({
                        key: (entry.series.key),
                        ...(__VLS_unwrap(itemAttributes, {})(entry.series)),
                        dataPart: "legend-item",
                        dataSeriesIndex: (entry.seriesIndex),
                        dataPattern: (entry.pattern),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
                    var __VLS_10;
                    const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
                    __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
                        'data-part': "legend-sample",
                        'aria-hidden': "true",
                        focusable: "false",
                        width: "16",
                        height: "16",
                        viewBox: "0 0 16 16",
                    });
                    if (entry.hidden && entry.tile) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.pattern, __VLS_intrinsics.pattern)({
                            id: (entry.patternId),
                            patternUnits: "userSpaceOnUse",
                            width: (entry.tile.size),
                            height: (entry.tile.size),
                        });
                        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                            ...(entry.tile.path),
                        });
                    }
                    __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                        d: "M0.5 0.5H15.5V15.5H0.5Z",
                        fill: (entry.fill),
                        stroke: "currentColor",
                    });
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        dir: "auto",
                    });
                    (entry.series.label);
                    // @ts-ignore
                    [orientation, dir, isEmpty, interactiveLegend, interactiveLegend, interactiveLegend, interactiveLegend, interactiveLegend, legend, legend, text, toolbarListeners, itemAttributes,];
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
            (__VLS_unwrap(summary, {}));
            // @ts-ignore
            [summaryId, summary,];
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
                    ...{ onPointerleave: (...[$event]) => {
                            void $event;
                            if (!(!isEmpty.value))
                                throw 0;
                            if (!!(allHidden.value))
                                throw 0;
                            return (__VLS_unwrap(onAreaPointerleave, {})($event));
                            // @ts-ignore
                            [allHidden, emptyText, onAreaPointerleave,];
                        } },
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
                const __VLS_19 = __VLS_tryAsConstant((drawing.value.axes));
                for (const [axis] of __VLS_vFor(__VLS_nonNull(__VLS_19))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.g, __VLS_intrinsics.g)({
                        key: (axis.part),
                        'data-part': (axis.part),
                    });
                    const __VLS_20 = __VLS_tryAsConstant((axis.gridlines));
                    for (const [line, i] of __VLS_vFor(__VLS_nonNull(__VLS_20))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.line)({
                            key: (i),
                            'data-part': "gridline",
                            ...(line),
                            stroke: "currentColor",
                            'stroke-opacity': "0.15",
                        });
                        // @ts-ignore
                        [drawing, drawing,];
                    }
                    const __VLS_21 = __VLS_tryAsConstant((axis.ticks));
                    for (const [tick] of __VLS_vFor(__VLS_nonNull(__VLS_21))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.text, __VLS_intrinsics.text)({
                            key: (tick.key),
                            'data-part': "tick",
                            ...({ ...axis.label, ...tick.at }),
                            fill: "currentColor",
                        });
                        (tick.text);
                        // @ts-ignore
                        [];
                    }
                    if (axis.text) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.text, __VLS_intrinsics.text)({
                            'data-part': "axis-title",
                            ...(axis.title),
                            'text-anchor': "middle",
                            fill: "currentColor",
                        });
                        (axis.text);
                    }
                    // @ts-ignore
                    [];
                }
                const __VLS_22 = __VLS_tryAsConstant((drawing.value.bands));
                for (const [{ index: i, band, ...entry }] of __VLS_vFor(__VLS_nonNull(__VLS_22))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                        key: (i),
                    });
                    __VLS_asFunctionalElement1(__VLS_intrinsics.g, __VLS_intrinsics.g)({
                        'data-part': "reference-band",
                        'data-reference-index': (i),
                    });
                    __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                        d: (band?.d),
                        fill: "currentColor",
                        'fill-opacity': "0.08",
                    });
                    const __VLS_23 = __VLS_tryAsConstant((band?.ends));
                    for (const [end, endIndex] of __VLS_vFor(__VLS_nonNull(__VLS_23))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.line)({
                            key: (endIndex),
                            ...(end),
                            stroke: "currentColor",
                        });
                        // @ts-ignore
                        [drawing,];
                    }
                    __VLS_asFunctionalElement1(__VLS_intrinsics.text, __VLS_intrinsics.text)({
                        'data-part': "reference-band-label",
                        'data-reference-index': (i),
                        ...(entry.text),
                        'dominant-baseline': "middle",
                        fill: "currentColor",
                    });
                    (entry.label);
                    // @ts-ignore
                    [];
                }
                if (readout.value) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                        'data-part': "guide",
                        d: (readout.value.guide),
                        fill: "currentColor",
                        'fill-opacity': "0.08",
                    });
                }
                const __VLS_24 = __VLS_tryAsConstant((__VLS_unwrap(seriesModels, {})));
                for (const [entry, rowIndex] of __VLS_vFor(__VLS_nonNull(__VLS_24))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.g, __VLS_intrinsics.g)({
                        key: (entry.series.key),
                        'data-part': "series",
                        'data-dimmed': (__VLS_unwrap(dimmed, {})(entry.series.key)),
                        'data-series-index': (entry.seriesIndex),
                        'data-pattern': (entry.pattern),
                    });
                    if (entry.tile) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.pattern, __VLS_intrinsics.pattern)({
                            id: (entry.patternId),
                            patternUnits: "userSpaceOnUse",
                            width: (entry.tile.size),
                            height: (entry.tile.size),
                        });
                        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                            ...(entry.tile.path),
                        });
                    }
                    const __VLS_25 = __VLS_tryAsConstant((drawing.value.series[rowIndex]?.bars));
                    for (const [bar] of __VLS_vFor(__VLS_nonNull(__VLS_25))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                            key: (bar.key),
                            'data-part': "bar",
                            'data-point-index': (bar.pointIndex),
                            d: (bar.d),
                            fill: (entry.fill),
                            stroke: "currentColor",
                            'data-activatable': (cells.value[rowIndex]?.[bar.pointIndex]?.activatable ? '' : undefined),
                            'data-inspected': (inspectedKey.value === bar.key ? '' : undefined),
                            'data-clipped': (bar.clipped ? '' : undefined),
                        });
                        // @ts-ignore
                        [drawing, readout, readout, seriesModels, dimmed, cells, inspectedKey,];
                    }
                    // @ts-ignore
                    [];
                }
                __VLS_asFunctionalElement1(__VLS_intrinsics.line)({
                    'data-part': "baseline",
                    ...(drawing.value.baseline),
                    stroke: "currentColor",
                });
                const __VLS_26 = __VLS_tryAsConstant((drawing.value.marks));
                for (const [mark] of __VLS_vFor(__VLS_nonNull(__VLS_26))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                        key: (mark.key),
                        'data-part': (mark.part),
                        d: (mark.d),
                        fill: (mark.part === 'zero-mark' ? 'currentColor' : 'none'),
                        stroke: (mark.part === 'zero-mark' ? 'none' : 'currentColor'),
                        'stroke-width': "2",
                        'stroke-dasharray': "4 3",
                    });
                    // @ts-ignore
                    [drawing, drawing,];
                }
                const __VLS_27 = __VLS_tryAsConstant((drawing.value.lines));
                for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_27))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                        key: (entry.index),
                    });
                    __VLS_asFunctionalElement1(__VLS_intrinsics.line)({
                        'data-part': "reference-line-casing",
                        ...(entry.line),
                        stroke: "Canvas",
                        'stroke-width': "3",
                    });
                    __VLS_asFunctionalElement1(__VLS_intrinsics.line)({
                        'data-part': "reference-line",
                        'data-reference-index': (entry.index),
                        ...(entry.line),
                        stroke: "currentColor",
                        'stroke-dasharray': "12 4",
                    });
                    __VLS_asFunctionalElement1(__VLS_intrinsics.text, __VLS_intrinsics.text)({
                        'data-part': "reference-label",
                        'data-reference-index': (entry.index),
                        ...(entry.text),
                        'dominant-baseline': "middle",
                        fill: "currentColor",
                    });
                    (entry.label);
                    // @ts-ignore
                    [drawing,];
                }
                const __VLS_28 = __VLS_tryAsConstant((drawing.value.valueLabels));
                for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_28))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.text, __VLS_intrinsics.text)({
                        key: (entry.key),
                        'data-part': "value-label",
                        'data-series-index': (entry.seriesIndex),
                        stroke: "Canvas",
                        'stroke-width': "3",
                        'paint-order': "stroke",
                        x: (entry.x),
                        y: (entry.y),
                        'text-anchor': "middle",
                        'dominant-baseline': "middle",
                        fill: "currentColor",
                    });
                    (entry.text);
                    // @ts-ignore
                    [drawing,];
                }
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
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
                    const __VLS_30 = __VLS_asFunctionalSlot(__VLS_slots.readout);
                    __VLS_30({
                        point: (readout.value.point),
                        rows: (readout.value.rows),
                        total: (readout.value.total),
                        activeSeriesKey: (readout.value.activeSeriesKey),
                    });
                    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                        'data-part': "readout-heading",
                    });
                    (readout.value.point.label);
                    const __VLS_31 = __VLS_tryAsConstant((readout.value.rows));
                    for (const [row] of __VLS_vFor(__VLS_nonNull(__VLS_31))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                            key: (row.series.key),
                            'data-part': "readout-row",
                            'data-series-index': (row.seriesIndex),
                            'data-pattern': (row.pattern),
                        });
                        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                            dir: "auto",
                        });
                        (row.series.label);
                        (' ');
                        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                            dir: "auto",
                        });
                        (row.text);
                        // @ts-ignore
                        [readout, readout, readout, readout, readout, readout, readout, readout, readout, bandStyle, readoutVisible,];
                    }
                    if (readout.value.total) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                            'data-part': "readout-total",
                            'data-incomplete': (readout.value.total.incomplete ? '' : undefined),
                        });
                        (text.value.total);
                        (readout.value.total.text);
                    }
                }
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    ref: "grid",
                    key: (__VLS_ctx.orientation),
                    role: "grid",
                    'data-part': "grid",
                    'aria-label': (__VLS_ctx.label),
                    'aria-readonly': "true",
                    'aria-rowcount': (gridRows.value.length),
                    'aria-colcount': (vertical.value ? index.value.points.length : index.value.series.length),
                    'aria-describedby': (__VLS_unwrap(summaryId, {})),
                    'data-press-activates': (pressActivates.value ? '' : undefined),
                    ...{ style: (__VLS_unwrap(gridStyle, {})) },
                });
                (__VLS_unwrap(gridListeners, {}));
                const __VLS_32 = __VLS_tryAsConstant((gridRows.value));
                for (const [row, rowIndex] of __VLS_vFor(__VLS_nonNull(__VLS_32))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                        key: (row.key),
                        role: "row",
                        'data-part': "row",
                        'aria-rowindex': (rowIndex + 1),
                        'aria-label': (row.label),
                    });
                    const __VLS_33 = __VLS_tryAsConstant((row.cells));
                    for (const [cell, columnIndex] of __VLS_vFor(__VLS_nonNull(__VLS_33))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
                            key: (cell.key),
                            ref: (__VLS_unwrap(cellRef, {})(cell.observation.seriesKey, cell.observation.pointKey)),
                            role: "gridcell",
                            'data-part': "cell",
                            'aria-colindex': (columnIndex + 1),
                            'aria-label': (cell.name),
                            'aria-current': (openedKey.value === cell.key ? 'true' : undefined),
                            tabindex: (tabStopKey.value === cell.key ? 0 : -1),
                            'data-point-index': (cell.pointIndex),
                            'data-missing': (cell.observation.value === undefined ? '' : undefined),
                            'data-activatable': (cell.activatable ? '' : undefined),
                            'data-opened': (openedKey.value === cell.key ? '' : undefined),
                            'data-inspected': (inspectedKey.value === cell.key ? '' : undefined),
                            'data-focus-visible': (focusVisibleKey.value === cell.key ? '' : undefined),
                            ...{ style: (cell.style) },
                            ...{ style: {} },
                        });
                        // @ts-ignore
                        [orientation, text, summaryId, readout, readout, readout, inspectedKey, label, gridRows, gridRows, vertical, index, index, pressActivates, gridStyle, gridListeners, cellRef, openedKey, openedKey, tabStopKey, focusVisibleKey,];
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
                const __VLS_34 = __VLS_tryAsConstant((__VLS_unwrap(referenceTexts, {})));
                for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_34))) {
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
                (__VLS_ctx.pointLabel ?? text.value.pointColumn);
                const __VLS_35 = __VLS_tryAsConstant((__VLS_unwrap(seriesModels, {})));
                for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_35))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
                        key: (entry.series.key),
                        scope: "col",
                    });
                    (entry.series.label);
                    // @ts-ignore
                    [text, seriesModels, pointLabel,];
                }
                if (totals.value) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
                        scope: "col",
                    });
                    (text.value.total);
                }
                __VLS_asFunctionalElement1(__VLS_intrinsics.tbody, __VLS_intrinsics.tbody)({});
                const __VLS_36 = __VLS_tryAsConstant((__VLS_unwrap(tableRows, {})));
                for (const [row] of __VLS_vFor(__VLS_nonNull(__VLS_36))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({
                        key: (row.point.key),
                    });
                    __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
                        scope: "row",
                    });
                    (row.point.label);
                    if (row.point.description) {
                        (row.point.description);
                    }
                    const __VLS_37 = __VLS_tryAsConstant((row.cells));
                    for (const [cell] of __VLS_vFor(__VLS_nonNull(__VLS_37))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({
                            key: (cell.key),
                        });
                        if (cell.activatable) {
                            const __VLS_38 = ChartTableAction || ChartTableAction;
                            // @ts-ignore
                            const __VLS_39 = __VLS_asFunctionalComponent1(__VLS_38, new __VLS_38({
                                // @ts-ignore
                                ...{ 'onPress': {} }, register: (__VLS_unwrap(tableButtonRef, {})(cell.observation.seriesKey, cell.observation.pointKey)), href: (__VLS_unwrap(tableHref, {})(cell.observation)), opened: (openedKey.value === cell.key),
                            }));
                            const __VLS_40 = __VLS_39({
                                ...{ 'onPress': {} },
                                register: (__VLS_unwrap(tableButtonRef, {})(cell.observation.seriesKey, cell.observation.pointKey)),
                                href: (__VLS_unwrap(tableHref, {})(cell.observation)),
                                opened: (openedKey.value === cell.key),
                            }, ...__VLS_functionalComponentArgsRest(__VLS_39));
                            let __VLS_43;
                            const __VLS_44 = {
                                /** @type {typeof __VLS_43.press} */
                                onPress: (...[$event]) => {
                                    void $event;
                                    if (!(!isEmpty.value))
                                        throw 0;
                                    if (!(!allHidden.value && tableShown.value))
                                        throw 0;
                                    if (!(cell.activatable))
                                        throw 0;
                                    return (__VLS_unwrap(onTableButtonClick, {})(cell.observation.seriesKey, cell.observation.pointKey));
                                    // @ts-ignore
                                    [text, openedKey, totals, tableRows, tableButtonRef, tableHref, onTableButtonClick,];
                                },
                            };
                            void __VLS_44;
                            var __VLS_41;
                            var __VLS_42;
                            const { default: __VLS_45 } = __VLS_nonNull(__VLS_41.slots);
                            (cell.valueText);
                            const __VLS_46 = GhostVisuallyHidden || GhostVisuallyHidden;
                            // @ts-ignore
                            const __VLS_47 = __VLS_asFunctionalComponent1(__VLS_46, new __VLS_46({
                            // @ts-ignore
                            }));
                            const __VLS_48 = __VLS_47({}, ...__VLS_functionalComponentArgsRest(__VLS_47));
                            var __VLS_49;
                            const { default: __VLS_51 } = __VLS_nonNull(__VLS_49.slots);
                            (text.value.tableButtonContext(cell.observation));
                            // @ts-ignore
                            [text,];
                            // @ts-ignore
                            [];
                        }
                        else {
                            (cell.valueText);
                        }
                        // @ts-ignore
                        [];
                    }
                    if (row.total) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({});
                        (row.total.text);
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
            const __VLS_53 = __VLS_asFunctionalSlot(__VLS_slots.empty);
            __VLS_53({});
            (__VLS_unwrap(emptyText, {}));
        }
        const __VLS_54 = GhostVisuallyHidden || GhostVisuallyHidden;
        // @ts-ignore
        const __VLS_55 = __VLS_asFunctionalComponent1(__VLS_54, new __VLS_54({
            // @ts-ignore
            dataPart: "status", role: "status",
        }));
        const __VLS_56 = __VLS_55({
            dataPart: "status",
            role: "status",
        }, ...__VLS_functionalComponentArgsRest(__VLS_55));
        var __VLS_57;
        const { default: __VLS_59 } = __VLS_nonNull(__VLS_57.slots);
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
