import { asMeasured, findChartInputIssues, isValidDomain, observationAt, slotKey, keepReferenceBands, keepReferenceLines, } from '@ghostvue/core/chart-parts';
import { computed, nextTick, onBeforeUnmount, onBeforeUpdate, onMounted, onUpdated, shallowRef, watch, } from 'vue';
import { LABEL_SIZE, PRESS_SLOP, applyMove, moveForKey, repairTabStop, refKey, slotStop, } from './chart-model';
import { logGhostCode } from './dev-codes';
import { useConfigLocale } from './ghost-config-provider';
import { useTextDirection } from './text-direction';
import { useControllableState } from './use-controllable-state';
import { useEscapeDismissableLayer } from './use-dismissable-layer';
/** Plot size, geometry variables and direction, measured after mount. */
export function useChartMeasurement(options) {
    const { elements } = options;
    const size = shallowRef({ ...options.initialSize });
    const geometry = shallowRef(options.defaultGeometry);
    // Follows a `dir` change on an ancestor; `measure` picks up any other change.
    const { dir, read: readDir } = useTextDirection(elements.root, options.dir);
    let resizeObserver;
    let measureFrame = 0;
    function measure() {
        measureFrame = 0;
        const plot = elements.plot.value;
        const root = elements.root.value;
        if (!root || !plot)
            return;
        readDir();
        const width = plot.clientWidth;
        const height = plot.clientHeight;
        // A chart that is not laid out (display: none, or a test DOM) keeps its layout.
        if (width <= 0 || height <= 0)
            return;
        const style = getComputedStyle(root);
        const tick = plot.querySelector('[data-part="tick"]');
        const nextGeometry = options.readGeometry((property) => style.getPropertyValue(property), Math.max(1, (tick ? fontSize(tick) : 0) / LABEL_SIZE), fontSize(root.ownerDocument.documentElement));
        if (!sameLengths(nextGeometry, geometry.value))
            geometry.value = nextGeometry;
        const nextSize = { width, height };
        if (!sameLengths(nextSize, size.value))
            size.value = nextSize;
    }
    function scheduleMeasure() {
        if (measureFrame !== 0)
            return;
        measureFrame = requestAnimationFrame(measure);
    }
    function observePlot() {
        resizeObserver?.disconnect();
        if (!elements.plot.value)
            return;
        if (typeof ResizeObserver === 'undefined') {
            scheduleMeasure();
            return;
        }
        resizeObserver ??= new ResizeObserver(scheduleMeasure);
        resizeObserver.observe(elements.plot.value);
    }
    onMounted(() => {
        observePlot();
        // The plot is re-created after the empty state; observe the new element.
        watch(elements.plot, observePlot, { flush: 'post' });
    });
    onBeforeUnmount(() => {
        resizeObserver?.disconnect();
        cancelAnimationFrame(measureFrame);
    });
    return { size, geometry, dir, measure };
}
/* 0 where nothing computes a size, such as a test DOM. */
function fontSize(element) {
    return parseFloat(getComputedStyle(element).fontSize) || 0;
}
/* Both hold only numbers, in the order of the same defaults. */
function sameLengths(a, b) {
    return String(Object.values(a)) === String(Object.values(b));
}
/** Rows are series and columns points, the same ones for every series. */
function moveInTable({ series, points }, slot, move) {
    return applyMove(slot, move, series.length, points.length);
}
function activeElement() {
    return typeof document === 'undefined' ? null : document.activeElement;
}
function focusElement(element) {
    if (!element)
        return false;
    element.focus({ preventScroll: true });
    return true;
}
/* Older engines throw on the selector; treat that as not focus-visible. */
export function matchesFocusVisible(element) {
    try {
        return element.matches(':focus-visible');
    }
    catch {
        return false;
    }
}
// The returned members are inferred: they are read by the charts only.
export function useChartInteraction(options) {
    const { index, elements } = options;
    const repair = options.repair ?? repairTabStop;
    // ---- Tab stop and focus ----------------------------------------------------------------
    /*
     * The index the DOM currently shows. `focusPoint` resolves against it, so a
     * call in the same tick as a prop change sees what is rendered, as the spec
     * requires; it is replaced after each render.
     */
    let renderedIndex = index.value;
    const isEmpty = () => index.value.series.length === 0 || index.value.points.length === 0;
    const tabStop = shallowRef(repair(undefined, index.value, index.value));
    const plotFocused = shallowRef(false);
    const focusVisibleKey = shallowRef();
    const tabStopKey = computed(() => refKey(tabStop.value));
    /* Elements by slot key, and the reverse, kept by per-key ref callbacks. */
    const cellElements = new Map();
    const cellSlots = new WeakMap();
    const tableButtons = new Map();
    const refCallbacks = new Map();
    function elementRef(registry, prefix, seriesKey, pointKey) {
        const key = slotKey(seriesKey, pointKey);
        const cacheKey = `${prefix}${key}`;
        let callback = refCallbacks.get(cacheKey);
        if (!callback) {
            callback = (element) => {
                if (element instanceof HTMLElement) {
                    registry.set(key, element);
                    cellSlots.set(element, { seriesKey, pointKey });
                }
                else {
                    registry.delete(key);
                }
            };
            refCallbacks.set(cacheKey, callback);
        }
        return callback;
    }
    const cellRef = (seriesKey, pointKey) => elementRef(cellElements, 'cell', seriesKey, pointKey);
    const tableButtonRef = (seriesKey, pointKey) => elementRef(tableButtons, 'button', seriesKey, pointKey);
    function stopAt(idx, slot) {
        return slotStop(idx, slot.seriesIndex, slot.pointIndex);
    }
    /** Focuses a rendered slot and makes it the Tab stop. */
    function focusSlot(slot) {
        const stop = stopAt(renderedIndex, slot);
        const element = cellElements.get(refKey(stop));
        if (!element)
            return false;
        tabStop.value = stop;
        return focusElement(element);
    }
    function renderedSlot(ref) {
        const seriesIndex = renderedIndex.seriesPosition.get(ref.seriesKey);
        const pointIndex = renderedIndex.pointPosition.get(ref.pointKey);
        if (seriesIndex === undefined || pointIndex === undefined)
            return undefined;
        return { seriesIndex, pointIndex };
    }
    function tabStopSlot() {
        return tabStop.value ? renderedSlot(tabStop.value) : undefined;
    }
    /** Keys of the focused cell or table button. */
    function focusedKeys() {
        const active = activeElement();
        return active instanceof HTMLElement ? cellSlots.get(active) : undefined;
    }
    /*
     * Data changes keep the Tab stop by keys (spec "Data changes"). A structure
     * change replaces every cell and keeps it the same way.
     */
    watch([index, () => options.pointRows?.()], ([next], [previous]) => {
        tabStop.value = repair(tabStop.value, next, previous);
        // A resting pointer sends no event, so look again at where it is.
        pointerSlot.value =
            pointerSlot.value && lastMove && !isEmpty()
                ? options.inspectAt(lastMove.x, lastMove.y)
                : undefined;
    }, { flush: 'pre' });
    /*
     * A cell or table button loses focus when a render moves or removes it. Focus
     * then goes to the element in its place, so the screen reader reads it: a
     * button that is gone (`activatable` and the table's open state can do that
     * too, so this follows renders) falls back to its value's cell. The table's
     * toggle, which goes away when `valuesTable` changes, falls back to the Tab
     * stop. Without data the empty state says why.
     */
    let focusBefore;
    onBeforeUpdate(() => {
        const active = activeElement();
        const keys = focusedKeys();
        const slot = keys && renderedSlot(keys);
        // Removing the focused cell sends `focusout`, which can render once more
        // before the updated hook. Focus is gone by then, so keep the first answer.
        if (slot) {
            focusBefore = {
                stop: stopAt(renderedIndex, slot),
                button: !elements.grid.value?.contains(active),
            };
        }
        else if (elements.empty.value?.contains(active)) {
            focusBefore = { button: false };
        }
        else if (active && active === elements.tableToggle?.value) {
            focusBefore = { stop: tabStop.value, button: false };
        }
    });
    onUpdated(() => {
        const before = focusBefore;
        const previous = renderedIndex;
        focusBefore = undefined;
        renderedIndex = index.value;
        updatePressActivates();
        if (!before || activeElement() !== document.body)
            return;
        const stop = repair(before.stop, renderedIndex, previous);
        if (!stop) {
            plotFocused.value = false;
            focusElement(elements.empty.value);
            announce(options.messages().empty);
            return;
        }
        const button = before.button && tableButtons.get(refKey(stop));
        if (button)
            focusElement(button);
        else
            focusSlot(stop);
    });
    // ---- Announcements ---------------------------------------------------------------------
    const statusMessage = shallowRef('');
    function announce(message) {
        if (message.length === 0)
            return;
        if (statusMessage.value === message) {
            // Live regions ignore identical text; clear it first.
            statusMessage.value = '';
            void nextTick(() => {
                statusMessage.value = message;
            });
        }
        else {
            statusMessage.value = message;
        }
    }
    // ---- Activation ------------------------------------------------------------------------
    /** Enter, an exact click, or a qualifying press on a slot that already has focus. */
    function activateOrAnnounce(slot, origin) {
        const observation = observationAt(renderedIndex, slot.seriesIndex, slot.pointIndex);
        const measured = asMeasured(observation);
        if (!measured) {
            announce(options.messages().noDataToOpen(observation));
            return;
        }
        if (!options.isActivatable(measured)) {
            announce(options.messages().notOpenable(observation));
            return;
        }
        const activation = {
            seriesKey: measured.seriesKey,
            pointKey: measured.pointKey,
            series: measured.series,
            point: measured.point,
            value: measured.value,
            origin,
        };
        options.onActivate(activation);
    }
    function onTableButtonClick(seriesKey, pointKey) {
        const slot = renderedSlot({ seriesKey, pointKey });
        if (!slot)
            return;
        // Safari does not focus a clicked button; the handler expects focus here.
        focusElement(tableButtons.get(slotKey(seriesKey, pointKey)));
        activateOrAnnounce(slot, 'table');
    }
    // ---- Keyboard --------------------------------------------------------------------------
    function handleKeydown(event) {
        if (event.altKey || event.metaKey || event.isComposing)
            return;
        const current = tabStopSlot();
        if (!current)
            return;
        if (event.key === 'Enter') {
            if (event.ctrlKey || event.shiftKey)
                return;
            event.preventDefault();
            activateOrAnnounce(current, 'plot');
            return;
        }
        const isArrow = event.key.startsWith('Arrow');
        if (isArrow && (event.ctrlKey || event.shiftKey))
            return;
        const move = moveForKey(event.key, event.ctrlKey, options.dir.value);
        if (!move)
            return;
        // Handled keys are consumed at edges too, so the page does not scroll.
        event.preventDefault();
        focusSlot((options.move ?? moveInTable)(renderedIndex, current, move));
    }
    function handleFocusin(event) {
        const target = event.target;
        if (!(target instanceof HTMLElement))
            return;
        const slot = cellSlots.get(target);
        if (!slot)
            return;
        pointerLeft = false;
        plotFocused.value = true;
        // Assistive technology can move focus to any cell; it becomes the Tab stop.
        const rendered = renderedSlot(slot);
        if (rendered)
            tabStop.value = stopAt(renderedIndex, rendered);
        focusVisibleKey.value = matchesFocusVisible(target)
            ? refKey(slot)
            : undefined;
    }
    function handleFocusout(event) {
        const next = event.relatedTarget;
        if (next instanceof Node && elements.grid.value?.contains(next))
            return;
        plotFocused.value = false;
        focusVisibleKey.value = undefined;
        reportStop();
    }
    // ---- Pointer ---------------------------------------------------------------------------
    /** Pointer-inspected slot; set on hover or a touch drag. */
    const pointerSlot = shallowRef();
    const pressActivates = shallowRef(false);
    const readoutDismissed = shallowRef(false);
    let press;
    /* The click that follows a pointerup the grid handled (spec "programmatic clicks"). */
    let clickMarker;
    let pendingMove;
    /* The pointer left last, so a change of the inspected value is not a choice. */
    let pointerLeft = false;
    /* The move that `pointerSlot` was read from. */
    let lastMove;
    let moveFrame = 0;
    function toFrame(clientX, clientY) {
        const plot = elements.plot.value;
        if (!plot)
            return { x: 0, y: 0 };
        const rect = plot.getBoundingClientRect();
        const { width, height } = options.layoutSize?.() ?? rect;
        const scaleX = rect.width > 0 ? width / rect.width : 1;
        const scaleY = rect.height > 0 ? height / rect.height : 1;
        return {
            x: (clientX - rect.left) * scaleX,
            y: (clientY - rect.top) * scaleY,
        };
    }
    function wouldActivate(x, y) {
        const focused = focusedKeys();
        const resolved = options.resolvePress(x, y, focused && renderedSlot(focused), false);
        if (!resolved?.inside)
            return false;
        const measured = asMeasured(observationAt(renderedIndex, resolved.seriesIndex, resolved.pointIndex));
        return measured !== undefined && options.isActivatable(measured);
    }
    function flushMove() {
        moveFrame = 0;
        const move = pendingMove;
        pendingMove = undefined;
        if (!move || isEmpty())
            return;
        lastMove = move;
        pointerLeft = false;
        pointerSlot.value = options.inspectAt(move.x, move.y);
        // Pointing at the value that already has focus changes no key.
        if (showsLink.value)
            inspectOwn();
        updatePressActivates();
    }
    function updatePressActivates() {
        pressActivates.value = !!(pointerSlot.value &&
            lastMove &&
            lastMove.pointerType !== 'touch' &&
            wouldActivate(lastMove.x, lastMove.y));
    }
    function scheduleMove(event) {
        pendingMove = {
            ...toFrame(event.clientX, event.clientY),
            pointerType: event.pointerType,
        };
        if (moveFrame === 0)
            moveFrame = requestAnimationFrame(flushMove);
    }
    function handlePointerdown(event) {
        clickMarker = undefined;
        if (!event.isPrimary || event.button !== 0) {
            press = undefined;
            return;
        }
        press = {
            pointerId: event.pointerId,
            pointerType: event.pointerType,
            startX: event.clientX,
            startY: event.clientY,
            focused: focusedKeys(),
            dragged: false,
        };
    }
    function handleMousedown(event) {
        // Focus moves only to the resolved observation, never by hit-testing the
        // overlapping cells (spec "Press resolution").
        event.preventDefault();
    }
    function handlePointermove(event) {
        if (press?.pointerId === event.pointerId && !press.dragged) {
            if (Math.hypot(event.clientX - press.startX, event.clientY - press.startY) >
                PRESS_SLOP) {
                press.dragged = true;
            }
        }
        // Touch inspects only while dragging; mouse and pen inspect on hover.
        if (event.pointerType === 'touch' && !(press?.dragged ?? false))
            return;
        scheduleMove(event);
    }
    function handlePointerup(event) {
        const current = press;
        press = undefined;
        if (current?.pointerId !== event.pointerId)
            return;
        clickMarker = {
            pointerId: event.pointerId,
            clientX: event.clientX,
            clientY: event.clientY,
        };
        if (current.dragged || isEmpty())
            return;
        handlePress(current, toFrame(event.clientX, event.clientY));
    }
    function handlePress(current, point) {
        const touch = current.pointerType === 'touch';
        const resolved = options.resolvePress(point.x, point.y, current.focused && renderedSlot(current.focused), touch);
        if (!resolved)
            return;
        focusSlot(resolved);
        if (touch) {
            // A first tap only focuses; a tap on the already focused observation acts.
            if (resolved.onFocused)
                activateOrAnnounce(resolved, 'plot');
            return;
        }
        const measured = asMeasured(observationAt(renderedIndex, resolved.seriesIndex, resolved.pointIndex));
        if (measured
            ? resolved.inside &&
                (options.isActivatable(measured) || resolved.onFocused)
            : resolved.onFocused) {
            activateOrAnnounce(resolved, 'plot');
        }
    }
    function handlePointercancel() {
        press = undefined;
        clickMarker = undefined;
    }
    function staysInspecting(target) {
        return target instanceof Node && options.keepsInspection(target);
    }
    function dropMove() {
        cancelAnimationFrame(moveFrame);
        moveFrame = 0;
        pendingMove = undefined;
    }
    function endInspection() {
        dropMove();
        pointerLeft = true;
        pointerSlot.value = undefined;
        pressActivates.value = false;
        reportStop();
    }
    function onGridPointerleave(event) {
        // Moving onto the readout band keeps the inspection and freezes it.
        if (event.pointerType !== 'touch' && staysInspecting(event.relatedTarget))
            dropMove();
        else
            endInspection();
    }
    /** For the element around the grid whose own leave ends the inspection. */
    function onAreaPointerleave(event) {
        if (staysInspecting(event.relatedTarget))
            return;
        endInspection();
    }
    function handleClick(event) {
        const marker = clickMarker;
        clickMarker = undefined;
        if (marker) {
            const pointerId = event.pointerId;
            const matches = typeof pointerId === 'number'
                ? pointerId === marker.pointerId
                : Math.abs(event.clientX - marker.clientX) <= 1 &&
                    Math.abs(event.clientY - marker.clientY) <= 1;
            // The press rules already handled this click.
            if (matches)
                return;
        }
        const target = event.target;
        if (!(target instanceof HTMLElement))
            return;
        const slot = cellSlots.get(target);
        if (!slot)
            return;
        const rendered = renderedSlot(slot);
        if (!rendered)
            return;
        // Screen-reader, voice-control and programmatic clicks act on their cell exactly.
        focusSlot(rendered);
        activateOrAnnounce(rendered, 'plot');
    }
    // ---- Readout ---------------------------------------------------------------------------
    /** What the user inspects in this chart. */
    const ownSlot = computed(() => {
        if (isEmpty())
            return undefined;
        return pointerSlot.value ?? (plotFocused.value ? tabStop.value : undefined);
    });
    const ownRef = computed(() => {
        const slot = ownSlot.value;
        if (!slot)
            return undefined;
        const series = index.value.series[slot.seriesIndex];
        const point = index.value.points[slot.pointIndex];
        return series && point
            ? { seriesKey: series.key, pointKey: point.key }
            : undefined;
    });
    /* Marks the cell. A link changes no cell, so this never follows one. */
    const inspectedKey = computed(() => refKey(ownRef.value));
    /*
     * Linked charts: `linkedPoint` and the user's own inspection both choose the
     * point that is shown, and the latest change wins.
     */
    const showsLink = shallowRef(options.linkedPoint?.() !== undefined);
    /* The point that is shown, with the series a custom readout can mark. */
    const inspected = computed(() => {
        if (!showsLink.value)
            return ownSlot.value;
        const linked = options.linkedPoint?.();
        const pointIndex = linked === undefined ? undefined : index.value.pointPosition.get(linked);
        return pointIndex === undefined || isEmpty()
            ? undefined
            : { seriesIndex: tabStop.value?.seriesIndex ?? 0, pointIndex };
    });
    /* Key of the last `inspect`, `undefined` after a stop. A link clears it. */
    let reported;
    function report(ref) {
        const key = refKey(ref);
        if (key === reported)
            return;
        reported = key;
        options.onInspect?.(ref);
    }
    /**
     * Reports a stop during the event that caused it. The chart that focus or the
     * pointer goes to reports later, after a render, so its report is the last.
     */
    function reportStop() {
        if (!showsLink.value && !ownSlot.value)
            report(undefined);
    }
    function inspectOwn() {
        showsLink.value = false;
        readoutDismissed.value = false;
        report(ownRef.value);
    }
    watch(inspectedKey, (key) => {
        // Leaving is not inspecting: a newer link stays, and nothing is reported.
        if (showsLink.value && (key === undefined || pointerLeft))
            return;
        inspectOwn();
    });
    watch(() => options.linkedPoint?.(), (linked) => {
        if (linked === undefined) {
            // Hidden everywhere, also where the user still inspects a value.
            showsLink.value = false;
            readoutDismissed.value = true;
            reported = undefined;
            return;
        }
        // This chart's own report, handed back by the application.
        if (!showsLink.value &&
            !readoutDismissed.value &&
            ownRef.value?.pointKey === linked)
            return;
        showsLink.value = true;
        readoutDismissed.value = false;
        reported = undefined;
    });
    const readoutVisible = computed(() => inspected.value !== undefined && !readoutDismissed.value);
    // One Escape hides the readout from any focus position; the next goes to an
    // enclosing overlay. The layer exists only while the readout is rendered. A
    // link has none: Escape belongs to the chart that the user inspects.
    useEscapeDismissableLayer(() => (showsLink.value ? null : elements.readout.value), () => {
        readoutDismissed.value = true;
        report(undefined);
    });
    // ---- Exposed ---------------------------------------------------------------------------
    function focusPoint(ref, focusOptions) {
        const slot = renderedSlot(ref);
        if (!slot)
            return false;
        const key = refKey(ref);
        if (!cellElements.has(key))
            return false;
        if (focusOptions?.origin === 'table') {
            const button = tableButtons.get(key);
            if (button) {
                tabStop.value = stopAt(renderedIndex, slot);
                return focusElement(button);
            }
        }
        return focusSlot(slot);
    }
    function focusPlot() {
        const slot = tabStopSlot();
        return slot ? focusSlot(slot) : false;
    }
    onMounted(() => {
        renderedIndex = index.value;
    });
    onBeforeUnmount(dropMove);
    return {
        tabStopKey,
        focusVisibleKey,
        cellRef,
        tableButtonRef,
        statusMessage,
        pointerSlot,
        pressActivates,
        inspected,
        inspectedKey,
        readoutVisible,
        /** Listeners for the grid element, bound with `v-on`. */
        gridListeners: {
            pointerdown: handlePointerdown,
            pointermove: handlePointermove,
            pointerup: handlePointerup,
            pointercancel: handlePointercancel,
            pointerleave: onGridPointerleave,
            mousedown: handleMousedown,
            click: handleClick,
            keydown: handleKeydown,
            focusin: handleFocusin,
            focusout: handleFocusout,
        },
        onAreaPointerleave,
        onTableButtonClick,
        focusPoint,
        focusPlot,
    };
}
// ---- Value text and activation -----------------------------------------------------------
/** Formats values for cells and ticks, and resolves the `activatable` prop. */
export function useChartValues(props) {
    const locale = useConfigLocale(props);
    const numberFormat = computed(() => new Intl.NumberFormat(locale.value));
    return {
        locale,
        formatMeasured: (observation) => props.formatValue
            ? props.formatValue(observation.value, observation)
            : numberFormat.value.format(observation.value),
        formatNumber: (value) => props.formatValue
            ? props.formatValue(value)
            : numberFormat.value.format(value),
        isActivatable: (observation) => typeof props.activatable === 'function'
            ? props.activatable(observation)
            : props.activatable === true,
        tableHref: (observation) => {
            const measured = asMeasured(observation);
            return measured && props.getValueHref?.(measured);
        },
    };
}
// ---- Values table ----------------------------------------------------------------------
/** Open state of the values table in `toggle` mode, and whether it is shown. */
export function useChartValuesTable(options) {
    const tableOpen = useControllableState({
        prop: options.open,
        defaultValue: options.defaultOpen ?? false,
        onChange: options.onChange,
    });
    return {
        tableOpen,
        tableShown: computed(() => {
            const mode = options.mode();
            return mode === 'visible' || (mode === 'toggle' && tableOpen.value);
        }),
        toggleTable: () => {
            tableOpen.value = !tableOpen.value;
        },
    };
}
/** The most series that a line, bar or combo chart supports. */
const MAX_SERIES = 8;
/**
 * Reports too much data, dropped input, an unusable fixed domain and the first
 * value past a usable one. Call it inside a `process.env.NODE_ENV !== 'production'` check,
 * so consumer bundlers strip it and its messages.
 */
