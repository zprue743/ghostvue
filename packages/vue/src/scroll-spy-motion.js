/** Default activation probe as a fraction of viewport height (see scroll-spy spec). */
export const SCROLL_SPY_DEFAULT_PROBE_OFFSET = 0.4;
/** Scroll progress at or above which the final target is forced active. */
export const SCROLL_SPY_DEFAULT_END_THRESHOLD = 0.995;
/** Scroll deltas below this are treated as sub-pixel noise. */
export const SCROLL_SPY_TRAVEL_MIN_DELTA = 0.5;
/**
 * Resolves the probe line in viewport coordinates. Values in `(0, 1]` are a
 * fraction of `viewportHeight`; `0` or values `> 1` are a pixel offset.
 */
export function resolveScrollSpyProbeY(viewportHeight, probeOffset) {
    if (probeOffset > 0 && probeOffset <= 1) {
        return viewportHeight * probeOffset;
    }
    return probeOffset;
}
/** Whether the scroll container has scrollable overflow. */
export function isScrollSpyScrollable(scrollHeight, viewportHeight) {
    return scrollHeight - viewportHeight > 0;
}
/** Normalized scroll progress in `[0, 1]`, or `0` when not scrollable. */
export function resolveScrollSpyProgress(scrollTop, scrollHeight, viewportHeight) {
    const distance = scrollHeight - viewportHeight;
    if (distance <= 0)
        return 0;
    return Math.min(1, Math.max(0, scrollTop / distance));
}
/**
 * Index of the active section. See {@link docs/components/scroll-spy-spec.md}.
 *
 * With `beforeFirst: 'none'` the result is `-1` while no start edge has
 * reached the probe line (and progress is below `endThreshold`), and for an
 * empty `tops`. The `'first'` default keeps the original `0` in both cases.
 */
export function resolveScrollSpyActiveIndex(tops, viewportHeight, progress, probeOffset = SCROLL_SPY_DEFAULT_PROBE_OFFSET, endThreshold = SCROLL_SPY_DEFAULT_END_THRESHOLD, beforeFirst = 'first') {
    const none = beforeFirst === 'none' ? -1 : 0;
    if (tops.length === 0)
        return none;
    if (progress >= endThreshold)
        return tops.length - 1;
    const probe = resolveScrollSpyProbeY(viewportHeight, probeOffset);
    let active = none;
    tops.forEach((top, index) => {
        if (top <= probe)
            active = index;
    });
    return active;
}
/**
 * Interpolated marker progress for evenly spaced rails (`0..1`).
 * Matches the landing rail interpolation formerly in `resolveRailProgress`.
 */
export function resolveScrollSpySegmentProgress(tops, viewportHeight, scrollTop, progress, probeOffset = SCROLL_SPY_DEFAULT_PROBE_OFFSET, endThreshold = SCROLL_SPY_DEFAULT_END_THRESHOLD, beforeFirst = 'first') {
    if (tops.length < 2)
        return progress;
    const last = tops.length - 1;
    const active = resolveScrollSpyActiveIndex(tops, viewportHeight, progress, probeOffset, endThreshold, beforeFirst);
    // Nothing is active above the first target, so no marker has been reached.
    if (active < 0)
        return 0;
    if (active >= last)
        return 1;
    const probe = resolveScrollSpyProbeY(viewportHeight, probeOffset);
    // With 'first', item 0 owns the top of the container; with 'none' its
    // marker is reached only where its start edge crosses the probe line.
    const activation = (index) => index === 0 && beforeFirst === 'first'
        ? 0
        : Math.max(0, (tops[index] ?? 0) + scrollTop - probe);
    const start = activation(active);
    const span = activation(active + 1) - start;
    const within = span > 0 ? (scrollTop - start) / span : 0;
    return (active + Math.min(1, Math.max(0, within))) / last;
}
/** Direction of the last scroll movement, or `undefined` when idle / noise. */
export function resolveScrollSpyTravelDirection(previousScrollTop, scrollTop) {
    const delta = scrollTop - previousScrollTop;
    if (Math.abs(delta) < SCROLL_SPY_TRAVEL_MIN_DELTA)
        return undefined;
    return delta > 0 ? 'down' : 'up';
}
