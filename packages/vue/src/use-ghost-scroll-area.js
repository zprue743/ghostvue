import { computed, onBeforeUnmount, onMounted, ref, toValue, watch, } from 'vue';
import { logGhostCode } from './dev-codes';
import { FOCUSABILITY_ATTRIBUTES, hasTabbableDescendants, } from './has-tabbable-descendants';
import { measureScrollOverflow } from './measure-scroll-overflow';
import { useControllableState } from './use-controllable-state';
/**
 * "At the bottom" tolerance in CSS pixels. Absorbs fractional `scrollTop`
 * under browser zoom. Observable behavior, but not a configurable option.
 */
const BOTTOM_TOLERANCE = 2;
/** An upward scroll this many milliseconds ago may still be animating. */
const MOVING_WINDOW = 200;
/**
 * How long, in milliseconds, the rest of that animation can arrive after a
 * return. Key scrolls take up to about 200; the rest is for a busy page.
 */
const LEFTOVER_WINDOW = 400;
/** Keys on the focused root that scroll up natively (ST5 item 1). */
const UPWARD_KEYS = new Set(['ArrowUp', 'PageUp', 'Home']);
function overflowStyles(orientation, type) {
    const value = type === 'scroll' ? 'scroll' : 'auto';
    switch (orientation) {
        case 'horizontal':
            return { overflowX: value, overflowY: 'hidden' };
        case 'both':
            return { overflowX: value, overflowY: value };
        case 'vertical':
        default:
            return { overflowX: 'hidden', overflowY: value };
    }
}
function observeElementResize(target, node) {
    if (node instanceof HTMLElement) {
        target.observe(node);
    }
}
function unobserveElementResize(target, node) {
    if (node instanceof HTMLElement) {
        target.unobserve(node);
    }
}
function distanceFromBottom(el) {
    return el.scrollHeight - el.clientHeight - el.scrollTop;
}
function maxScrollTop(el) {
    return Math.max(0, el.scrollHeight - el.clientHeight);
}
/**
 * Every component scroll write names its behavior so a consumer or theme
 * `scroll-behavior: smooth` on the root never animates following.
 */
