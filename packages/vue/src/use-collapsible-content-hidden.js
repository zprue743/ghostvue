import { nextTick, onMounted, onUnmounted, ref, toValue, watch, } from 'vue';
import { resolveCollapsibleHtmlElement } from './ghost-collapsible';
/** Transitions driven by themed collapsible CSS. */
export const COLLAPSIBLE_HEIGHT_TRANSITION_PROPERTIES = [
    'grid-template-rows',
    'height',
];
/**
 * Fallback when `transitionend` never fires (for example when transitions are
 * disabled in devtools or the element unmounts mid-close).
 */
export const COLLAPSIBLE_CLOSE_FALLBACK_MS = 400;
export function isThemedCollapsibleSurface(element, hasDataThemed) {
    if (hasDataThemed) {
        return true;
    }
    if (!element) {
        return false;
    }
    return Boolean(element.closest('.ghost-theme, .ghost-themed-scope'));
}
export function collapsibleHeightAnimationEnabled(options) {
    return (options.themedSurface &&
        !options.disableAnimation &&
        !options.dataAnimationOff &&
        !options.prefersReducedMotion);
}
/**
 * Owns the native `hidden` attribute for disclosure panels. Headless surfaces
 * mirror `isOpen` immediately. Themed surfaces defer `hidden` on close until
 * the height transition finishes so CSS can animate `grid-template-rows`.
 */
export function useCollapsibleContentHidden(options) {
    const panelHidden = ref(!toValue(options.isOpen));
    const prefersReducedMotion = ref(false);
    let closeTimer;
    let onTransitionEnd;
    let isUnmounted = false;
    function resolveHostElement() {
        return resolveCollapsibleHtmlElement(toValue(options.host));
    }
    function animationEnabled() {
        const element = resolveHostElement();
        return collapsibleHeightAnimationEnabled({
            themedSurface: isThemedCollapsibleSurface(element, toValue(options.hasDataThemed)),
            disableAnimation: toValue(options.disableAnimation),
            dataAnimationOff: toValue(options.dataAnimationOff),
            prefersReducedMotion: prefersReducedMotion.value,
        });
    }
    function clearCloseAnimationListeners() {
        if (closeTimer !== undefined) {
            clearTimeout(closeTimer);
            closeTimer = undefined;
        }
        const element = resolveHostElement();
        if (onTransitionEnd && element) {
            element.removeEventListener('transitionend', onTransitionEnd);
        }
        onTransitionEnd = undefined;
    }
    function finishClose() {
        clearCloseAnimationListeners();
        if (toValue(options.isOpen)) {
            return;
        }
        panelHidden.value = true;
    }
    function scheduleDeferredClose() {
        const element = resolveHostElement();
        if (!element) {
            panelHidden.value = true;
            return;
        }
        onTransitionEnd = (event) => {
            if (event.target !== element) {
                return;
            }
            if (!COLLAPSIBLE_HEIGHT_TRANSITION_PROPERTIES.includes(event.propertyName)) {
                return;
            }
            finishClose();
        };
        element.addEventListener('transitionend', onTransitionEnd);
        closeTimer = setTimeout(() => {
            finishClose();
        }, COLLAPSIBLE_CLOSE_FALLBACK_MS);
    }
    onMounted(() => {
        if (typeof window === 'undefined' ||
            typeof window.matchMedia !== 'function') {
            return;
        }
        prefersReducedMotion.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    });
    watch(() => toValue(options.isOpen), async (open) => {
        clearCloseAnimationListeners();
        if (open) {
            panelHidden.value = false;
            return;
        }
        if (!animationEnabled()) {
            panelHidden.value = true;
            return;
        }
        panelHidden.value = false;
        await nextTick();
        if (isUnmounted || toValue(options.isOpen)) {
            return;
        }
        scheduleDeferredClose();
    }, { flush: 'post' });
    onUnmounted(() => {
        isUnmounted = true;
        clearCloseAnimationListeners();
    });
    return panelHidden;
}
