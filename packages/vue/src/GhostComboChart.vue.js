import { isBarDomain, layoutMarks, layoutSegments, missingCell, patternTile, rectPath, segmentPath, seriesPattern, stackPoints, asMeasured, indexChart, observationAt, pathData, percent, px, slotKey, tickIndices, DASH_ARRAY, isOpenMarker, linePath, markerPath, seriesCues, seriesRuns, createBarChartFrame, } from '@ghostvue/core/chart-parts';
import { computed, useTemplateRef, watch } from 'vue';
import ChartTableAction from './ChartTableAction.vue';
import { refKey } from './chart-model';
import { DEFAULT_COMBO_GEOMETRY, comboExtent, comboScales, createComboRegion, defaultComboChartMessages, inspectComboAt, layoutComboMarks, readComboChartGeometry, resolveComboPress, } from './combo-chart-model';
import { logGhostCode } from './dev-codes';
import { useConfigLocale, useConfigMessages } from './ghost-config-provider';
import GhostVisuallyHidden from './GhostVisuallyHidden.vue';
import { useChartInteraction, useChartMeasurement, useChartValuesTable, warnAboutChartData, } from './use-chart-interaction';
import { useChartLegend } from './use-chart-legend';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    /*
     * Headless GhostComboChart (docs/components/combo-chart-spec.md): columns and
     * lines over one row of points, built like GhostBarChart. The bars and then the
     * lines are the rows of one grid, so there is one Tab stop, one readout and one
     * table. Both share the region and differ in their value scale only.
     *
     * Native attributes, `class` and `style` fall through to the root.
     */
    const props = withDefaults(defineProps(), {
        barLayout: 'stacked',
        valueAxis: () => ({}),
        lineAxis: undefined,
        totals: undefined,
        pointLabel: undefined,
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
    const emit = defineEmits();
    const __VLS_slots = defineSlots();
    void __VLS_slots;
    const baseId = useGhostId('ghost-combo-chart');
    const summaryId = computed(() => `${baseId.value}-summary`);
    const tableId = computed(() => `${baseId.value}-table`);
    const rootRef = useTemplateRef('root');
    const plotRef = useTemplateRef('plot');
    const gridRef = useTemplateRef('grid');
    const readoutRef = useTemplateRef('readout');
    const emptyRef = useTemplateRef('empty');
    const toggleRef = useTemplateRef('toggle');
    const configMessages = useConfigMessages('comboChart', () => props.messages);
    const text = computed(() => ({
        ...defaultComboChartMessages,
        ...configMessages.value,
    }));
    // ---- Data ------------------------------------------------------------------------------
    /* The bars and then the lines. A key of both lists is a duplicate in the second. */
    const fullIndex = computed(() => indexChart([...props.bars, ...props.lines], props.points));
    const barKeys = computed(() => new Set(props.bars.map(({ key }) => key)));
    const kindOf = (seriesKey) => barKeys.value.has(seriesKey) ? 'bar' : 'line';
    /* The list a record came from is known by its key only, which types cannot say. */
    const withKind = (record) => ({
        kind: kindOf(record.seriesKey),
        ...record,
    });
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
    /* The shown bars as an index of their own, and the values of the shown lines. */
    const barIndex = computed(() => {
        const { series, values } = index.value;
        const count = series.filter(({ key }) => kindOf(key) === 'bar').length;
        return {
            ...index.value,
            series: series.slice(0, count),
            values: values.slice(0, count),
        };
    });
    const lineValues = computed(() => index.value.values.slice(barIndex.value.series.length));
    const stacks = computed(() => stackPoints(barIndex.value, 'vertical', props.barLayout));
    const locale = useConfigLocale(props);
    const numberFormat = computed(() => new Intl.NumberFormat(locale.value));
    const formatFor = (axis, value, observation) => axis?.formatValue
        ? axis.formatValue(value, observation)
        : numberFormat.value.format(value);
    const formatMeasured = (observation) => formatFor(observation.kind === 'line' && props.lineAxis
        ? props.lineAxis
        : props.valueAxis, observation.value, observation);
    const isActivatable = (observation) => typeof props.activatable === 'function'
        ? props.activatable(observation)
        : props.activatable;
    /* Called for activatable values only, and those are measured. */
    const tableHref = (observation) => props.getValueHref?.(observation);
    /* Of the bars, by point; `undefined` when totals are not shown. */
    const totals = computed(() => {
        const shown = props.totals ?? props.barLayout !== 'grouped';
        if (!shown || barIndex.value.series.length < 2)
            return undefined;
        const { noData, incompleteTotal } = text.value;
        return stacks.value.map(({ total, incomplete }) => {
            const valueText = total === undefined ? noData : formatFor(props.valueAxis, total);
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
    const { size, geometry, dir } = useChartMeasurement({
        elements: { root: rootRef, plot: plotRef },
        dir: () => props.dir,
        initialSize: props.initialSize,
        defaultGeometry: DEFAULT_COMBO_GEOMETRY,
        readGeometry: readComboChartGeometry,
    });
    /* Room for an axis title, added to its axis area when one is set. */
    const TITLE_SIZE = 16;
    const titleSize = (label) => label ? TITLE_SIZE * geometry.value.textScale : 0;
    const plan = computed(() => {
        const { series, points } = barIndex.value;
        const options = {
            ...size.value,
            geometry: geometry.value,
            pointTitleSize: titleSize(props.pointLabel),
            valueTitleSize: titleSize(props.valueAxis.label),
            dir: dir.value,
            orientation: 'vertical',
            pointCount: points.length,
            slots: props.barLayout === 'grouped' ? Math.max(1, series.length) : 1,
        };
        const region = createComboRegion(options, props.lineAxis
            ? geometry.value.lineAxisSize + titleSize(props.lineAxis.label)
            : 0);
        const extent = (own, lines) => comboExtent(own ? stacks.value : [], own ? barIndex.value.values : [], lines ? lineValues.value : []);
        const [scale, ownScale] = comboScales([
            {
                extent: extent(true, !props.lineAxis),
                domain: props.valueAxis.domain,
            },
            ...(props.lineAxis
                ? [{ extent: extent(false, true), domain: props.lineAxis.domain }]
                : []),
        ], region.height, geometry.value.textScale);
        // There is always one axis; the check is for the type only.
        if (!scale)
            throw new RangeError('No axis');
        const lineScale = ownScale ?? scale;
        const frame = createBarChartFrame(options, region, scale.domain);
        const lineFrame = createBarChartFrame({ ...options, slots: 1 }, region, lineScale.domain);
        const segments = layoutSegments(frame, stacks.value);
        return {
            frame,
            lineFrame,
            scale,
            lineScale,
            segments,
            marks: layoutComboMarks(frame, segments, series.length, lineFrame, lineValues.value),
        };
    });
    // ---- Rows and cells --------------------------------------------------------------------
    /* Every series, for the legend. The place in both lists decides the color, and the
     * place in its own list the other cues. */
    const legend = computed(() => {
        const { series } = fullIndex.value;
        const barCount = barKeys.value.size;
        return series.map((entry, seriesIndex) => {
            const shared = {
                key: entry.key,
                seriesIndex,
                hidden: !index.value.seriesPosition.has(entry.key),
                label: entry.label,
            };
            if (seriesIndex < barCount) {
                const pattern = seriesPattern(entry, seriesIndex);
                const tile = patternTile(pattern);
                const patternId = `${baseId.value}-pattern-${String(seriesIndex)}`;
                return {
                    ...shared,
                    kind: 'bar',
                    series: entry,
                    cues: { pattern },
                    patternId,
                    tile,
                    fill: tile ? `url(#${patternId})` : 'currentColor',
                };
            }
            const axis = props.lineAxis?.label;
            return {
                ...shared,
                kind: 'line',
                label: axis ? text.value.legendItem(entry.label, axis) : entry.label,
                series: entry,
                cues: seriesCues(entry, seriesIndex - barCount),
            };
        });
    });
    /* The shown series in step with `index`, with their cells. */
    const rows = computed(() => {
        const idx = index.value;
        const { frame, lineFrame, marks } = plan.value;
        const { region } = frame;
        const messages = text.value;
        return legend.value
            .filter(({ hidden }) => !hidden)
            .map((entry, rowIndex) => ({
            ...entry,
            cells: idx.points.map((point, pointIndex) => {
                const slot = observationAt(idx, rowIndex, pointIndex);
                const observation = withKind(slot);
                const value = asMeasured(slot);
                const measured = value && withKind(value);
                const valueText = measured ? formatMeasured(measured) : messages.noData;
                const isBar = entry.kind === 'bar';
                const box = frame.place(marks[rowIndex]?.[pointIndex]?.cell ??
                    (isBar
                        ? missingCell(frame, pointIndex, rowIndex)
                        : missingCell(lineFrame, pointIndex)));
                return {
                    key: slotKey(entry.key, point.key),
                    pointIndex,
                    observation,
                    valueText,
                    name: messages.cellName(observation, valueText, isBar ? totals.value?.[pointIndex] : undefined),
                    activatable: measured !== undefined && isActivatable(measured),
                    style: {
                        left: percent(box.left - region.left, region.width),
                        top: percent(box.top - region.top, region.height),
                        width: percent(box.width, region.width),
                        height: percent(box.height, region.height),
                    },
                };
            }),
        }));
    });
    const summary = computed(() => {
        const messages = text.value;
        const shown = rows.value;
        return [
            // With every series hidden, the text in place of the grid says so.
            !allHidden.value &&
                messages.summary({
                    bars: shown.flatMap((row) => (row.kind === 'bar' ? [row.series] : [])),
                    lines: shown.flatMap((row) => row.kind === 'line' ? [row.series] : []),
                    points: index.value.points,
                }),
            shown.some((row) => row.cells.some((cell) => cell.activatable)) &&
                messages.activateHint,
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
        inspectAt: (x, y) => inspectComboAt(plan.value.frame, plan.value.marks, x, y),
        resolvePress: (x, y, focused, touch) => resolveComboPress(plan.value.frame, plan.value.marks, x, y, focused, touch),
        isActivatable: (observation) => isActivatable(withKind(observation)),
        messages: () => ({
            empty: emptyText.value,
            noDataToOpen: (observation) => text.value.noDataToOpen(withKind(observation)),
            notOpenable: (observation) => text.value.notOpenable(withKind(observation)),
        }),
        onActivate: (activation) => {
            emit('activate', withKind(activation));
        },
        linkedPoint: () => props.linkedPoint,
        onInspect: (ref) => {
            emit('inspect', ref);
        },
        // Leaving the grid sideways and then going up reaches the readout.
        keepsInspection: (target) => plotRef.value?.contains(target) ?? false,
    });
    // ---- Drawing ---------------------------------------------------------------------------
    const drawing = computed(() => {
        const { frame, lineFrame, scale, lineScale, segments, marks } = plan.value;
        const { textScale, tickSpacing } = geometry.value;
        const titleInset = 10 * textScale;
        const { region } = frame;
        const rtl = frame.dir === 'rtl';
        const right = region.left + region.width;
        const bottom = region.top + region.height;
        const valueY = (own, value) => px(bottom - own.valueOffset(value));
        const across = (value) => {
            const y = valueY(frame, value);
            return { x1: px(region.left), x2: px(right), y1: y, y2: y };
        };
        /* A value axis beside the region, on the left or on the right of the page. */
        const beside = (part, onLeft, title, own, ticks, axis) => {
            const titleX = px(onLeft ? titleInset : frame.width - titleInset);
            const middleY = px(region.top + region.height / 2);
            return {
                part,
                gridlines: part === 'axis-value' ? ticks.map(across) : [],
                ticks: ticks.map((value) => ({
                    key: String(value),
                    text: formatFor(axis, value),
                    x: px(onLeft ? region.left - 6 : right + 6),
                    y: valueY(own, value),
                    'text-anchor': onLeft ? 'end' : 'start',
                    'dominant-baseline': 'middle',
                })),
                title: title && {
                    text: title,
                    x: titleX,
                    y: middleY,
                    'dominant-baseline': 'middle',
                    transform: `rotate(${onLeft ? '-90' : '90'} ${String(titleX)} ${String(middleY)})`,
                },
            };
        };
        const axes = [
            beside('axis-value', !rtl, props.valueAxis.label, frame, scale.ticks, props.valueAxis),
            ...(props.lineAxis
                ? [
                    beside('axis-line-value', rtl, props.lineAxis.label, lineFrame, lineScale.ticks, props.lineAxis),
                ]
                : []),
            {
                part: 'axis-point',
                gridlines: [],
                ticks: tickIndices(frame.pointCount, frame.space, tickSpacing).flatMap((pointIndex) => {
                    const point = index.value.points[pointIndex];
                    return point
                        ? [
                            {
                                key: point.key,
                                text: point.label,
                                x: pointX(pointIndex),
                                y: px(bottom + 16 * textScale),
                                'text-anchor': 'middle',
                            },
                        ]
                        : [];
                }),
                title: props.pointLabel && {
                    text: props.pointLabel,
                    x: px(region.left + region.width / 2),
                    y: px(bottom + (16 + TITLE_SIZE) * textScale),
                },
            },
        ];
        const bars = rows.value.flatMap((row, rowIndex) => row.kind === 'bar'
            ? [
                {
                    ...row,
                    paths: row.cells.flatMap((cell) => {
                        const segment = segments[cell.pointIndex]?.[rowIndex];
                        return segment && segment.length > 0
                            ? [
                                {
                                    cell,
                                    clipped: segment.clipped,
                                    d: segmentPath(frame, cell.pointIndex, segment, rowIndex),
                                },
                            ]
                            : [];
                    }),
                },
            ]
            : []);
        const lines = rows.value.flatMap((row, rowIndex) => {
            if (row.kind === 'bar')
                return [];
            const values = index.value.values[rowIndex] ?? [];
            const { marker, dash } = row.cues;
            const center = (pointIndex) => ({
                x: pointX(pointIndex),
                y: valueY(lineFrame, values[pointIndex] ?? 0),
            });
            const runs = seriesRuns(values);
            return [
                {
                    ...row,
                    dashArray: DASH_ARRAY[dash],
                    open: isOpenMarker(marker),
                    paths: runs
                        .filter((run) => run.length > 1)
                        .map((run) => linePath(run.map(center), false)),
                    markers: runs.flatMap((run) => run.flatMap((pointIndex) => {
                        const cell = row.cells[pointIndex];
                        const { x, y } = center(pointIndex);
                        return cell
                            ? [
                                {
                                    cell,
                                    d: markerPath(marker, x, y),
                                    isolated: run.length === 1,
                                    clipped: marks[rowIndex]?.[pointIndex]?.clipped,
                                },
                            ]
                            : [];
                    })),
                },
            ];
        });
        return {
            viewBox: pathData(0, 0, frame.width, frame.height),
            axes,
            bars,
            lines,
            baseline: across(0),
            marks: bars.length > 0
                ? layoutMarks(frame, stacks.value, barIndex.value, props.barLayout === 'grouped')
                : [],
        };
    });
    function pointX(pointIndex) {
        const { frame } = plan.value;
        return px(frame.place({
            valueStart: 0,
            valueSize: 0,
            pointStart: frame.pointCenter(pointIndex),
            pointSize: 0,
        }).left);
    }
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
        const { region, height } = plan.value.frame;
        return {
            position: 'absolute',
            left: '0',
            right: '0',
            top: '0',
            height: percent(region.top, height),
        };
    });
    // ---- Readout ---------------------------------------------------------------------------
    const readout = computed(() => {
        const slot = inspected.value;
        if (!slot)
            return undefined;
        const { pointIndex } = slot;
        const point = index.value.points[pointIndex];
        const active = index.value.series[slot.seriesIndex];
        if (!point || !active)
            return undefined;
        const { frame } = plan.value;
        const fraction = frame.width > 0 ? pointX(pointIndex) / frame.width : 0;
        return {
            point,
            rows: rows.value.map(({ kind, series, seriesIndex, cues, cells }) => ({
                kind,
                series,
                seriesIndex,
                value: cells[pointIndex]?.observation.value,
                text: cells[pointIndex]?.valueText ?? text.value.noData,
                ...cues,
            })),
            total: totals.value?.[pointIndex],
            activeSeriesKey: active.key,
            guide: rectPath(frame.place({
                valueStart: 0,
                valueSize: frame.valueLength,
                pointStart: pointIndex * frame.space,
                pointSize: frame.space,
            })),
            side: (frame.dir === 'rtl' ? 1 - fraction : fraction) <= 0.5 ? 'start' : 'end',
            style: {
                '--ghost-combo-chart-readout-x': `${String(px(fraction * 100))}%`,
            },
        };
    });
    /* The total stands after the bars, so it is not read as a sum of everything. */
    const readoutParts = computed(() => {
        const { rows: all = [], total } = readout.value ?? {};
        const bars = all.filter(({ kind }) => kind === 'bar');
        return [
            ...bars.map((row) => ({ row })),
            ...(total ? [{ total }] : []),
            ...all.slice(bars.length).map((row) => ({ row })),
        ];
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
    /* Column headers and the cells of each point, with the total after the bars. */
    const table = computed(() => {
        const barCount = barIndex.value.series.length;
        const withTotal = (entries, total) => totals.value
            ? [...entries.slice(0, barCount), total, ...entries.slice(barCount)]
            : entries;
        return {
            heads: withTotal(rows.value.map(({ key, series }) => ({ key, label: series.label })), { key: '', label: text.value.total }),
            rows: index.value.points.map((point, pointIndex) => ({
                point,
                cells: withTotal(rows.value.flatMap(({ cells }) => {
                    const cell = cells[pointIndex];
                    return cell ? [{ key: cell.key, cell, text: cell.valueText }] : [];
                }), { key: '', text: totals.value?.[pointIndex]?.text ?? '' }),
            })),
        };
    });
    // ---- Development warnings --------------------------------------------------------------
    if (process.env.NODE_ENV !== 'production') {
        const codes = {
            duplicateKey: 'GHOST243',
            duplicateValue: 'GHOST244',
            droppedValue: 'GHOST245',
            outsideDomain: 'GHOST246',
            invalidDomain: 'GHOST247',
        };
        const clippedOn = (axis) => ({
            codes,
            domain: () => props[axis]?.domain,
            isUsableDomain: isBarDomain,
            isOutside: ({ seriesIndex, pointIndex, }) => {
                const mark = plan.value.marks[seriesIndex]?.[pointIndex];
                const own = mark?.kind === 'line' && props.lineAxis;
                return mark?.clipped === true && (axis === 'lineAxis') === Boolean(own);
            },
        });
        warnAboutChartData({
            index,
            input: () => [[...props.bars, ...props.lines], props.points],
            size: ['GhostComboChart', 60],
            ...clippedOn('valueAxis'),
        });
        warnAboutChartData({ index, ...clippedOn('lineAxis') });
        watch(() => {
            const { scale, lineScale } = plan.value;
            return JSON.stringify(Object.entries({ valueAxis: scale, lineAxis: lineScale })
                .filter(([, { extended }]) => extended)
                .map(([axis, { domain }]) => [axis, ...domain]));
        }, (extended) => {
            for (const [axis, low, high] of JSON.parse(extended))
                logGhostCode('GHOST248', {
                    axis: String(axis),
                    low: String(low),
                    high: String(high),
                });
        }, { immediate: true });
        watch(() => props.lineAxis &&
            // An empty title is left out on purpose, as on a phone.
            ['valueAxis', 'lineAxis'].find((axis) => props[axis]?.label === undefined), (axis) => {
            if (axis)
                logGhostCode('GHOST249', { axis });
        }, { immediate: true });
    }
    // ---- Exposed ---------------------------------------------------------------------------
    let __VLS_exposed;
    defineExpose({ focusPoint, focusPlot });
    const __VLS_defaults = {
        barLayout: 'stacked',
        valueAxis: () => ({}),
        lineAxis: undefined,
        totals: undefined,
        pointLabel: undefined,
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
        __VLS_withDotValue(DASH_ARRAY, {});
        __VLS_withDotValue(allHidden, {});
        __VLS_withDotValue(drawing, {});
        __VLS_withDotValue(readout, {});
        __VLS_withDotValue(inspectedKey, {});
        __VLS_withDotValue(readoutVisible, {});
        __VLS_withDotValue(rows, {});
        __VLS_withDotValue(index, {});
        __VLS_withDotValue(pressActivates, {});
        __VLS_withDotValue(openedKey, {});
        __VLS_withDotValue(tabStopKey, {});
        __VLS_withDotValue(focusVisibleKey, {});
        __VLS_withDotValue(tableOpen, {});
        __VLS_withDotValue(tableShown, {});
        __VLS_withDotValue(table, {});
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ref: "root",
            ...{ class: "ghost-combo-chart" },
            'data-part': "root",
            'data-ghost-combo-chart': true,
            'data-bar-layout': (__VLS_ctx.barLayout),
            'data-dir': (__VLS_unwrap(dir, {})),
        });
        /** @type {__VLS_StyleScopedClasses['ghost-combo-chart']} */ ;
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
                        key: (entry.key), ...(__VLS_unwrap(itemAttributes, {})(entry.series)), dataPart: "legend-item", dataKind: (entry.kind), dataSeriesIndex: (entry.seriesIndex), dataPattern: (entry.kind === 'bar' ? entry.cues.pattern : undefined), dataMarker: (entry.kind === 'line' ? entry.cues.marker : undefined), dataDash: (entry.kind === 'line' ? entry.cues.dash : undefined),
                    }));
                    const __VLS_9 = __VLS_8({
                        key: (entry.key),
                        ...(__VLS_unwrap(itemAttributes, {})(entry.series)),
                        dataPart: "legend-item",
                        dataKind: (entry.kind),
                        dataSeriesIndex: (entry.seriesIndex),
                        dataPattern: (entry.kind === 'bar' ? entry.cues.pattern : undefined),
                        dataMarker: (entry.kind === 'line' ? entry.cues.marker : undefined),
                        dataDash: (entry.kind === 'line' ? entry.cues.dash : undefined),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
                    var __VLS_10;
                    const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
                    if (entry.kind === 'bar') {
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
                    }
                    else {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
                            'data-part': "legend-sample",
                            'aria-hidden': "true",
                            focusable: "false",
                            width: "28",
                            height: "12",
                            viewBox: "0 0 28 12",
                        });
                        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                            d: "M0 6H28",
                            stroke: "currentColor",
                            'stroke-width': "2",
                            'stroke-dasharray': (DASH_ARRAY.value[entry.cues.dash]),
                        });
                        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                            d: (__VLS_unwrap(markerPath, {})(entry.cues.marker, 14, 6)),
                            fill: (__VLS_unwrap(isOpenMarker, {})(entry.cues.marker) ? 'none' : 'currentColor'),
                            stroke: "currentColor",
                            'stroke-width': "1.5",
                        });
                    }
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        dir: "auto",
                    });
                    (entry.label);
                    // @ts-ignore
                    [barLayout, dir, isEmpty, interactiveLegend, interactiveLegend, interactiveLegend, interactiveLegend, interactiveLegend, legend, legend, text, toolbarListeners, itemAttributes, DASH_ARRAY, markerPath, isOpenMarker,];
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
                    ...{ onPointerleave: (__VLS_unwrap(onAreaPointerleave, {})) },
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
                        [allHidden, emptyText, onAreaPointerleave, drawing, drawing,];
                    }
                    const __VLS_21 = __VLS_tryAsConstant((axis.ticks));
                    for (const [{ key, text: tickText, ...tick }] of __VLS_vFor(__VLS_nonNull(__VLS_21))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.text, __VLS_intrinsics.text)({
                            key: (key),
                            'data-part': "tick",
                            ...(tick),
                            fill: "currentColor",
                        });
                        (tickText);
                        // @ts-ignore
                        [];
                    }
                    if (axis.title) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.text, __VLS_intrinsics.text)({
                            'data-part': "axis-title",
                            ...({ ...axis.title, text: undefined }),
                            'text-anchor': "middle",
                            fill: "currentColor",
                        });
                        (axis.title.text);
                    }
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
                const __VLS_22 = __VLS_tryAsConstant((drawing.value.bars));
                for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_22))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.g, __VLS_intrinsics.g)({
                        key: (entry.key),
                        'data-part': "series",
                        'data-kind': "bar",
                        'data-dimmed': (__VLS_unwrap(dimmed, {})(entry.key)),
                        'data-series-index': (entry.seriesIndex),
                        'data-pattern': (entry.cues.pattern),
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
                    const __VLS_23 = __VLS_tryAsConstant((entry.paths));
                    for (const [{ cell, d, clipped }] of __VLS_vFor(__VLS_nonNull(__VLS_23))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                            key: (cell.key),
                            'data-part': "bar",
                            'data-point-index': (cell.pointIndex),
                            d: (d),
                            fill: (entry.fill),
                            stroke: "currentColor",
                            'data-activatable': (cell.activatable ? '' : undefined),
                            'data-inspected': (inspectedKey.value === cell.key ? '' : undefined),
                            'data-clipped': (clipped ? '' : undefined),
                        });
                        // @ts-ignore
                        [drawing, readout, readout, dimmed, inspectedKey,];
                    }
                    // @ts-ignore
                    [];
                }
                __VLS_asFunctionalElement1(__VLS_intrinsics.line)({
                    'data-part': "baseline",
                    ...(drawing.value.baseline),
                    stroke: "currentColor",
                });
                const __VLS_24 = __VLS_tryAsConstant((drawing.value.marks));
                for (const [mark] of __VLS_vFor(__VLS_nonNull(__VLS_24))) {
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
                const __VLS_25 = __VLS_tryAsConstant((drawing.value.lines));
                for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_25))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.g, __VLS_intrinsics.g)({
                        key: (entry.key),
                        'data-part': "series",
                        'data-kind': "line",
                        'data-dimmed': (__VLS_unwrap(dimmed, {})(entry.key)),
                        'data-series-index': (entry.seriesIndex),
                        'data-marker': (entry.cues.marker),
                        'data-dash': (entry.cues.dash),
                        fill: "none",
                        'stroke-linejoin': "round",
                        'stroke-linecap': "round",
                    });
                    const __VLS_26 = __VLS_tryAsConstant((entry.paths));
                    for (const [d, i] of __VLS_vFor(__VLS_nonNull(__VLS_26))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                            key: (`casing-${i}`),
                            'data-part': "line-casing",
                            d: (d),
                            stroke: "Canvas",
                            'stroke-width': "4",
                        });
                        // @ts-ignore
                        [drawing, dimmed,];
                    }
                    const __VLS_27 = __VLS_tryAsConstant((entry.paths));
                    for (const [d, i] of __VLS_vFor(__VLS_nonNull(__VLS_27))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                            key: (i),
                            'data-part': "line",
                            d: (d),
                            stroke: "currentColor",
                            'stroke-width': "2",
                            'stroke-dasharray': (entry.dashArray),
                        });
                        // @ts-ignore
                        [];
                    }
                    const __VLS_28 = __VLS_tryAsConstant((entry.markers));
                    for (const [{ cell, d, isolated, clipped }] of __VLS_vFor(__VLS_nonNull(__VLS_28))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                            key: (cell.key),
                        });
                        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                            'data-part': "marker-casing",
                            d: (d),
                            fill: "Canvas",
                            stroke: "Canvas",
                            'stroke-width': "3.5",
                        });
                        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                            'data-part': "marker",
                            'data-point-index': (cell.pointIndex),
                            d: (d),
                            fill: (entry.open ? 'none' : 'currentColor'),
                            stroke: "currentColor",
                            'stroke-width': "1.5",
                            'data-activatable': (cell.activatable ? '' : undefined),
                            'data-inspected': (inspectedKey.value === cell.key ? '' : undefined),
                            'data-isolated': (isolated ? '' : undefined),
                            'data-clipped': (clipped ? '' : undefined),
                        });
                        // @ts-ignore
                        [inspectedKey,];
                    }
                    // @ts-ignore
                    [];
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
                    const __VLS_31 = __VLS_tryAsConstant((__VLS_unwrap(readoutParts, {})));
                    for (const [entry, i] of __VLS_vFor(__VLS_nonNull(__VLS_31))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                            key: (i),
                        });
                        if ('row' in entry) {
                            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                                'data-part': "readout-row",
                                'data-kind': (entry.row.kind),
                                'data-series-index': (entry.row.seriesIndex),
                                'data-pattern': (entry.row.kind === 'bar' ? entry.row.pattern : undefined),
                                'data-marker': (entry.row.kind === 'line' ? entry.row.marker : undefined),
                                'data-dash': (entry.row.kind === 'line' ? entry.row.dash : undefined),
                            });
                            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                                dir: "auto",
                            });
                            (entry.row.series.label);
                            (' ');
                            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                                dir: "auto",
                            });
                            (entry.row.text);
                        }
                        else {
                            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                                'data-part': "readout-total",
                                'data-incomplete': (entry.total.incomplete ? '' : undefined),
                            });
                            (text.value.total);
                            (entry.total.text);
                        }
                        // @ts-ignore
                        [text, readout, readout, readout, readout, readout, readout, readout, readout, bandStyle, readoutVisible, readoutParts,];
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
                const __VLS_32 = __VLS_tryAsConstant((rows.value));
                for (const [row, rowIndex] of __VLS_vFor(__VLS_nonNull(__VLS_32))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                        key: (row.key),
                        role: "row",
                        'data-part': "row",
                        'data-kind': (row.kind),
                        'aria-rowindex': (rowIndex + 1),
                        'aria-label': (row.series.label),
                    });
                    const __VLS_33 = __VLS_tryAsConstant((row.cells));
                    for (const [cell] of __VLS_vFor(__VLS_nonNull(__VLS_33))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
                            key: (cell.key),
                            ref: (__VLS_unwrap(cellRef, {})(row.key, cell.observation.pointKey)),
                            role: "gridcell",
                            'data-part': "cell",
                            'aria-colindex': (cell.pointIndex + 1),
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
                        [summaryId, inspectedKey, label, rows, rows, index, pressActivates, gridStyle, gridListeners, cellRef, openedKey, openedKey, tabStopKey, focusVisibleKey,];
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
                __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
                    scope: "col",
                });
                (__VLS_ctx.pointLabel ?? text.value.pointColumn);
                const __VLS_34 = __VLS_tryAsConstant((table.value.heads));
                for (const [head] of __VLS_vFor(__VLS_nonNull(__VLS_34))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
                        key: (head.key),
                        scope: "col",
                    });
                    (head.label);
                    // @ts-ignore
                    [text, text, text, text, allHidden, allHidden, label, valuesTable, toggleTable, tableOpen, tableOpen, tableOpen, tableId, tableId, tableShown, pointLabel, table,];
                }
                __VLS_asFunctionalElement1(__VLS_intrinsics.tbody, __VLS_intrinsics.tbody)({});
                const __VLS_35 = __VLS_tryAsConstant((table.value.rows));
                for (const [row] of __VLS_vFor(__VLS_nonNull(__VLS_35))) {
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
                    const __VLS_36 = __VLS_tryAsConstant((row.cells));
                    for (const [{ key, cell, text: value }] of __VLS_vFor(__VLS_nonNull(__VLS_36))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({
                            key: (key),
                        });
                        if (cell?.activatable) {
                            const __VLS_37 = ChartTableAction || ChartTableAction;
                            // @ts-ignore
                            const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
                                // @ts-ignore
                                ...{ 'onPress': {} }, register: (__VLS_unwrap(tableButtonRef, {})(cell.observation.seriesKey, cell.observation.pointKey)), href: (__VLS_unwrap(tableHref, {})(cell.observation)), opened: (openedKey.value === key),
                            }));
                            const __VLS_39 = __VLS_38({
                                ...{ 'onPress': {} },
                                register: (__VLS_unwrap(tableButtonRef, {})(cell.observation.seriesKey, cell.observation.pointKey)),
                                href: (__VLS_unwrap(tableHref, {})(cell.observation)),
                                opened: (openedKey.value === key),
                            }, ...__VLS_functionalComponentArgsRest(__VLS_38));
                            let __VLS_42;
                            const __VLS_43 = {
                                /** @type {typeof __VLS_42.press} */
                                onPress: (...[$event]) => {
                                    void $event;
                                    if (!(!isEmpty.value))
                                        throw 0;
                                    if (!(!allHidden.value && tableShown.value))
                                        throw 0;
                                    if (!(cell?.activatable))
                                        throw 0;
                                    return (__VLS_unwrap(onTableButtonClick, {})(cell.observation.seriesKey, cell.observation.pointKey));
                                    // @ts-ignore
                                    [openedKey, table, tableButtonRef, tableHref, onTableButtonClick,];
                                },
                            };
                            void __VLS_43;
                            var __VLS_40;
                            var __VLS_41;
                            const { default: __VLS_44 } = __VLS_nonNull(__VLS_40.slots);
                            (value);
                            const __VLS_45 = GhostVisuallyHidden || GhostVisuallyHidden;
                            // @ts-ignore
                            const __VLS_46 = __VLS_asFunctionalComponent1(__VLS_45, new __VLS_45({
                            // @ts-ignore
                            }));
                            const __VLS_47 = __VLS_46({}, ...__VLS_functionalComponentArgsRest(__VLS_46));
                            var __VLS_48;
                            const { default: __VLS_50 } = __VLS_nonNull(__VLS_48.slots);
                            (text.value.tableButtonContext(cell.observation));
                            // @ts-ignore
                            [text,];
                            // @ts-ignore
                            [];
                        }
                        else {
                            (value);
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
            const __VLS_52 = __VLS_asFunctionalSlot(__VLS_slots.empty);
            __VLS_52({});
            (__VLS_unwrap(emptyText, {}));
        }
        const __VLS_53 = GhostVisuallyHidden || GhostVisuallyHidden;
        // @ts-ignore
        const __VLS_54 = __VLS_asFunctionalComponent1(__VLS_53, new __VLS_53({
            // @ts-ignore
            dataPart: "status", role: "status",
        }));
        const __VLS_55 = __VLS_54({
            dataPart: "status",
            role: "status",
        }, ...__VLS_functionalComponentArgsRest(__VLS_54));
        var __VLS_56;
        const { default: __VLS_58 } = __VLS_nonNull(__VLS_56.slots);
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
