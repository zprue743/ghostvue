import { asMeasured, indexChart, observationAt, slotKey, } from '@ghostvue/core/chart-parts';
import { computed, shallowRef, useTemplateRef, watch } from 'vue';
import { cellMessages, refKey } from './chart-model';
import { logGhostCode } from './dev-codes';
import { useConfigMessages } from './ghost-config-provider';
import { MAX_CELLS, defaultHeatmapMessages, heatmapScale, isValidThresholds, } from './heatmap-model';
import { useChartInteraction, useChartValues, warnAboutChartData, } from './use-chart-interaction';
import { useGhostId } from './use-ghost-id';
import { visuallyHiddenStyle } from './use-ghost-visually-hidden';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    /*
     * Headless GhostHeatmap (docs/components/heatmap-spec.md). A real table is the
     * grid: series are rows, points are columns, and every value is a cell with its
     * exact number in its name. Keys, presses and focus are the other charts'.
     *
     * Native attributes, `class` and `style` fall through to the root.
     */
    const props = withDefaults(defineProps(), {
        seriesLabel: undefined,
        showValues: true,
        valueDomain: undefined,
        thresholds: undefined,
        formatValue: undefined,
        locale: undefined,
        dir: undefined,
        activatable: false,
        openedPoint: undefined,
        messages: undefined,
    });
    const emit = defineEmits();
    const __VLS_slots = defineSlots();
    void __VLS_slots;
    const summaryId = useGhostId('ghost-heatmap-summary');
    const rootRef = useTemplateRef('root');
    const bandRef = useTemplateRef('band');
    const readoutRef = useTemplateRef('readout');
    const scrollerRef = useTemplateRef('scroller');
    const gridRef = useTemplateRef('grid');
    const emptyRef = useTemplateRef('empty');
    const configMessages = useConfigMessages('heatmap', () => props.messages);
    const text = computed(() => ({
        ...cellMessages,
        ...defaultHeatmapMessages,
        ...configMessages.value,
    }));
    // ---- Data ------------------------------------------------------------------------------
    const index = computed(() => indexChart(props.series, props.points));
    const scale = computed(() => heatmapScale(index.value.values, props.valueDomain, props.thresholds));
    const { formatMeasured, formatNumber, isActivatable } = useChartValues(props);
    const optionalNumber = (value) => value === undefined ? undefined : formatNumber(value);
    const legend = computed(() => scale.value.levels.map((level) => ({
        level,
        text: text.value.level(level, optionalNumber(level.from), optionalNumber(level.to)),
    })));
    /* The rows with the text of every cell. Apart from focus and inspection, so a
     * key press does not call the application again. */
    const rows = computed(() => index.value.series.map((series, seriesIndex) => ({
        series,
        cells: index.value.points.map((point, pointIndex) => {
            const observation = observationAt(index.value, seriesIndex, pointIndex);
            const measured = asMeasured(observation);
            const valueText = measured ? formatMeasured(measured) : text.value.noData;
            return {
                key: slotKey(series.key, point.key),
                point,
                observation,
                text: valueText,
                name: text.value.cellName(observation, valueText),
                level: measured && scale.value.levelOf(measured.value),
                activatable: measured && isActivatable(measured),
                shown: props.showValues ? (measured ? valueText : '—') : undefined,
            };
        }),
    })));
    const cellAt = ({ seriesIndex, pointIndex }) => rows.value[seriesIndex]?.cells[pointIndex];
    const summaryText = computed(() => {
        const summary = text.value.summary({
            series: index.value.series,
            points: index.value.points,
            lowest: optionalNumber(scale.value.lowest),
            highest: optionalNumber(scale.value.highest),
        });
        return rows.value
            .flatMap(({ cells }) => cells)
            .some(({ activatable }) => activatable)
            ? `${summary} ${text.value.activateHint}`
            : summary;
    });
    const openedKey = computed(() => refKey(props.openedPoint));
    // ---- Interaction -----------------------------------------------------------------------
    /*
     * The browser lays out the table, so only the arrow keys and scrolling need the
     * direction. It is read right before, because a table that keeps its size does
     * not report that the page changed it.
     */
    const direction = shallowRef('ltr');
    function readDirection() {
        if (rootRef.value)
            direction.value = getComputedStyle(rootRef.value)
                .direction;
    }
    /**
     * The rendered place of the cell at a position in the table. `'kept'` between
     * two cells and on a column header, and `undefined` on a row header.
     */
    function placeAt(x, y) {
        const table = gridRef.value;
        // jsdom has no layout and no elementFromPoint.
        if (!table || !('elementFromPoint' in document))
            return undefined;
        const box = table.getBoundingClientRect();
        // A fixed header can cover a cell, so the boxes of the cells do not tell.
        const cell = document
            .elementFromPoint(box.left + x, box.top + y)
            ?.closest('td, th');
        const row = cell?.closest('tr');
        if (!cell || !row?.rowIndex)
            return 'kept';
        return cell.cellIndex > 0
            ? { seriesIndex: row.rowIndex - 1, pointIndex: cell.cellIndex - 1 }
            : undefined;
    }
    const { tabStopKey, focusVisibleKey, cellRef, statusMessage, pointerSlot, pressActivates, inspected, inspectedKey, readoutVisible, gridListeners, onAreaPointerleave, focusPoint, focusPlot, } = useChartInteraction({
        index,
        dir: direction,
        elements: {
            plot: gridRef,
            grid: gridRef,
            readout: readoutRef,
            empty: emptyRef,
        },
        inspectAt: (x, y) => {
            const place = placeAt(x, y);
            // On the way to the readout over the column headers, the last cell stays.
            const slot = place === 'kept' ? pointerSlot.value : place;
            return slot && cellAt(slot) && slot;
        },
        resolvePress: (x, y, focused) => {
            const place = placeAt(x, y);
            return typeof place === 'object'
                ? {
                    ...place,
                    inside: true,
                    onFocused: !!focused && cellAt(focused) === cellAt(place),
                }
                : undefined;
        },
        isActivatable,
        messages: () => text.value,
        onActivate: (activation) => {
            emit('activate', activation);
        },
        keepsInspection: (target) => [scrollerRef, bandRef].some(({ value }) => value?.contains(target)),
    });
    /*
     * Scrolls a focused cell into view, clear of headers that a stylesheet keeps in
     * place. The boxes tell whether it does: a header that scrolls away never covers
     * a cell.
     */
    function revealCell({ target }) {
        // Nothing else in the table takes focus.
        const cell = target;
        const rowHeader = cell.parentElement?.firstElementChild;
        const columnHeader = gridRef.value?.rows[0]?.cells[cell.cellIndex];
        // jsdom has neither method.
        if (!rowHeader || !columnHeader || !('scrollBy' in cell))
            return;
        readDirection();
        cell.scrollIntoView({
            block: 'nearest',
            inline: 'nearest',
            behavior: 'instant',
        });
        const box = cell.getBoundingClientRect();
        const side = rowHeader.getBoundingClientRect();
        scrollerRef.value?.scrollBy({
            left: direction.value === 'rtl'
                ? Math.max(0, box.right - side.left)
                : Math.min(0, box.left - side.right),
            top: Math.min(0, box.top - columnHeader.getBoundingClientRect().bottom),
            behavior: 'instant',
        });
    }
    /*
     * The keys that mark a cell of a row, for `v-memo`: focus and inspection change
     * two cells, so only their rows render again.
     */
    const marksIn = ({ cells }) => [
        tabStopKey.value,
        inspectedKey.value,
        focusVisibleKey.value,
        openedKey.value,
    ].map((marked) => cells.some(({ key }) => key === marked) && marked);
    // ---- Readout ---------------------------------------------------------------------------
    const inspectedCell = computed(() => inspected.value && cellAt(inspected.value));
    /** A press target of at least 24 pixels, which no stylesheet can shrink. */
    const CELL_STYLE = { minWidth: '24px', height: '24px' };
    // ---- Development warnings --------------------------------------------------------------
    if (process.env.NODE_ENV !== 'production') {
        warnAboutChartData({
            input: () => [props.series, props.points],
            codes: {
                duplicateKey: 'GHOST250',
                duplicateValue: 'GHOST251',
                droppedValue: 'GHOST252',
                invalidDomain: 'GHOST253',
            },
            index,
            domain: () => props.valueDomain,
        });
        watch(() => props.thresholds, (thresholds) => {
            if (thresholds && !isValidThresholds(thresholds))
                logGhostCode('GHOST254', { thresholds: `[${thresholds.join(', ')}]` });
        }, { immediate: true });
        watch(() => index.value.series.length * index.value.points.length, (count) => {
            if (count > MAX_CELLS)
                logGhostCode('GHOST255', {
                    count: String(count),
                    limit: String(MAX_CELLS),
                });
        }, { immediate: true });
    }
    // ---- Exposed ---------------------------------------------------------------------------
    let __VLS_exposed;
    defineExpose({
        focusPoint,
        focusPlot,
    });
    const __VLS_defaults = {
        seriesLabel: undefined,
        showValues: true,
        valueDomain: undefined,
        thresholds: undefined,
        formatValue: undefined,
        locale: undefined,
        dir: undefined,
        activatable: false,
        openedPoint: undefined,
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
        __VLS_withDotValue(legend, {});
        __VLS_withDotValue(index, {});
        __VLS_withDotValue(text, {});
        __VLS_withDotValue(inspectedCell, {});
        __VLS_withDotValue(readoutVisible, {});
        __VLS_withDotValue(pressActivates, {});
        __VLS_withDotValue(openedKey, {});
        __VLS_withDotValue(tabStopKey, {});
        __VLS_withDotValue(inspectedKey, {});
        __VLS_withDotValue(focusVisibleKey, {});
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ref: "root",
            ...{ class: "ghost-heatmap" },
            'data-part': "root",
            'data-ghost-heatmap': true,
            dir: (props.dir),
            'data-values': (__VLS_ctx.showValues ? 'shown' : 'hidden'),
            'data-level-count': (legend.value.length),
        });
        /** @type {__VLS_StyleScopedClasses['ghost-heatmap']} */ ;
        if (index.value.series.length && index.value.points.length) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                id: (__VLS_unwrap(summaryId, {})),
                'data-part': "summary",
                ...{ style: (__VLS_unwrap(visuallyHiddenStyle, {})) },
            });
            (__VLS_unwrap(summaryText, {}));
            if (legend.value.length) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
                    'data-part': "legend",
                    'aria-label': (text.value.legendLabel),
                });
                const __VLS_0 = __VLS_tryAsConstant((legend.value));
                for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                        key: (entry.level.index),
                        'data-part': "legend-item",
                        'data-level': (entry.level.index),
                    });
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
                        'data-part': "legend-sample",
                        'aria-hidden': "true",
                    });
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        dir: "auto",
                    });
                    (entry.text);
                    // @ts-ignore
                    [showValues, legend, legend, legend, index, index, summaryId, visuallyHiddenStyle, summaryText, text,];
                }
            }
            if (!__VLS_ctx.showValues) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    ...{ onPointerleave: (__VLS_unwrap(onAreaPointerleave, {})) },
                    ref: "band",
                    'data-part': "readout-band",
                });
                if (inspectedCell.value && readoutVisible.value) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                        ref: "readout",
                        'data-part': "readout",
                        'aria-hidden': "true",
                    });
                    const __VLS_2 = __VLS_asFunctionalSlot(__VLS_slots.readout);
                    __VLS_2({
                        ...(inspectedCell.value.observation),
                        text: (inspectedCell.value.text),
                        level: (inspectedCell.value.level),
                    });
                    (inspectedCell.value.name);
                }
            }
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ onKeydown: (readDirection) },
                ...{ onFocusin: (revealCell) },
                ...{ onPointerleave: (__VLS_unwrap(onAreaPointerleave, {})) },
                ref: "scroller",
                role: "region",
                'data-part': "scroller",
                'aria-label': (__VLS_ctx.label),
                ...{ style: {} },
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.table, __VLS_intrinsics.table)({
                ref: "grid",
                role: "grid",
                'data-part': "grid",
                'aria-label': (__VLS_ctx.label),
                'aria-readonly': "true",
                'aria-describedby': (__VLS_unwrap(summaryId, {})),
                'data-press-activates': (pressActivates.value ? '' : undefined),
            });
            (__VLS_unwrap(gridListeners, {}));
            __VLS_asFunctionalElement1(__VLS_intrinsics.thead, __VLS_intrinsics.thead)({});
            __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({});
            if (__VLS_ctx.seriesLabel) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
                    scope: "col",
                    'data-part': "column-header",
                });
                (__VLS_ctx.seriesLabel);
            }
            else {
                __VLS_asFunctionalElement1(__VLS_intrinsics.td)({
                    'data-part': "column-header",
                });
            }
            const __VLS_3 = __VLS_tryAsConstant((index.value.points));
            for (const [point] of __VLS_vFor(__VLS_nonNull(__VLS_3))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
                    key: (point.key),
                    scope: "col",
                    'data-part': "column-header",
                });
                (point.label);
                // @ts-ignore
                [showValues, index, summaryId, onAreaPointerleave, onAreaPointerleave, inspectedCell, inspectedCell, inspectedCell, inspectedCell, inspectedCell, readoutVisible, label, label, pressActivates, gridListeners, seriesLabel, seriesLabel,];
            }
            __VLS_asFunctionalElement1(__VLS_intrinsics.tbody, __VLS_intrinsics.tbody)({});
            const __VLS_4 = __VLS_tryAsConstant((__VLS_unwrap(rows, {})));
            for (const [row] of __VLS_vFor(__VLS_nonNull(__VLS_4))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({
                    key: (row.series.key),
                    'data-part': "row",
                });
                const __VLS_5 = __VLS_asFunctionalDirective(__VLS_directives.vMemo, {});
                __VLS_5(__VLS_nonNull(null), { ...__VLS_directiveBindingRestFields, value: ([row, ...__VLS_unwrap(marksIn, {})(row)]), }, ...__VLS_directiveHookArgsRest(__VLS_5));
                __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
                    scope: "row",
                    'data-part': "row-header",
                });
                (row.series.label);
                const __VLS_6 = __VLS_tryAsConstant((row.cells));
                for (const [cell] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({
                        key: (cell.key),
                        ref: (__VLS_unwrap(cellRef, {})(row.series.key, cell.point.key)),
                        role: "gridcell",
                        'data-part': "cell",
                        'aria-label': (cell.name),
                        'aria-current': (openedKey.value === cell.key ? 'true' : undefined),
                        tabindex: (tabStopKey.value === cell.key ? 0 : -1),
                        'data-level': (cell.level?.index),
                        'data-missing': (cell.level ? undefined : ''),
                        'data-activatable': (cell.activatable ? '' : undefined),
                        'data-opened': (openedKey.value === cell.key ? '' : undefined),
                        'data-inspected': (inspectedKey.value === cell.key ? '' : undefined),
                        'data-focus-visible': (focusVisibleKey.value === cell.key ? '' : undefined),
                        ...{ style: (__VLS_unwrap(CELL_STYLE, {})) },
                    });
                    if (cell.shown !== undefined) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                            'data-part': "value",
                        });
                        (cell.shown);
                    }
                    // @ts-ignore
                    [rows, marksIn, cellRef, openedKey, openedKey, tabStopKey, inspectedKey, focusVisibleKey, CELL_STYLE,];
                }
                // @ts-ignore
                [];
            }
        }
        else {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ref: "empty",
                'data-part': "empty",
                tabindex: "-1",
            });
            const __VLS_8 = __VLS_asFunctionalSlot(__VLS_slots.empty);
            __VLS_8({});
            (text.value.empty);
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            'data-part': "status",
            role: "status",
            ...{ style: (__VLS_unwrap(visuallyHiddenStyle, {})) },
        });
        (__VLS_unwrap(statusMessage, {}));
        // @ts-ignore
        [visuallyHiddenStyle, text, statusMessage,];
        return {};
    };
    void [__VLS_template];
    return {};
})()) => ({}));
export default {};