export function warnAboutChartData(options) {
    const { codes, index, isUsableDomain = isValidDomain, isOutside } = options;
    const { outsideDomain } = codes;
    if (options.size) {
        const [component, maxPoints] = options.size;
        const limit = MAX_SERIES * maxPoints;
        const count = computed(() => index.value.series.length * index.value.points.length);
        // Again only after the chart was within the limit.
        watch(() => count.value > limit, (over) => {
            if (over)
                logGhostCode('GHOST256', {
                    component,
                    count: String(count.value),
                    limit: String(limit),
                });
        }, { immediate: true });
    }
    watch(() => (options.input ? findChartInputIssues(...options.input()) : []), (issues) => {
        for (const issue of issues) {
            switch (issue.kind) {
                case 'duplicate-series':
                case 'duplicate-point':
                    logGhostCode(codes.duplicateKey, {
                        kind: issue.kind === 'duplicate-series' ? 'series' : 'point',
                        key: issue.key,
                    });
                    break;
                case 'duplicate-value':
                    logGhostCode(codes.duplicateValue, {
                        series: issue.seriesKey,
                        point: issue.pointKey,
                    });
                    break;
                case 'unknown-point':
                    logGhostCode(codes.droppedValue, {
                        series: issue.seriesKey,
                        point: issue.pointKey,
                        problem: 'names no point in points',
                    });
                    break;
                case 'non-finite':
                    logGhostCode(codes.droppedValue, {
                        series: issue.seriesKey,
                        point: issue.pointKey,
                        problem: `is not a finite number (${String(issue.value)})`,
                    });
                    break;
            }
        }
    }, { immediate: true });
    watch(options.domain, (domain) => {
        if (domain === undefined || isUsableDomain(domain))
            return;
        logGhostCode(codes.invalidDomain, {
            low: String(domain[0]),
            high: String(domain[1]),
        });
    }, { immediate: true });
    if (!outsideDomain || !isOutside)
        return;
    watch(() => [index.value, options.domain()], ([idx, domain]) => {
        if (domain === undefined || !isUsableDomain(domain))
            return;
        for (const [seriesIndex, row] of idx.values.entries()) {
            for (const [pointIndex, value] of row.entries()) {
                if (value === undefined ||
                    !isOutside({ seriesIndex, pointIndex }, value, domain)) {
                    continue;
                }
                logGhostCode(outsideDomain, {
                    series: idx.series[seriesIndex]?.key ?? '',
                    point: idx.points[pointIndex]?.key ?? '',
                    value: String(value),
                    low: String(domain[0]),
                    high: String(domain[1]),
                });
                return;
            }
        }
    }, { immediate: true });
}
/**
 * Reports reference lines and bands that are dropped, and the first line that a
 * fixed domain leaves out. Same rules as `warnAboutChartData` for where to call it.
 */
