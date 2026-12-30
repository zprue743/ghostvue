import { autoUpdate, computePosition, flip, offset, shift, } from '@floating-ui/dom';
import { computed, onBeforeUnmount, onMounted, onUnmounted, shallowRef, toValue, watch, } from 'vue';
function buildMiddleware(offsetOption, flipOption, shiftOption) {
    const middleware = [];
    // Offset runs before flip and shift so collision checks account for the gap.
    if (offsetOption !== undefined && offsetOption !== false) {
        middleware.push(offset(offsetOption === true ? undefined : offsetOption));
    }
    if (flipOption !== false) {
        middleware.push(flip(flipOption === true || flipOption === undefined
            ? undefined
            : flipOption));
    }
    if (shiftOption !== false) {
        middleware.push(shift(shiftOption === true || shiftOption === undefined
            ? undefined
            : shiftOption));
    }
    return middleware;
}
/**
 * Reactive floating positioning powered by `@floating-ui/dom`.
 *
 * Computes coordinates and tracks scroll/resize via `autoUpdate` only after
 * mount so SSR setup stays pure. Writes `data-placement` onto `floating` and
 * cleans up `autoUpdate` on unmount or target change.
 */
export function useFloating(anchor, floating, options) {
    return useFloatingWithMiddleware(anchor, floating, options);
}
/** Internal extension for component-specific collision middleware. */
export function useFloatingWithMiddleware(anchor, floating, options, additional) {
    const internalX = shallowRef(0);
    const internalY = shallowRef(0);
    const internalPlacement = shallowRef(toValue(options?.placement) ?? 'bottom');
    const internalPositioned = shallowRef(false);
    const strategy = computed(() => toValue(options?.strategy) ?? 'absolute');
    let latestCallId = 0;
    let currentUpdate;
    let stopWatch;
    let isUnmounting = false;
    onMounted(() => {
        stopWatch = watch(() => [
            toValue(anchor),
            toValue(floating),
            toValue(options?.placement),
            toValue(options?.strategy),
            toValue(options?.offset),
            toValue(options?.flip),
            toValue(options?.shift),
        ], ([anchorEl, floatingEl, placementOption, strategyOption, offsetOption, flipOption, shiftOption,], _previous, onCleanup) => {
            if (!anchorEl || !floatingEl) {
                internalPlacement.value = placementOption ?? 'bottom';
                internalPositioned.value = false;
                return;
            }
            let cancelled = false;
            const runUpdate = async () => {
                const callId = ++latestCallId;
                const middleware = buildMiddleware(offsetOption, flipOption, shiftOption);
                if (additional) {
                    middleware.push(additional.create(() => !cancelled && callId === latestCallId, floatingEl));
                }
                const result = await computePosition(anchorEl, floatingEl, {
                    placement: placementOption ?? 'bottom',
                    strategy: strategyOption ?? 'absolute',
                    middleware,
                });
                // Ignore stale async resolutions after unmount or target/option changes.
                if (cancelled || callId !== latestCallId) {
                    return;
                }
                internalX.value = result.x;
                internalY.value = result.y;
                internalPlacement.value = result.placement;
                floatingEl.setAttribute('data-placement', result.placement);
                internalPositioned.value = true;
            };
            currentUpdate = runUpdate;
            const stopAutoUpdate = autoUpdate(anchorEl, floatingEl, () => {
                void runUpdate();
            });
            onCleanup(() => {
                cancelled = true;
                if (currentUpdate === runUpdate) {
                    currentUpdate = undefined;
                }
                stopAutoUpdate();
                floatingEl.removeAttribute('data-placement');
                // Reset readiness on close or target swap so reopened/retarged
                // layers hide until new coordinates resolve, without flickering on
                // option-only updates for the same active targets.
                const isDone = isUnmounting ||
                    toValue(anchor) !== anchorEl ||
                    toValue(floating) !== floatingEl;
                additional?.cleanup(floatingEl, isDone);
                if (isDone)
                    internalPositioned.value = false;
            });
        }, { immediate: true });
    });
    // Before Vue stops the watcher above, which runs its cleanup.
    onBeforeUnmount(() => {
        isUnmounting = true;
    });
    onUnmounted(() => {
        stopWatch?.();
        internalPositioned.value = false;
    });
    return {
        x: computed(() => internalX.value),
        y: computed(() => internalY.value),
        placement: computed(() => internalPlacement.value),
        strategy,
        isPositioned: computed(() => internalPositioned.value),
        update: () => (currentUpdate ? currentUpdate() : Promise.resolve()),
    };
}
