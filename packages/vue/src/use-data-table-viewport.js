import { computed, nextTick, onBeforeUnmount, onMounted, shallowRef, triggerRef, watch, } from 'vue';
import { createDataTableVirtualPositions, toDataTableVirtualRange, } from './data-table-virtual';
import { logGhostCode } from './dev-codes';
import { getTabbableElements } from './get-tabbable-elements';
import { computeVirtualWindow, createFixedSizeIndex, createPrefixSizeIndex, createVirtualSizeCache, getAnchorAdjustment, getScrollOffsetForIndex, normalizeItemSize, normalizeVirtualCount, } from './virtual-window';
function prefersReducedMotion() {
    return (typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}
function scrollBehavior(behavior) {
    return behavior === 'smooth' && !prefersReducedMotion() ? 'smooth' : 'auto';
}
/** Stops per spec "Terms": tabbable with an effective `tabIndex` of exactly 0. */
function stopsIn(root) {
    if (!root)
        return [];
    return getTabbableElements(root).filter((element) => element.tabIndex === 0);
}
function isFollowing(reference, other) {
    return Boolean(reference.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING);
}
function queryChanged(previous, next) {
    if (previous.sorting.length !== next.sorting.length)
        return true;
    if (previous.sorting.some((entry, index) => {
        const other = next.sorting[index];
        return entry.id !== other?.id || entry.desc !== other.desc;
    })) {
        return true;
    }
    if (!Object.is(previous.globalFilter, next.globalFilter))
        return true;
    if (previous.columnFilters.length !== next.columnFilters.length)
        return true;
    if (previous.columnFilters.some((entry, index) => {
        const other = next.columnFilters[index];
        return entry.id !== other?.id || !Object.is(entry.value, other.value);
    })) {
        return true;
    }
    return (previous.pagination.pageIndex !== next.pagination.pageIndex ||
        previous.pagination.pageSize !== next.pagination.pageSize);
}
/** Spacers for a window whose start or end was widened after the math ran. */
function spacersFor(index, start, end, pinned) {
    const spacers = [];
    const push = (position, size) => {
        if (size > 0)
            spacers.push({ position, size });
    };
    if (pinned === undefined) {
        push('before', index.offsetOf(start));
        push('after', index.totalSize - index.offsetOf(end));
    }
    else if (pinned < start) {
        push('before', index.offsetOf(pinned));
        push('between', index.offsetOf(start) - index.offsetOf(pinned + 1));
        push('after', index.totalSize - index.offsetOf(end));
    }
    else {
        push('before', index.offsetOf(start));
        push('between', index.offsetOf(pinned) - index.offsetOf(end));
        push('after', index.totalSize - index.offsetOf(pinned + 1));
    }
    return spacers;
}
export function useDataTableViewport(options) {
    const { context } = options;
    const dev = process.env.NODE_ENV !== 'production';
    const warned = new Set();
    function warnOnce(code, replacements) {
        if (!dev || warned.has(code))
            return;
        warned.add(code);
        logGhostCode(code, replacements);
    }
    // ---- Inputs ---------------------------------------------------------
    const rowModel = computed(() => context.rowModel());
    const footerRowCount = computed(() => normalizeVirtualCount(options.footerRowCount(), 0, 0));
    const overscan = computed(() => normalizeVirtualCount(options.overscan(), 5, 1));
    const initialRowCount = computed(() => normalizeVirtualCount(options.initialRowCount(), 20, 1));
    const tabSearchLimit = computed(() => normalizeVirtualCount(options.tabSearchLimit(), 200, 1));
    const rowHeight = computed(() => {
        const value = options.rowHeight();
        const normalized = normalizeItemSize(value);
        if (normalized.replaced)
            warnOnce('GHOST058', { value: String(value) });
        return normalized.size;
    });
    const measuredMode = computed(() => options.rowHeightMode() === 'measured');
    const positions = computed(() => createDataTableVirtualPositions(rowModel.value.map((entry) => ({
        rowId: entry.rowId,
        isExpanded: context.isRowExpanded(entry.rowId),
    })), footerRowCount.value));
    // ---- Measurement cache ----------------------------------------------
    // A primitive row has no identity of its own; the `data` array stands in,
    // so a refresh re-measures it.
    const sourceOf = (row) => typeof row === 'object' && row !== null ? row : context.data();
    const rowSizes = createVirtualSizeCache();
    const detailSizes = createVirtualSizeCache();
    // The caches stay plain Maps; triggering this ref after a write tells the
    // size index to rebuild without making consumer rows reactive.
    const sizeCaches = shallowRef({ rowSizes, detailSizes });
    const sizeIndex = computed(() => {
        const caches = sizeCaches.value;
        const rows = rowModel.value;
        const estimate = rowHeight.value;
        const detailSize = (index) => {
            const entry = rows[index];
            if (!entry || !context.isRowExpanded(entry.rowId))
                return 0;
            // Unmeasured detail rows use the row estimate (spec "SSR and hydration").
            return (caches.detailSizes.get(entry.rowId, sourceOf(entry.row)) ?? estimate);
        };
        if (!measuredMode.value) {
            const extras = new Map();
            rows.forEach((entry, index) => {
                if (context.isRowExpanded(entry.rowId)) {
                    extras.set(index, detailSize(index));
                }
            });
            return createFixedSizeIndex(rows.length, estimate, extras);
        }
        return createPrefixSizeIndex(rows.length, (index) => {
            const entry = rows[index];
            if (!entry)
                return estimate;
            const size = caches.rowSizes.get(entry.rowId, sourceOf(entry.row)) ?? estimate;
            return size + detailSize(index);
        });
    });
    // ---- Scroll state ---------------------------------------------------
    const mounted = shallowRef(false);
    const scrollTop = shallowRef(0);
    const viewportSize = shallowRef(0);
    const preBodySize = shallowRef(0);
    const pinnedRowId = shallowRef();
    const focusRowId = shallowRef();
    const catcherTabIndex = shallowRef(-1);
    function readScroll() {
        const element = options.element.value;
        if (!element)
            return;
        scrollTop.value = element.scrollTop;
        viewportSize.value = element.clientHeight;
    }
    /** The last revealed row, kept until the rows around it are measured. */
    let reveal;
    /** Target of a smooth scroll that is still running. */
    let glideTop;
    let glideTimer;
    /** The window the DOM holds. */
    let renderedWindow;
    /** The offset is where it was set, or at the end of a body that shrank. */
    function isScrolledTo(element, top) {
        const end = element.scrollHeight - element.clientHeight;
        return Math.abs(element.scrollTop - Math.min(top, end)) <= 1;
    }
    /**
     * Follows a smooth scroll until the offset rests. Its target came from
     * estimated heights, so a revealed row is then aligned once more. A scroll
     * that the user stopped is left where it is.
     */
    function followGlide(top) {
        glideTop = top;
        let last;
        const check = () => {
            const element = options.element.value;
            if (!element)
                return;
            if (element.scrollTop !== last) {
                last = element.scrollTop;
                glideTimer = setTimeout(check, 100);
                return;
            }
            glideTop = undefined;
            const target = reveal;
            reveal = undefined;
            if (!target || !isScrolledTo(element, top))
                return;
            const index = positions.value.displayIndexOf(target.rowId);
            if (index !== undefined)
                revealIndex(index, target.align);
        };
        check();
    }
    function stopFollowing() {
        clearTimeout(glideTimer);
        glideTop = reveal = undefined;
    }
    let frame;
    function onScroll() {
        if (frame !== undefined)
            return;
        frame = requestAnimationFrame(() => {
            frame = undefined;
            readScroll();
        });
    }
    // ---- Window -----------------------------------------------------------
    const windowState = computed(() => {
        const index = sizeIndex.value;
        const count = index.count;
        let window;
        if (!mounted.value) {
            // Server and first client render: no viewport size yet (spec "SSR and
            // hydration"). Rows [0, initialRowCount) plus the 'after' spacer.
            const end = Math.min(initialRowCount.value, count);
            window = {
                start: 0,
                end,
                pinned: [],
                visibleStart: 0,
                visibleEnd: end,
                count,
                spacers: spacersFor(index, 0, end, undefined),
            };
        }
        else {
            const pinnedIndex = pinnedRowId.value === undefined
                ? undefined
                : positions.value.displayIndexOf(pinnedRowId.value);
            window = computeVirtualWindow({
                index,
                bodyOffset: scrollTop.value - preBodySize.value,
                viewportSize: viewportSize.value,
                overscan: overscan.value,
                pinned: pinnedIndex,
            });
            // Focus-driven mounting (spec "Focus retention"): the rows next to the
            // focused row stay mounted even before a scroll event arrives, so the
            // common case keeps native Tab order.
            const focusIndex = focusRowId.value === undefined
                ? undefined
                : positions.value.displayIndexOf(focusRowId.value);
            if (focusIndex !== undefined &&
                focusIndex >= window.start - 1 &&
                focusIndex <= window.end) {
                const start = Math.max(0, Math.min(window.start, focusIndex - 1));
                const end = Math.min(count, Math.max(window.end, focusIndex + 2));
                if (start !== window.start || end !== window.end) {
                    const pinned = window.pinned[0] !== undefined &&
                        (window.pinned[0] < start || window.pinned[0] >= end)
                        ? window.pinned[0]
                        : undefined;
                    window = {
                        ...window,
                        start,
                        end,
                        pinned: pinned === undefined ? [] : [pinned],
                        spacers: spacersFor(index, start, end, pinned),
                    };
                }
            }
        }
        return { window, range: toDataTableVirtualRange(window) };
    });
    const range = computed(() => windowState.value.range);
    // ---- Scroll API -----------------------------------------------------
    /**
     * The viewport's `scroll-padding-block-start` and `-end` in pixels. The
     * sticky-header recipe sets the start padding to the header height; reveals
     * focus with `preventScroll`, so they must keep the row out of that band
     * themselves. `auto` and unparsable values count as 0.
     */
    function scrollPadding(element) {
        const style = getComputedStyle(element);
        const read = (value) => {
            const parsed = Number.parseFloat(value);
            return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
        };
        return {
            start: read(style.scrollPaddingBlockStart),
            end: read(style.scrollPaddingBlockEnd),
        };
    }
    function scrollElementTo(top, behavior) {
        const element = options.element.value;
        if (!element)
            return;
        const max = Math.max(0, element.scrollHeight - element.clientHeight);
        const clamped = Math.min(max, Math.max(0, top));
        stopFollowing();
        if (behavior === 'smooth' && typeof element.scrollTo === 'function') {
            element.scrollTo({ top: clamped, behavior });
            followGlide(clamped);
            return;
        }
        element.scrollTop = clamped;
        // Recompute the window in this tick instead of waiting for the event.
        readScroll();
    }
    function revealIndex(displayIndex, align = 'nearest', behavior = 'auto') {
        const element = options.element.value;
        if (!element)
            return false;
        readScroll();
        // Align within the scroll port minus scroll padding, so a row revealed
        // above the window lands below a sticky header rather than under it.
        const padding = scrollPadding(element);
        const offset = getScrollOffsetForIndex(sizeIndex.value, displayIndex, Math.max(0, viewportSize.value - padding.start - padding.end), scrollTop.value - preBodySize.value + padding.start, align);
        if (offset === undefined)
            return false;
        scrollElementTo(offset + preBodySize.value - padding.start, behavior);
        // Rows that mount now can differ from their estimate and push the target
        // out of view, so `measure` aligns it again.
        const next = windowState.value.window;
        const rowId = rowIdAt(displayIndex);
        if (rowId !== undefined &&
            (glideTop !== undefined ||
                next.start !== renderedWindow?.start ||
                next.end !== renderedWindow.end)) {
            reveal = { rowId, align, top: element.scrollTop };
        }
        return true;
    }
    function scrollToRow(rowId, scrollOptions) {
        const displayIndex = positions.value.displayIndexOf(rowId);
        if (displayIndex === undefined || !options.element.value)
            return false;
        return revealIndex(displayIndex, scrollOptions?.align ?? 'nearest', scrollBehavior(scrollOptions?.behavior));
    }
    function scrollToOffset(offset, scrollOptions) {
        if (!Number.isFinite(offset))
            return;
        scrollElementTo(offset, scrollBehavior(scrollOptions?.behavior));
    }
    function getScrollOffset() {
        return options.element.value?.scrollTop ?? 0;
    }
    // ---- DOM reads --------------------------------------------------------
    function tableElement() {
        return options.element.value?.querySelector('table') ?? null;
    }
    function rowGroup(displayIndex) {
        const table = tableElement();
        if (!table)
            return [];
        const found = [];
        for (const body of table.tBodies) {
            for (const row of body.rows) {
                if (row.getAttribute('data-virtual-index') === String(displayIndex)) {
                    found.push(row);
                }
            }
        }
        return found;
    }
    function rowStops(displayIndex) {
        return rowGroup(displayIndex).flatMap((row) => stopsIn(row));
    }
    function leadingStops() {
        const table = tableElement();
        if (!table)
            return [];
        return [...stopsIn(table.caption), ...stopsIn(table.tHead)];
    }
    function trailingStops() {
        return stopsIn(tableElement()?.tFoot);
    }
    function regionOf(target) {
        const element = options.element.value;
        if (!element)
            return undefined;
        if (target === element)
            return { kind: 'viewport' };
        const table = tableElement();
        if (!table?.contains(target))
            return undefined;
        const row = target.closest('tr[data-virtual-index]');
        if (row && table.contains(row)) {
            const index = Number(row.getAttribute('data-virtual-index'));
            return { kind: 'row', index, stops: rowStops(index) };
        }
        if (table.tFoot?.contains(target)) {
            return { kind: 'trailing', stops: trailingStops() };
        }
        if (table.tHead?.contains(target) || table.caption?.contains(target)) {
            return { kind: 'leading', stops: leadingStops() };
        }
        return undefined;
    }
    /**
     * The top edge of a total row that stays in view, if there is one. Also keeps
     * the scroll padding at its height, for the browser and for `scrollToRow`.
     */
    let footPadding = 0;
    function stickyFootTop() {
        const element = options.element.value;
        // The cells stick. The row and the foot keep their place after the rows.
        const cell = tableElement()?.tFoot?.rows[0]?.cells[0];
        const isSticky = cell?.style.insetBlockEnd === '0px';
        const height = isSticky ? cell.offsetHeight : 0;
        if (element && height !== footPadding) {
            footPadding = height;
            element.style.scrollPaddingBlockEnd = height ? `${String(height)}px` : '';
        }
        return isSticky ? cell.getBoundingClientRect().top : undefined;
    }
    /**
     * Scrolls a row that `Tab` reached out from under the total row. The scroll
     * padding alone is not enough: Chromium leaves a focused control where it is
     * while a part of it can be seen.
     */
    function clearStickyFoot(row, target) {
        const element = options.element.value;
        const footTop = stickyFootTop();
        // A pressed control must stay under the pointer.
        if (!element ||
            footTop === undefined ||
            !target.matches(':focus-visible:not(:active)')) {
            return;
        }
        const { top, bottom } = (row.hasAttribute('data-detail-row') ? target : row).getBoundingClientRect();
        // The start of a control taller than the view stays visible.
        const distance = Math.min(bottom - footTop, top - element.getBoundingClientRect().top);
        if (distance > 0)
            scrollElementTo(element.scrollTop + distance, 'auto');
    }
    function rowIdAt(displayIndex) {
        return rowModel.value[displayIndex]?.rowId;
    }
    // ---- Measurement pass ---------------------------------------------------
    let lastInlineSize;
    // Rows and detail rows (with sizes) in the DOM at the last measurement, so
    // a detail row opening or closing above the view can be anchored.
    let lastMounted = new Set();
    let lastDetails = new Map();
    let rowObserver;
    let viewportObserver;
    const observedRows = new Set();
    let observedHead = null;
    let observedCaption = null;
    function observeRows(table) {
        if (!rowObserver)
            return;
        const current = new Set();
        for (const body of table.tBodies) {
            for (const row of body.rows) {
                if (!row.hasAttribute('data-virtual-index'))
                    continue;
                // Fixed mode measures detail rows only.
                if (!measuredMode.value && !row.hasAttribute('data-detail-row')) {
                    continue;
                }
                current.add(row);
            }
        }
        for (const row of observedRows) {
            if (!current.has(row)) {
                rowObserver.unobserve(row);
                observedRows.delete(row);
            }
        }
        for (const row of current) {
            if (!observedRows.has(row)) {
                rowObserver.observe(row);
                observedRows.add(row);
            }
        }
    }
    function observePreBody(table) {
        if (!viewportObserver)
            return;
        const head = table?.tHead ?? null;
        const caption = table?.caption ?? null;
        if (head !== observedHead) {
            if (observedHead)
                viewportObserver.unobserve(observedHead);
            if (head)
                viewportObserver.observe(head);
            observedHead = head;
        }
        if (caption !== observedCaption) {
            if (observedCaption)
                viewportObserver.unobserve(observedCaption);
            if (caption)
                viewportObserver.observe(caption);
            observedCaption = caption;
        }
    }
    /**
     * Reads sizes after a render. `rendered` is false for the pass in
     * `onMounted`, when the DOM still holds the initial rows rather than the
     * current window, so the window checks are skipped.
     */
    function measure(rendered = true) {
        const element = options.element.value;
        if (!element || !mounted.value)
            return;
        // Sizes stored below can already move `windowState` on, before the next
        // render replaces these rows.
        renderedWindow = windowState.value.window;
        const table = tableElement();
        observePreBody(table);
        stickyFootTop();
        const elementTop = element.getBoundingClientRect().top + element.clientTop;
        let anchorDelta = 0;
        // Pre-body size: caption and header, measured as the body's start
        // inside the scroll content (spec "Window computation", step 1).
        const body = table?.tBodies[0];
        const bodyRect = body?.getBoundingClientRect();
        // A body without layout (hidden, or no layout engine) has no position.
        if (bodyRect && bodyRect.height > 0) {
            const nextPreBody = bodyRect.top - elementTop + element.scrollTop;
            const delta = nextPreBody - preBodySize.value;
            if (Math.abs(delta) > 0.5) {
                if (element.scrollTop > preBodySize.value)
                    anchorDelta += delta;
                preBodySize.value = nextPreBody;
            }
        }
        const rows = rowModel.value;
        const changes = [];
        const estimate = rowHeight.value;
        const mismatches = [];
        const nowMounted = new Set();
        const nowDetails = new Map();
        let cacheChanged = false;
        if (table) {
            for (const tableBody of table.tBodies) {
                for (const row of tableBody.rows) {
                    const attribute = row.getAttribute('data-virtual-index');
                    if (attribute === null)
                        continue;
                    const displayIndex = Number(attribute);
                    const entry = rows[displayIndex];
                    if (!entry)
                        continue;
                    const size = row.getBoundingClientRect().height;
                    // A row without layout (a hidden ancestor, or no layout engine)
                    // keeps its estimate rather than collapsing to zero.
                    if (!(size > 0))
                        continue;
                    const source = sourceOf(entry.row);
                    if (row.hasAttribute('data-detail-row')) {
                        nowDetails.set(entry.rowId, size);
                        // What the content held for this detail row before this render:
                        // its last measured size while it was in the DOM, nothing when
                        // its data row was mounted without it (it just opened), else the
                        // size index's estimate.
                        const inDom = lastDetails.get(entry.rowId);
                        const previous = inDom ??
                            (lastMounted.has(entry.rowId)
                                ? 0
                                : (detailSizes.get(entry.rowId, source) ?? estimate));
                        if (detailSizes.set(entry.rowId, source, size))
                            cacheChanged = true;
                        if (previous !== size) {
                            changes.push({
                                index: displayIndex,
                                previousSize: previous,
                                nextSize: size,
                            });
                        }
                    }
                    else {
                        nowMounted.add(entry.rowId);
                        if (measuredMode.value) {
                            const previous = rowSizes.get(entry.rowId, source) ?? estimate;
                            if (rowSizes.set(entry.rowId, source, size))
                                cacheChanged = true;
                            if (previous !== size) {
                                changes.push({
                                    index: displayIndex,
                                    previousSize: previous,
                                    nextSize: size,
                                });
                            }
                        }
                        else if (dev && Math.abs(size - estimate) > 1) {
                            mismatches.push(size);
                        }
                    }
                }
            }
        }
        // A detail row that closed while its data row stayed mounted.
        for (const [rowId, size] of lastDetails) {
            if (nowDetails.has(rowId) || !nowMounted.has(rowId))
                continue;
            const index = positions.value.displayIndexOf(rowId);
            if (index !== undefined) {
                changes.push({ index, previousSize: size, nextSize: 0 });
            }
        }
        lastMounted = nowMounted;
        lastDetails = nowDetails;
        if (mismatches[0] !== undefined) {
            warnOnce('GHOST060', {
                measured: String(mismatches[0]),
                expected: String(estimate),
            });
        }
        if (changes.length > 0) {
            anchorDelta += getAnchorAdjustment(windowState.value.window.visibleStart, changes);
        }
        if (cacheChanged || changes.length > 0)
            triggerRef(sizeCaches);
        // Writing the offset would stop a smooth scroll on its way.
        if (glideTop === undefined) {
            const target = reveal;
            reveal = undefined;
            const index = target && changes.length > 0 && isScrolledTo(element, target.top)
                ? positions.value.displayIndexOf(target.rowId)
                : undefined;
            if (target && index !== undefined)
                revealIndex(index, target.align);
            else if (anchorDelta !== 0)
                element.scrollTop += anchorDelta;
        }
        readScroll();
        if (table)
            observeRows(table);
        if (dev && rendered)
            checkCatcher(element);
        // Layout checks need a layout engine; jsdom and hidden tables have none.
        if (dev && rendered && element.clientHeight > 0) {
            devChecks(element, table, renderedWindow);
        }
        checkProbeResults();
    }
    let measureQueued = false;
    function queueMeasure() {
        if (measureQueued)
            return;
        measureQueued = true;
        void nextTick(() => {
            measureQueued = false;
            measure();
        });
    }
    // ---- Development checks -------------------------------------------------
    /*
     * Reverse entry needs the catcher after the table. The component always
     * renders it last; a standalone layout binds it itself, so a missing or
     * misplaced catcher is only possible there.
     */
    function checkCatcher(element) {
        const catcher = options.catcher.value;
        if (!catcher || element.lastElementChild !== catcher)
            warnOnce('GHOST071');
    }
    function devChecks(element, table, renderedWindow) {
        const window = windowState.value.window;
        const count = window.count;
        if (count > initialRowCount.value &&
            window.start === 0 &&
            window.end === count &&
            viewportSize.value > 0 &&
            viewportSize.value >= preBodySize.value + sizeIndex.value.totalSize) {
            warnOnce('GHOST059', { count: String(count) });
        }
        // Windowing reads block sizes as heights and scrollTop as the block
        // offset, which only holds in a horizontal writing mode (spec: RTL and
        // writing modes). Legacy `tb`/`tb-rl` values are vertical too.
        const writingMode = getComputedStyle(element).getPropertyValue('writing-mode');
        if (/^(vertical|sideways|tb)/.test(writingMode)) {
            warnOnce('GHOST068', { writingMode });
        }
        if (!table)
            return;
        // GhostTable's containHorizontal wraps the table in its own named,
        // focusable scroll region. Inside a viewport that is a second scroll
        // region and Tab stop, so only ancestors between the table and the
        // viewport count; a scroll container elsewhere in a cell is not nesting.
        for (let ancestor = table.parentElement; ancestor && ancestor !== element; ancestor = ancestor.parentElement) {
            if (ancestor.getAttribute('data-part') === 'scroll-container') {
                warnOnce('GHOST069');
                break;
            }
        }
        const style = getComputedStyle(table);
        if (style.borderCollapse === 'separate') {
            const parts = style.borderSpacing.split(/\s+/);
            const block = parts[1] ?? parts[0] ?? '0px';
            if (Number.parseFloat(block) > 0) {
                warnOnce('GHOST061', { spacing: block });
            }
        }
        let dataRows = 0;
        for (const body of table.tBodies) {
            for (const row of body.rows) {
                if (row.hasAttribute('data-virtual-spacer') ||
                    row.hasAttribute('data-detail-row')) {
                    continue;
                }
                dataRows += 1;
            }
        }
        // The window, the pinned row, and the empty-state row.
        const expected = renderedWindow.end - renderedWindow.start + renderedWindow.pinned.length;
        if (renderedWindow.count > 0 && dataRows > expected + 1) {
            warnOnce('GHOST066', {
                mounted: String(dataRows),
                expected: String(expected),
            });
        }
        const footerRows = table.tFoot?.rows.length ?? 0;
        if (footerRows !== footerRowCount.value) {
            warnOnce('GHOST067', {
                expected: String(footerRowCount.value),
                actual: String(footerRows),
            });
        }
        for (const candidate of element.querySelectorAll('[tabindex]')) {
            if (candidate.tabIndex > 0) {
                warnOnce('GHOST062', {
                    element: `<${candidate.tagName.toLowerCase()}>`,
                    tabIndex: String(candidate.tabIndex),
                });
                break;
            }
        }
    }
    // ---- Tab traversal --------------------------------------------------
    /** Without a hint: ids of probed rows read without a control. */
    const knownEmpty = new Set();
    let continuation;
    let pending = false;
    let searchEpoch = 0;
    let movingFocus = false;
    function dropContinuation() {
        continuation = undefined;
    }
    function cancelSearch() {
        if (!pending)
            return;
        pending = false;
        searchEpoch += 1;
        // Focus never stays on the catcher (spec "Reverse entry").
        const element = options.element.value;
        const catcher = options.catcher.value;
        if (element && catcher && document.activeElement === catcher) {
            focusElement(element);
        }
    }
    function resetSearchState() {
        cancelSearch();
        dropContinuation();
    }
    function focusElement(target) {
        movingFocus = true;
        try {
            target.focus({ preventScroll: true });
        }
        finally {
            movingFocus = false;
        }
    }
    /**
     * After every window change: a row the search recorded as empty, or that
     * the hint answered `false` for, that now mounts with a control drops the
     * stale result (spec "Probe results and freshness").
     */
    function checkProbeResults() {
        const window = windowState.value.window;
        const indices = [...window.pinned];
        for (let index = window.start; index < window.end; index += 1) {
            indices.push(index);
        }
        const hint = options.hint();
        for (const index of indices) {
            const rowId = rowIdAt(index);
            if (rowId === undefined)
                continue;
            const isKnownEmpty = knownEmpty.has(rowId);
            const isCovered = continuation?.covered.has(rowId) ?? false;
            if (!isKnownEmpty && !isCovered && !(dev && hint))
                continue;
            if (rowStops(index).length === 0)
                continue;
            if (isKnownEmpty) {
                knownEmpty.delete(rowId);
                warnOnce('GHOST064', { rowId: String(rowId) });
            }
            if (isCovered)
                dropContinuation();
            if (dev && hint && !hint.answer(index)) {
                warnOnce('GHOST063', { rowId: String(rowId) });
            }
        }
    }
    /** Steps 3 and the probe's reads: the first row group with a stop. */
    function scan(from, search) {
        const count = rowModel.value.length;
        const hint = options.hint();
        const step = search.forward ? 1 : -1;
        for (let index = from; index >= 0 && index < count; index += step) {
            const rowId = rowIdAt(index);
            if (rowId === undefined)
                continue;
            if (rowGroup(index).length > 0) {
                // Mounted: the DOM decides. A probed row that did not stay mounted
                // since the press asks the hint first, which only decides coverage.
                const hintTrue = search.probing && hint && !search.mountedAtPress.has(rowId)
                    ? hint.answer(index)
                    : false;
                if (rowStops(index).length > 0)
                    return { kind: 'mounted', index };
                if (!search.probing)
                    continue;
                search.inspected += 1;
                if (!hint) {
                    knownEmpty.add(rowId);
                    search.covered.add(rowId);
                }
                else if (hintTrue) {
                    search.covered.add(rowId);
                }
                if (search.inspected >= tabSearchLimit.value)
                    return { kind: 'limit' };
                continue;
            }
            if (search.covered.has(rowId))
                continue;
            if (hint) {
                if (hint.answer(index))
                    return { kind: 'candidate', index };
                continue;
            }
            if (knownEmpty.has(rowId))
                continue;
            return { kind: 'candidate', index };
        }
        return { kind: 'end' };
    }
    function mountedRowIds() {
        const ids = new Set();
        const table = tableElement();
        if (!table)
            return ids;
        for (const body of table.tBodies) {
            for (const row of body.rows) {
                const attribute = row.getAttribute('data-virtual-index');
                if (attribute === null)
                    continue;
                const rowId = rowIdAt(Number(attribute));
                if (rowId !== undefined)
                    ids.add(rowId);
            }
        }
        return ids;
    }
    function revealElement(target) {
        const element = options.element.value;
        if (!element || target === element)
            return;
        const row = target.closest('tr[data-virtual-index]');
        if (row && element.contains(row)) {
            revealIndex(Number(row.getAttribute('data-virtual-index')));
            return;
        }
        const viewportRect = element.getBoundingClientRect();
        const rect = target.getBoundingClientRect();
        if (rect.top < viewportRect.top) {
            scrollElementTo(element.scrollTop - (viewportRect.top - rect.top), 'auto');
        }
        else if (rect.bottom > viewportRect.bottom) {
            scrollElementTo(element.scrollTop + (rect.bottom - viewportRect.bottom), 'auto');
        }
    }
    function focusRowStop(index, forward) {
        const stops = rowStops(index);
        const target = forward ? stops[0] : stops[stops.length - 1];
        if (!target)
            return false;
        focusElement(target);
        return true;
    }
    /** Steps 3–6 for one press or reverse entry. Returns whether it took over. */
    function startSearch(run, event) {
        const resumed = continuation?.origin === run.origin &&
            continuation.forward === run.forward &&
            continuation.start === run.start
            ? continuation
            : undefined;
        dropContinuation();
        const search = {
            forward: run.forward,
            covered: new Set(resumed?.covered),
            mountedAtPress: mountedRowIds(),
            probing: false,
            inspected: 0,
        };
        const first = scan(run.start, search);
        if (first.kind === 'mounted') {
            if (!run.reverseEntry)
                return; // Step 5: native order lands on it.
            focusRowStop(first.index, false);
            revealIndex(first.index);
            return;
        }
        if (first.kind !== 'candidate') {
            // Step 4: no row in this direction has a control.
            if (run.reverseEntry)
                finishBackward();
            return;
        }
        // Step 6: the target is unmounted.
        event?.preventDefault();
        pending = true;
        const epoch = ++searchEpoch;
        void probe(run, search, first.index, epoch);
    }
    async function probe(run, search, firstCandidate, epoch) {
        let candidate = firstCandidate;
        for (;;) {
            revealIndex(candidate);
            await nextTick();
            if (epoch !== searchEpoch)
                return;
            search.probing = true;
            const result = scan(candidate, search);
            if (result.kind === 'candidate') {
                candidate = result.index;
                continue;
            }
            pending = false;
            if (result.kind === 'mounted') {
                focusRowStop(result.index, run.forward);
                // The settle scroll for a target the window mounted incidentally.
                if (result.index !== candidate)
                    revealIndex(result.index);
                return;
            }
            if (result.kind === 'limit') {
                stopAt(run, search, false, 'reached tabSearchLimit');
                return;
            }
            // End of the rows in this direction.
            if (!run.forward) {
                finishBackward();
                return;
            }
            const trailing = trailingStops()[0];
            if (trailing) {
                focusElement(trailing);
                revealElement(trailing);
                return;
            }
            stopAt(run, search, true, 'reached the last row');
            return;
        }
    }
    /** Limit, or forward end without a trailing control (spec "End of search"). */
    function stopAt(run, search, exhausted, reason) {
        continuation = {
            origin: run.origin,
            forward: run.forward,
            start: run.start,
            covered: search.covered,
            exhausted,
        };
        warnOnce('GHOST065', {
            reason,
            fix: options.hint()
                ? 'Make rowHasTabbable answer false for rows without a control instead of true.'
                : 'Pass rowHasTabbable so unmounted rows need no probing.',
        });
        const element = options.element.value;
        if (!element)
            return;
        if (run.reverseEntry) {
            const origin = run.origin;
            const canReturn = origin instanceof HTMLElement &&
                origin.isConnected &&
                stopsIn(origin).includes(origin);
            scrollElementTo(run.restoreOffset, 'auto');
            focusElement(canReturn ? origin : element);
            return;
        }
        revealElement(run.origin);
    }
    /** Backward end: last leading control, else the viewport element. */
    function finishBackward() {
        const element = options.element.value;
        const leading = leadingStops();
        const target = leading[leading.length - 1];
        if (target) {
            focusElement(target);
            revealElement(target);
            return;
        }
        if (element)
            focusElement(element);
    }
    function onKeydown(event) {
        if (event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey) {
            return;
        }
        if (event.defaultPrevented)
            return;
        if (pending) {
            // One press moves focus at most once.
            event.preventDefault();
            return;
        }
        const origin = event.target;
        if (!(origin instanceof HTMLElement))
            return;
        const region = regionOf(origin);
        if (!region)
            return;
        const forward = !event.shiftKey;
        const count = rowModel.value.length;
        // Step 1: another stop in the same region in this direction.
        if (region.kind !== 'viewport') {
            const hasNext = region.stops.some((stop) => stop !== origin &&
                (forward ? isFollowing(origin, stop) : isFollowing(stop, origin)));
            if (hasNext)
                return;
        }
        // Step 2: start position.
        let start;
        switch (region.kind) {
            case 'viewport':
                if (!forward || leadingStops().length > 0)
                    return;
                start = 0;
                break;
            case 'leading':
                if (!forward)
                    return;
                start = 0;
                break;
            case 'row':
                start = forward ? region.index + 1 : region.index - 1;
                break;
            case 'trailing':
                if (forward)
                    return;
                start = count - 1;
                break;
        }
        if (start < 0 || start >= count)
            return;
        startSearch({ origin, forward, start, reverseEntry: false, restoreOffset: 0 }, event);
    }
    function reverseEntry(relatedTarget) {
        const element = options.element.value;
        if (!element)
            return;
        const trailing = trailingStops();
        const last = trailing[trailing.length - 1];
        if (last) {
            focusElement(last);
            revealElement(last);
            return;
        }
        const count = rowModel.value.length;
        if (count === 0) {
            finishBackward();
            return;
        }
        startSearch({
            origin: relatedTarget instanceof Element ? relatedTarget : element,
            forward: false,
            start: count - 1,
            reverseEntry: true,
            restoreOffset: element.scrollTop,
        }, undefined);
    }
    // ---- Focus --------------------------------------------------------------
    /** The focused control inside the viewport while Vue updates the rows. */
    let focusBeforeRender;
    function onFocusin(event) {
        const element = options.element.value;
        const target = event.target;
        if (!element || !(target instanceof Element))
            return;
        if (target === options.catcher.value) {
            if (pending) {
                focusElement(element);
                return;
            }
            reverseEntry(event.relatedTarget);
            return;
        }
        catcherTabIndex.value = -1;
        if (!movingFocus) {
            // Focus moved by pointer or script: cancel a pending search, and drop
            // a continuation unless focus returned to its origin.
            cancelSearch();
            if (continuation && continuation.origin !== target)
                dropContinuation();
        }
        const row = target.closest('tr[data-virtual-index]');
        const rowId = row && element.contains(row)
            ? rowIdAt(Number(row.getAttribute('data-virtual-index')))
            : undefined;
        pinnedRowId.value = rowId;
        focusRowId.value = rowId;
        if (row && rowId !== undefined)
            clearStickyFoot(row, target);
    }
    function onFocusout(event) {
        const element = options.element.value;
        if (!element)
            return;
        const next = event.relatedTarget;
        if (next instanceof Node && element.contains(next))
            return;
        if (!next && focusBeforeRender)
            return;
        releaseFocus();
    }
    function releaseFocus() {
        catcherTabIndex.value = 0;
        pinnedRowId.value = undefined;
        focusRowId.value = undefined;
    }
    // ---- Invalidation -----------------------------------------------------
    function invalidateTabbableCache(rowIds) {
        if (rowIds === undefined)
            knownEmpty.clear();
        else
            for (const rowId of rowIds)
                knownEmpty.delete(rowId);
        resetSearchState();
    }
    // Scroll resets (spec "Scroll position across state changes", V4): a new
    // sort, filter, or page starts at the first body row; a refresh keeps it.
    watch(() => context.query(), (next, previous) => {
        if (!queryChanged(previous, next))
            return;
        const element = options.element.value;
        if (!element)
            return;
        stopFollowing();
        element.scrollTop = 0;
        readScroll();
    });
    // A pinned row that leaves the set unmounts; focus inside it moves to the
    // viewport element, never to <body>.
    let refocusAfterRender = false;
    watch(positions, (next) => {
        resetSearchState();
        const pinned = pinnedRowId.value;
        if (pinned !== undefined && next.displayIndexOf(pinned) === undefined) {
            pinnedRowId.value = undefined;
            focusRowId.value = undefined;
            refocusAfterRender = true;
        }
    }, { flush: 'pre' });
    // Expansion changes forget probe results for the rows that changed.
    watch(() => rowModel.value
        .filter((entry) => context.isRowExpanded(entry.rowId))
        .map((entry) => entry.rowId), (next, previous) => {
        const before = new Set(previous);
        const after = new Set(next);
        for (const rowId of before)
            if (!after.has(rowId))
                knownEmpty.delete(rowId);
        for (const rowId of after)
            if (!before.has(rowId))
                knownEmpty.delete(rowId);
    });
    watch(() => context.data(), () => {
        const current = rowModel.value.map((entry) => [entry.rowId, sourceOf(entry.row)]);
        rowSizes.prune(current);
        detailSizes.prune(current);
        knownEmpty.clear();
        resetSearchState();
        triggerRef(sizeCaches);
    });
    watch(() => context.columns(), () => {
        rowSizes.clear();
        detailSizes.clear();
        knownEmpty.clear();
        resetSearchState();
        triggerRef(sizeCaches);
    });
    watch([options.hintIdentity, tabSearchLimit], ([hint], [previousHint]) => {
        if (hint !== undefined && previousHint === undefined)
            knownEmpty.clear();
        resetSearchState();
    });
    // Vue moves a row that changes place by taking it out of the document for a
    // moment, which drops focus on `<body>`. The row stays pinned meanwhile.
    watch([windowState, rowModel], () => {
        const control = document.activeElement;
        if (focusBeforeRender || !(control instanceof HTMLElement))
            return;
        if (!options.element.value?.contains(control))
            return;
        focusBeforeRender = control;
        void nextTick(() => {
            focusBeforeRender = undefined;
            const element = options.element.value;
            if (!element || element.contains(document.activeElement))
                return;
            if (document.activeElement === document.body &&
                element.contains(control)) {
                focusElement(control);
            }
            else
                releaseFocus();
        });
    });
    watch([windowState, rowModel, measuredMode], () => {
        if (refocusAfterRender) {
            refocusAfterRender = false;
            const element = options.element.value;
            const active = document.activeElement;
            if (element &&
                (!active || active === document.body || !active.isConnected)) {
                focusElement(element);
            }
        }
        measure();
    }, { flush: 'post' });
    // ---- Lifecycle ----------------------------------------------------------
    onMounted(() => {
        const element = options.element.value;
        if (!element)
            return;
        if (typeof ResizeObserver !== 'undefined') {
            viewportObserver = new ResizeObserver((entries) => {
                for (const entry of entries) {
                    if (entry.target !== element)
                        continue;
                    const inlineSize = entry.contentRect.width;
                    if (lastInlineSize !== undefined &&
                        Math.abs(inlineSize - lastInlineSize) > 0.5) {
                        // Wrapping may change with the inline size.
                        rowSizes.clear();
                        detailSizes.clear();
                        triggerRef(sizeCaches);
                    }
                    lastInlineSize = inlineSize;
                }
                readScroll();
                queueMeasure();
            });
            viewportObserver.observe(element);
            rowObserver = new ResizeObserver(() => {
                queueMeasure();
            });
        }
        if (!element.contains(document.activeElement))
            catcherTabIndex.value = 0;
        readScroll();
        mounted.value = true;
        measure(false);
        if (dev &&
            !element.hasAttribute('aria-label') &&
            !element.hasAttribute('aria-labelledby')) {
            warnOnce('GHOST057');
        }
        if (dev)
            checkCatcher(element);
    });
    onBeforeUnmount(() => {
        resetSearchState();
        searchEpoch += 1;
        stopFollowing();
        if (frame !== undefined)
            cancelAnimationFrame(frame);
        viewportObserver?.disconnect();
        rowObserver?.disconnect();
        observedRows.clear();
    });
    return {
        positions,
        windowState,
        range,
        catcherTabIndex,
        onScroll,
        onFocusin,
        onFocusout,
        onKeydown,
        scrollToRow,
        scrollToOffset,
        getScrollOffset,
        invalidateTabbableCache,
    };
}