export function warnAboutReferences(options) {
    const { codes } = options;
    watch(options.lines, (lines) => {
        lines.forEach((line, position) => {
            if (keepReferenceLines([line]).length > 0)
                return;
            logGhostCode(codes.line, {
                prop: 'referenceLines',
                position: String(position),
                problem: Number.isFinite(line.value)
                    ? 'an empty label'
                    : `a value that is not a finite number (${String(line.value)})`,
            });
        });
    }, { immediate: true });
    watch(options.bands, (bands) => {
        bands.forEach((band, position) => {
            if (keepReferenceBands([band]).length > 0)
                return;
            logGhostCode(codes.band, {
                prop: 'referenceBands',
                position: String(position),
                problem: isValidDomain([band.from, band.to])
                    ? 'an empty label'
                    : `ends that are not two finite numbers in order (from ${String(band.from)} to ${String(band.to)})`,
            });
        });
    }, { immediate: true });
    watch([() => keepReferenceLines(options.lines()), options.domain], ([lines, domain]) => {
        if (!domain)
            return;
        const [low, high] = domain;
        const outside = lines.find(({ value }) => value < low || value > high);
        if (!outside)
            return;
        logGhostCode(codes.outside, {
            label: outside.label,
            value: String(outside.value),
            low: String(low),
            high: String(high),
        });
    }, { immediate: true });
}