function writeScrollTop(el, top, behavior) {
    if (typeof el.scrollTo === 'function') {
        el.scrollTo({ top, behavior });
    }
    else {
        el.scrollTop = top;
    }
}
function prefersReducedMotion() {
    return (typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}
function matchesFocusVisible(element) {
    try {
        return element.matches(':focus-visible');
    }
    catch {
        // Engines without :focus-visible support cannot tell keyboard focus from
        // pointer focus, so they keep following (the pointer outcome).
        return false;
    }
}
/**
 * Native overflow container: measures overflow and applies tabindex for axe.
 * Keyboard scrolling is left to the platform on the focused scroll root.
 *
 * With `stickToBottom`, the same observers drive following (ST1–ST12 in the
 * scroll area specification): content growth is followed before paint from
 * the ResizeObserver callback, the reader's upward scroll releases, and
 * reaching the bottom again re-engages.
 */
export function useGhostScrollArea(options, element) {
    const overflow = ref('none');
    const tabStop = ref(false);
    const as = computed(() => toValue(options.as) ?? 'div');
    const orientation = computed(() => toValue(options.orientation) ?? 'vertical');
    const type = computed(() => toValue(options.type) ?? 'auto');
    const label = computed(() => toValue(options.label));
    const stickToBottom = computed(() => Boolean(toValue(options.stickToBottom)));
    const effective = computed(() => stickToBottom.value && orientation.value !== 'horizontal');
    const stuckModel = useControllableState({
        prop: () => toValue(options.stuck),
        defaultValue: true,
        onChange: (next) => {
            options.onStuckChange?.(next);
        },
    });
    const stuck = computed(() => stuckModel.value);
    const rootProps = computed(() => {
        const base = {
            class: 'ghost-scroll-area',
            'data-part': 'root',
            'data-orientation': orientation.value,
            'data-overflow': overflow.value,
            'data-type': type.value,
            style: overflowStyles(orientation.value, type.value),
        };
        if (effective.value) {
            base['data-stuck'] = stuckModel.value ? 'true' : 'false';
        }
        if (tabStop.value) {
            base.tabindex = 0;
            const name = label.value?.trim();
            if (name) {
                base.role = 'region';
                base['aria-label'] = name;
            }
        }
        return base;
    });
    let frame = 0;
    let resizeObserver;
    let mutationObserver;
    let mounted = false;
    let blurListenerRoot = null;
    // --- Stick-to-bottom runtime state (never reactive; read in DOM callbacks).
    /** Root `scrollTop` after the last component write, observer, or scroll. */
    let recordedTop = 0;
    /** `scrollHeight` at the last backstop check (ST4 item 2). */
    let checkedScrollHeight = 0;
    /**
     * `scrollHeight` at the last ResizeObserver delivery, kept apart from the
     * backstop's value so a backstop frame cannot hide a shrink (ST10).
     */
    let observedScrollHeight = 0;
    /** Hold from a wheel or key that is about to scroll up (ST5 item 1). */
    let holdActive = false;
    let holdFrame = 0;
    /** Time of the last upward scroll, or of input about to cause one. */
    let movedUpAt = -Infinity;
    /**
     * Until then, an upward scroll is the rest of an animation from before a
     * return to the bottom (ST8). Any new input on the area ends it.
     */
    let leftoverUntil = 0;
    /** Pointer and touch suspension (ST9). */
    let suspendedPointerId = null;
    let touchSuspended = false;
    /**
     * The stuck value the component last acted on: its own last write, or the
     * last prop value it accepted. A prop change equal to it is not a consumer
     * write.
     */
    let componentStuck = stuckModel.value;
    /**
     * One acknowledgement for an emitted `true` that the controlled prop has
     * not reflected yet. The parent echoing it must not scroll (ST8).
     */
    let pendingAcknowledgement = false;
    let warnedHorizontal = false;
    function isSuspended() {
        return suspendedPointerId !== null || touchSuspended;
    }
    function clearHold() {
        holdActive = false;
        if (holdFrame) {
            cancelAnimationFrame(holdFrame);
            holdFrame = 0;
        }
    }
    function setStuck(next) {
        // A release clears the acknowledgement even when it does not emit, so a
        // consumer that ignored an earlier `true` gets its next `true` honored.
        if (!next)
            pendingAcknowledgement = false;
        // Track what the component now believes even when a controlled parent
        // has not accepted it, so a later consumer write is compared against it.
        componentStuck = next;
        if (Object.is(stuckModel.value, next))
            return;
        const controlledValue = toValue(options.stuck);
        pendingAcknowledgement = next && controlledValue === false;
        stuckModel.value = next;
    }
    /** Instant jump to the maximum, refreshing the recorded position. */
    function jumpToBottom(el) {
        const target = maxScrollTop(el);
        if (el.scrollTop !== target) {
            writeScrollTop(el, target, 'instant');
        }
        recordedTop = el.scrollTop;
    }
    /**
     * ST8: the instant return somebody asked for. Chromium and Firefox go on
     * with a key or wheel scroll they were animating, from the new position, and
     * nothing a script writes stops it in both. So `onScroll` undoes what is
     * left of it, but only where the view was moving up at the time: an upward
     * scroll that a script starts after a return from rest still releases.
     */
    function returnToBottom(el) {
        const now = performance.now();
        leftoverUntil = now - movedUpAt < MOVING_WINDOW ? now + LEFTOVER_WINDOW : 0;
        jumpToBottom(el);
    }
    /**
     * ST6: a keyboard-focused descendant that following would move entirely
     * out of the root's visible box.
     */
    function followWouldHideKeyboardFocus(el) {
        const active = el.ownerDocument.activeElement;
        if (!active || active === el || !el.contains(active))
            return false;
        if (!matchesFocusVisible(active))
            return false;
        const delta = maxScrollTop(el) - el.scrollTop;
        if (delta <= 0)
            return false;
        const rootRect = el.getBoundingClientRect();
        const visibleTop = rootRect.top + el.clientTop;
        const visibleBottom = visibleTop + el.clientHeight;
        const rect = active.getBoundingClientRect();
        const nextTop = rect.top - delta;
        const nextBottom = rect.bottom - delta;
        return nextBottom <= visibleTop || nextTop >= visibleBottom;
    }
    /** ST4 follow step. Writes at most once; never moves focus. */
    function followStep(el) {
        if (!effective.value || !stuckModel.value)
            return;
        if (holdActive || isSuspended())
            return;
        if (distanceFromBottom(el) <= 0) {
            recordedTop = el.scrollTop;
            return;
        }
        if (followWouldHideKeyboardFocus(el)) {
            recordedTop = el.scrollTop;
            setStuck(false);
            return;
        }
        jumpToBottom(el);
    }
    /**
     * Runs inside the ResizeObserver callback: after layout, before paint, so
     * no frame shows streamed content cut off (ST4 item 1, ST10).
     */
    function onLayoutObserved() {
        const el = element.value;
        if (!el || !effective.value)
            return;
        const height = el.scrollHeight;
        // ST10 applies only when this delivery saw content shrink or the browser
        // clamp scrollTop. Any other resize near the bottom (first delivery,
        // width change) must not undo a released or consumer-paused view.
        const shrankOrClamped = height < observedScrollHeight || el.scrollTop < recordedTop;
        // Refresh first: a shrink clamps scrollTop, and its later `scroll` event
        // must not read as the reader moving up (ST10).
        recordedTop = el.scrollTop;
        if (stuckModel.value) {
            followStep(el);
        }
        else if (shrankOrClamped &&
            !holdActive &&
            !isSuspended() &&
            distanceFromBottom(el) <= BOTTOM_TOLERANCE) {
            // The clamp's own scroll event matches the recorded position, so ST7
            // cannot see it; re-engage here instead.
            setStuck(true);
        }
        observedScrollHeight = el.scrollHeight;
        checkedScrollHeight = el.scrollHeight;
    }
    /**
     * ST4 item 2: one frame late, for changes no ResizeObserver entry reports.
     * Reading `scrollHeight` here lays out first, so a shrink that clamped
     * `scrollTop` shows up as a position below the recorded one, even when the
     * content grew back in the same frame. That clamp is handled as in the
     * observer path (ST10), so its later `scroll` event never reads as the
     * reader moving up.
     */
    function backstopCheck() {
        const el = element.value;
        if (!el || !effective.value)
            return;
        const height = el.scrollHeight;
        const clamped = el.scrollTop < recordedTop;
        if (clamped)
            recordedTop = el.scrollTop;
        if (stuckModel.value) {
            if (height > checkedScrollHeight || clamped)
                followStep(el);
        }
        else if (clamped &&
            !holdActive &&
            !isSuspended() &&
            distanceFromBottom(el) <= BOTTOM_TOLERANCE) {
            setStuck(true);
        }
        checkedScrollHeight = el.scrollHeight;
    }
    function startHold(el) {
        if (el.scrollTop <= 0)
            return;
        movedUpAt = performance.now();
        // A released view has nothing to hold.
        if (!stuckModel.value)
            return;
        clearHold();
        holdActive = true;
        // ST5 item 3: two animation frames without an upward scroll end the hold.
        holdFrame = requestAnimationFrame(() => {
            holdFrame = requestAnimationFrame(() => {
                holdFrame = 0;
                holdActive = false;
                const current = element.value;
                if (current)
                    followStep(current);
            });
        });
    }
    function onWheel(event) {
        leftoverUntil = 0;
        const el = element.value;
        if (!el)
            return;
        // Ctrl+wheel zooms the page rather than scrolling.
        if (event.deltaY < 0 && !event.ctrlKey)
            startHold(el);
    }
    function onKeydown(event) {
        leftoverUntil = 0;
        const el = element.value;
        // Keys on focused descendants are not inspected; their scrolling reaches
        // the root as `scroll` events instead.
        if (!el || event.target !== el)
            return;
        const upward = UPWARD_KEYS.has(event.key) || (event.key === ' ' && event.shiftKey);
        if (upward)
            startHold(el);
    }
    function onScroll() {
        const el = element.value;
        if (!el)
            return;
        const top = el.scrollTop;
        const movedUp = top < recordedTop;
        if (movedUp && stuckModel.value && performance.now() < leftoverUntil) {
            jumpToBottom(el);
            return;
        }
        const changed = top !== recordedTop;
        recordedTop = top;
        const distance = distanceFromBottom(el);
        if (movedUp && distance > BOTTOM_TOLERANCE) {
            // ST5 item 2: any upward scroll that leaves the bottom releases,
            // whatever caused it, and also during a hold or suspension.
            clearHold();
            movedUpAt = performance.now();
            setStuck(false);
            return;
        }
        // ST7. Scroll events from the component's own writes match the recorded
        // position and never re-engage.
        if (changed &&
            distance <= BOTTOM_TOLERANCE &&
            !holdActive &&
            !isSuspended()) {
            setStuck(true);
        }
    }
    function endSuspension() {
        // Drops the window listeners of whichever kind just ended; a pointer and
        // a touch can overlap for one finger.
        removeSuspensionListeners();
        if (isSuspended())
            return;
        const el = element.value;
        if (!el || !mounted || !effective.value)
            return;
        if (distanceFromBottom(el) <= BOTTOM_TOLERANCE) {
            setStuck(true);
            followStep(el);
        }
        else if (stuckModel.value) {
            // The reader pressed without scrolling up while content arrived.
            followStep(el);
        }
    }
    function onWindowPointerEnd(event) {
        if (event.pointerId !== suspendedPointerId)
            return;
        suspendedPointerId = null;
        endSuspension();
    }
    function onWindowTouchEnd(event) {
        if (event.touches.length > 0)
            return;
        touchSuspended = false;
        endSuspension();
    }
    let pointerWindowListeners = false;
    let touchWindowListeners = false;
    function removeSuspensionListeners() {
        if (typeof window === 'undefined')
            return;
        if (pointerWindowListeners && suspendedPointerId === null) {
            window.removeEventListener('pointerup', onWindowPointerEnd);
            window.removeEventListener('pointercancel', onWindowPointerEnd);
            pointerWindowListeners = false;
        }
        if (touchWindowListeners && !touchSuspended) {
            window.removeEventListener('touchend', onWindowTouchEnd);
            window.removeEventListener('touchcancel', onWindowTouchEnd);
            touchWindowListeners = false;
        }
    }
    function cancelSuspension() {
        suspendedPointerId = null;
        touchSuspended = false;
        removeSuspensionListeners();
    }
    function onPointerdown(event) {
        leftoverUntil = 0;
        if (!event.isPrimary || event.button !== 0)
            return;
        suspendedPointerId = event.pointerId;
        if (!pointerWindowListeners) {
            // On window so a release outside the root, or on a node removed
            // mid-press, still ends the suspension.
            window.addEventListener('pointerup', onWindowPointerEnd, {
                passive: true,
            });
            window.addEventListener('pointercancel', onWindowPointerEnd, {
                passive: true,
            });
            pointerWindowListeners = true;
        }
    }
    function onTouchstart() {
        leftoverUntil = 0;
        touchSuspended = true;
        if (!touchWindowListeners) {
            window.addEventListener('touchend', onWindowTouchEnd, { passive: true });
            window.addEventListener('touchcancel', onWindowTouchEnd, {
                passive: true,
            });
            touchWindowListeners = true;
        }
    }
    let listenersRoot = null;
    function attachStickListeners(el) {
        if (listenersRoot === el)
            return;
        detachStickListeners();
        listenersRoot = el;
        // Passive where the event allows; never preventDefault or stop
        // propagation, so consumer listeners on the root keep working.
        el.addEventListener('scroll', onScroll, { passive: true });
        el.addEventListener('wheel', onWheel, { passive: true });
        el.addEventListener('keydown', onKeydown);
        el.addEventListener('touchstart', onTouchstart, { passive: true });
        el.addEventListener('pointerdown', onPointerdown, { passive: true });
    }
    function detachStickListeners() {
        const el = listenersRoot;
        if (!el)
            return;
        listenersRoot = null;
        el.removeEventListener('scroll', onScroll);
        el.removeEventListener('wheel', onWheel);
        el.removeEventListener('keydown', onKeydown);
        el.removeEventListener('touchstart', onTouchstart);
        el.removeEventListener('pointerdown', onPointerdown);
        clearHold();
        cancelSuspension();
    }
    /** Engage on mount or when stickToBottom turns on (ST3). */
    function syncStickToBottom() {
        const el = element.value;
        if (!mounted || !el || !effective.value) {
            detachStickListeners();
            return;
        }
        attachStickListeners(el);
        if (stuckModel.value) {
            jumpToBottom(el);
        }
        else {
            recordedTop = el.scrollTop;
        }
        checkedScrollHeight = el.scrollHeight;
        observedScrollHeight = el.scrollHeight;
    }
    function scrollToBottom(scrollOptions) {
        const el = element.value;
        if (!mounted || !el)
            return;
        if (effective.value) {
            clearHold();
            setStuck(true);
        }
        const smooth = scrollOptions?.behavior === 'smooth' && !prefersReducedMotion();
        if (smooth) {
            // Intermediate scroll events move down and never release (ST8).
            writeScrollTop(el, maxScrollTop(el), 'smooth');
        }
        else {
            returnToBottom(el);
        }
    }
    function onRootBlur() {
        blurListenerRoot?.removeEventListener('blur', onRootBlur);
        blurListenerRoot = null;
        measureNow();
    }
    function measureNow() {
        const el = element.value;
        if (!el) {
            overflow.value = 'none';
            tabStop.value = false;
            return;
        }
        const nextOverflow = measureScrollOverflow(el, orientation.value);
        overflow.value = nextOverflow;
        const nextTabStop = nextOverflow !== 'none' && !hasTabbableDescendants(el);
        if (tabStop.value &&
            !nextTabStop &&
            el.ownerDocument.activeElement === el) {
            // Removing tabindex from the focused root would drop focus to the
            // document. Keep the tab stop, role, and name until the root blurs.
            if (!blurListenerRoot) {
                blurListenerRoot = el;
                el.addEventListener('blur', onRootBlur);
            }
            return;
        }
        tabStop.value = nextTabStop;
    }
    function scheduleOverflowMeasure() {
        if (typeof window === 'undefined') {
            return;
        }
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
            measureNow();
            backstopCheck();
        });
    }
    function syncResizeObservation(root) {
        if (!resizeObserver) {
            return;
        }
        resizeObserver.observe(root);
        for (const child of root.children) {
            observeElementResize(resizeObserver, child);
        }
    }
    function handleChildListMutation(record) {
        if (!resizeObserver) {
            return;
        }
        for (const node of record.removedNodes) {
            unobserveElementResize(resizeObserver, node);
        }
        for (const node of record.addedNodes) {
            observeElementResize(resizeObserver, node);
        }
    }
    onMounted(() => {
        mounted = true;
        scheduleOverflowMeasure();
        const el = element.value;
        if (!el || typeof window === 'undefined') {
            return;
        }
        if (typeof ResizeObserver === 'function') {
            resizeObserver = new ResizeObserver(() => {
                onLayoutObserved();
                scheduleOverflowMeasure();
            });
            syncResizeObservation(el);
        }
        if (typeof MutationObserver === 'function') {
            mutationObserver = new MutationObserver((records) => {
                let shouldMeasure = false;
                for (const record of records) {
                    if (record.type === 'childList') {
                        handleChildListMutation(record);
                        shouldMeasure = true;
                    }
                    else if (record.type !== 'attributes' ||
                        record.target !== el ||
                        record.attributeName !== 'tabindex') {
                        shouldMeasure = true;
                    }
                }
                if (shouldMeasure) {
                    scheduleOverflowMeasure();
                }
            });
            mutationObserver.observe(el, {
                attributes: true,
                attributeFilter: FOCUSABILITY_ATTRIBUTES,
                characterData: true,
                childList: true,
                subtree: true,
            });
        }
        // ST3: in the mount hook, not a later frame, so a client-rendered log
        // never paints at the top.
        syncStickToBottom();
    });
    onBeforeUnmount(() => {
        mounted = false;
        cancelAnimationFrame(frame);
        resizeObserver?.disconnect();
        mutationObserver?.disconnect();
        detachStickListeners();
        blurListenerRoot?.removeEventListener('blur', onRootBlur);
        blurListenerRoot = null;
    });
    watch([orientation, type, label], () => {
        scheduleOverflowMeasure();
    });
    watch(effective, () => {
        syncStickToBottom();
    }, { flush: 'post' });
    // ST1: one development warning per instance for a horizontal scroller.
    if (process.env.NODE_ENV !== 'production') {
        watch([stickToBottom, orientation], ([enabled, axis]) => {
            if (enabled && axis === 'horizontal' && !warnedHorizontal) {
                warnedHorizontal = true;
                logGhostCode('GHOST028');
            }
        }, { immediate: true });
    }
    // Consumer writes of `v-model:stuck`. Flushed after render so a `true`
    // write scrolls past content added in the same tick.
    watch(() => toValue(options.stuck), (next) => {
        if (next === undefined) {
            pendingAcknowledgement = false;
            return;
        }
        if (pendingAcknowledgement && next) {
            // The parent echoing the component's own `true` (ST8): no scroll, so
            // a smooth return is not cut short.
            pendingAcknowledgement = false;
            componentStuck = true;
            return;
        }
        pendingAcknowledgement = false;
        if (next === componentStuck)
            return;
        componentStuck = next;
        const el = element.value;
        if (!next || !mounted || !el || !effective.value)
            return;
        // Setting `true` returns to the bottom instantly and resumes following;
        // `false` leaves the position where it is.
        clearHold();
        returnToBottom(el);
    }, { flush: 'post' });
    return {
        as,
        overflow,
        rootProps,
        scheduleOverflowMeasure,
        stuck,
        scrollToBottom,
    };
}
