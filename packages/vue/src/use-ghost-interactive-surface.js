import { computed, onMounted, onUnmounted, ref, toValue, watch, } from 'vue';
import { logGhostCode } from './dev-codes';
const accents = [
    'spotlight',
    'tilt',
    'magnetic',
    'edge-light',
];
/**
 * Pointer tracking for ambient surfaces (ADR 0009).
 *
 * Samples are rAF-batched and written as CSS variables so Vue does not
 * re-render every move. Layout is cached on enter / resize / scroll-dirty,
 * never per `pointermove`. Reduced motion and coarse pointers leave the
 * host `off` with no pointer listeners. Everything that watches the page
 * (scroll, resize, visibility, observers) exists only while the pointer is
 * over the host, so a page full of idle surfaces adds none of it. One
 * tracking surface is a documented budget, not a singleton.
 */
export function useGhostInteractiveSurface(target, options) {
    const state = ref('off');
    let previousConflict = '';
    const effects = computed(() => {
        const value = toValue(options?.effects);
        // `undefined` means the dedicated surface default. An empty list is an
        // explicit off (themed GhostButton with no interactive prop).
        if (!value) {
            if (process.env.NODE_ENV !== 'production')
                previousConflict = '';
            return ['spotlight'];
        }
        const selected = new Set();
        let showcase = false;
        const looks = process.env.NODE_ENV !== 'production'
            ? new Set()
            : undefined;
        for (const effect of value) {
            if (selected.has(effect))
                continue;
            if (effect === 'holographic' ||
                effect === 'x-ray' ||
                effect === 'deep-space') {
                looks?.add(effect);
                if (showcase)
                    continue;
                showcase = true;
            }
            else if (!accents.includes(effect)) {
                // Untyped consumers can pass an experimental or unknown name.
                continue;
            }
            selected.add(effect);
        }
        if (process.env.NODE_ENV !== 'production' && looks) {
            // Inline arrays change identity on unrelated renders. Only the
            // competing showcases matter, including which one came first.
            const conflict = looks.size > 1 ? [...looks].join(' ') : '';
            if (conflict && conflict !== previousConflict)
                logGhostCode('GHOST270');
            previousConflict = conflict;
        }
        return [...selected];
    });
    const stateAttribute = computed(() => toValue(options?.stateAttribute) ?? 'data-state');
    const rootProps = computed(() => {
        const status = state.value;
        const interactive = effects.value.join(' ');
        if (stateAttribute.value === 'data-interactive-state') {
            return {
                'data-part': 'root',
                'data-interactive': interactive,
                ...(interactive ? { 'data-interactive-state': status } : {}),
            };
        }
        return {
            'data-part': 'root',
            'data-interactive': interactive,
            'data-state': status,
        };
    });
    let stopWatch;
    onMounted(() => {
        stopWatch = watch(
        // A new combination on the same enabled host keeps its pointer sample.
        [() => toValue(target), () => effects.value.length > 0], ([element, enabled], _previous, onCleanup) => {
            if (!element || !enabled) {
                state.value = 'off';
                return;
            }
            const host = element;
            const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
            const coarsePointer = window.matchMedia('(pointer: coarse)');
            function canTrack() {
                return !reducedMotion.matches && !coarsePointer.matches;
            }
            let rect = null;
            let rectDirty = true;
            let frame = 0;
            let pendingX = 0;
            let pendingY = 0;
            let hasSample = false;
            let pointerBound = false;
            let stopWatchingPage = null;
            function measure() {
                if (!rectDirty && rect)
                    return rect;
                rect = host.getBoundingClientRect();
                rectDirty = false;
                return rect;
            }
            function writeCenter() {
                const box = measure();
                host.style.setProperty('--ghost-pointer-x', `${String(box.width / 2)}px`);
                host.style.setProperty('--ghost-pointer-y', `${String(box.height / 2)}px`);
                writeNeutralOffset();
            }
            function writeNeutralOffset() {
                host.style.setProperty('--ghost-pointer-nx', '0');
                host.style.setProperty('--ghost-pointer-ny', '0');
            }
            function writeSample(clientX, clientY) {
                const box = measure();
                const localX = clientX - box.left;
                const localY = clientY - box.top;
                const nx = box.width === 0 ? 0 : localX / box.width - 0.5;
                const ny = box.height === 0 ? 0 : localY / box.height - 0.5;
                host.style.setProperty('--ghost-pointer-x', `${String(localX)}px`);
                host.style.setProperty('--ghost-pointer-y', `${String(localY)}px`);
                host.style.setProperty('--ghost-pointer-nx', String(nx));
                host.style.setProperty('--ghost-pointer-ny', String(ny));
            }
            function cancelFrame() {
                if (frame !== 0) {
                    cancelAnimationFrame(frame);
                    frame = 0;
                }
            }
            function scheduleSample() {
                hasSample = true;
                if (frame === 0)
                    frame = requestAnimationFrame(flush);
            }
            function flush() {
                frame = 0;
                if (!hasSample)
                    return;
                hasSample = false;
                if (state.value !== 'tracking')
                    return;
                writeSample(pendingX, pendingY);
            }
            /** Listeners only a tracking surface needs. Undone by `settle`. */
            function watchPage() {
                if (stopWatchingPage)
                    return;
                // The pointer can stay still while a scroll or a resize of the host
                // or window moves the host under it, so re-measure and re-sample at
                // the last pointer position instead of waiting for the next move.
                const remeasure = () => {
                    rectDirty = true;
                    scheduleSample();
                };
                const onVisibility = () => {
                    if (document.visibilityState !== 'visible')
                        settle();
                };
                window.addEventListener('scroll', remeasure, {
                    capture: true,
                    passive: true,
                });
                window.addEventListener('resize', remeasure);
                document.addEventListener('visibilitychange', onVisibility);
                const resize = typeof ResizeObserver === 'function'
                    ? new ResizeObserver(remeasure)
                    : null;
                resize?.observe(host);
                const intersection = typeof IntersectionObserver === 'function'
                    ? new IntersectionObserver((entries) => {
                        if (!entries.at(-1)?.isIntersecting)
                            settle();
                    })
                    : null;
                intersection?.observe(host);
                stopWatchingPage = () => {
                    window.removeEventListener('scroll', remeasure, true);
                    window.removeEventListener('resize', remeasure);
                    document.removeEventListener('visibilitychange', onVisibility);
                    resize?.disconnect();
                    intersection?.disconnect();
                };
            }
            function stopTracking() {
                cancelFrame();
                hasSample = false;
                rectDirty = true;
                stopWatchingPage?.();
                stopWatchingPage = null;
            }
            /**
             * Ends tracking where the pointer was. `--ghost-pointer-x` and `-y`
             * keep their last values so the glow fades in place; the unitless
             * offsets return to 0 so a tilt built on them settles flat.
             */
            function settle() {
                stopTracking();
                writeNeutralOffset();
                if (state.value === 'tracking')
                    state.value = 'idle';
            }
            function startTracking(event) {
                rectDirty = true;
                pendingX = event.clientX;
                pendingY = event.clientY;
                writeSample(pendingX, pendingY);
                state.value = 'tracking';
                watchPage();
            }
            function onPointerMove(event) {
                if (!canTrack())
                    return;
                if (state.value !== 'tracking') {
                    startTracking(event);
                    return;
                }
                pendingX = event.clientX;
                pendingY = event.clientY;
                scheduleSample();
            }
            function onPointerEnter(event) {
                if (canTrack())
                    startTracking(event);
            }
            function bindPointer() {
                if (pointerBound)
                    return;
                host.addEventListener('pointerenter', onPointerEnter);
                host.addEventListener('pointermove', onPointerMove, {
                    passive: true,
                });
                host.addEventListener('pointerleave', settle);
                pointerBound = true;
            }
            function unbindPointer() {
                if (!pointerBound)
                    return;
                host.removeEventListener('pointerenter', onPointerEnter);
                host.removeEventListener('pointermove', onPointerMove);
                host.removeEventListener('pointerleave', settle);
                pointerBound = false;
            }
            function syncCapability() {
                stopTracking();
                if (!canTrack()) {
                    unbindPointer();
                    writeCenter();
                    state.value = 'off';
                    return;
                }
                bindPointer();
                writeCenter();
                state.value = 'idle';
            }
            syncCapability();
            reducedMotion.addEventListener('change', syncCapability);
            coarsePointer.addEventListener('change', syncCapability);
            onCleanup(() => {
                stopTracking();
                unbindPointer();
                writeNeutralOffset();
                reducedMotion.removeEventListener('change', syncCapability);
                coarsePointer.removeEventListener('change', syncCapability);
                state.value = 'off';
            });
        }, { immediate: true });
    });
    onUnmounted(() => {
        stopWatch?.();
    });
    return { rootProps };
}
