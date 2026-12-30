import { isRef, onMounted, onUnmounted, toValue, watch, } from 'vue';
import { getDismissableLayers, getTopDismissableLayer, hasDismissableLayers, markEscapeAnswered, pushDismissableLayer, removeDismissableLayer, resolveLayerTab, } from './dismissable-layer-stack';
import { isImeComposing } from './is-ime-composing';
const layerOptions = new Map();
let listenersAttached = false;
function attachDocumentListeners() {
    if (listenersAttached) {
        return;
    }
    // Bubble phase for keydown lets descendants inside the layer (such as inputs)
    // call event.preventDefault() on Escape before dismissal runs. Capture phase
    // for pointerdown runs before target handlers can stop propagation or detach
    // the pressed node.
    document.addEventListener('keydown', handleDocumentKeyDown, false);
    document.addEventListener('pointerdown', handleDocumentPointerDown, true);
    listenersAttached = true;
}
function detachDocumentListeners() {
    if (!listenersAttached) {
        return;
    }
    document.removeEventListener('keydown', handleDocumentKeyDown, false);
    document.removeEventListener('pointerdown', handleDocumentPointerDown, true);
    listenersAttached = false;
}
function handleDocumentKeyDown(event) {
    if (event.key === 'Tab') {
        // Bubble phase, so a consumer `preventDefault()` on the keydown opts out.
        const target = resolveLayerTab(event);
        if (target) {
            event.preventDefault();
            // No `preventScroll`: the browser's own Tab reveals the stop it moves
            // to, and preventing the event cancels that.
            target.focus();
        }
        return;
    }
    // Escape during IME composition cancels the composition, not the layer.
    // `isImeComposing` also covers WebKit's keyCode 229 keydown that arrives
    // after `compositionend` with `isComposing === false`.
    if (event.key !== 'Escape' ||
        event.defaultPrevented ||
        isImeComposing(event)) {
        return;
    }
    const top = getTopDismissableLayer();
    const options = top ? layerOptions.get(top.id) : undefined;
    if (!options || (toValue(options.disableEscape) ?? false)) {
        return;
    }
    markEscapeAnswered(event);
    options.onDismiss('escape', event);
}
function handleDocumentPointerDown(event) {
    const layers = getDismissableLayers();
    for (let index = layers.length - 1; index >= 0; index -= 1) {
        const layer = layers[index];
        if (!layer) {
            continue;
        }
        if (layer.escapeOnly) {
            // Pressing an escape-only layer (a tooltip, possibly portaled outside
            // its owning overlay) is not an outside interaction for layers beneath
            // it; pressing anywhere else passes through to the next layer down so a
            // tooltip never blocks outside-pointer dismissal of a popover or dialog.
            if (isEventInsideElement(event, layer.element)) {
                return;
            }
            continue;
        }
        dismissOnOutsidePointer(event, layer);
        return;
    }
}
function dismissOnOutsidePointer(event, layer) {
    const options = layerOptions.get(layer.id);
    if (!options || (toValue(options.disableOutsidePointer) ?? false)) {
        return;
    }
    if (isEventInsideElement(event, layer.element) ||
        options.branches?.().some((branch) => isEventInsideElement(event, branch))) {
        options.onPointerInside?.(event);
        return;
    }
    // Pressing a live notification region (a toast's action or close button)
    // is not an outside interaction: the toast stack stays operable above an
    // open modal without dismissing it (ADR 0012).
    if (isEventInsideLiveRegion(event)) {
        return;
    }
    for (const ignored of resolveIgnoredElements(options.ignore)) {
        if (isEventInsideElement(event, ignored)) {
            return;
        }
    }
    options.onDismiss('outside-pointer', event);
}
function isEventInsideElement(event, container) {
    const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
    if (path.length > 0) {
        return path.includes(container);
    }
    return event.target instanceof Node && container.contains(event.target);
}
function isEventInsideLiveRegion(event) {
    const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
    const target = path[0] ?? event.target;
    return (target instanceof Element && target.closest('[data-ghost-live]') !== null);
}
function isIgnoreArray(value) {
    return Array.isArray(value);
}
function resolveIgnoredElements(ignore) {
    const outer = toValue(ignore);
    if (!outer) {
        return [];
    }
    if (isIgnoreArray(outer)) {
        const elements = [];
        for (const item of outer) {
            const element = toValue(item);
            if (element) {
                elements.push(element);
            }
        }
        return elements;
    }
    const resolved = isRef(outer) || typeof outer === 'function' ? toValue(outer) : outer;
    return resolved ? [resolved] : [];
}
/**
 * Dismisses the topmost active overlay layer on Escape or pointerdown outside
 * `el` and any `ignore` elements.
 *
 * Document listeners attach only after mount and detach completely when no
 * layers remain active, keeping SSR setup pure.
 */
export function useDismissableLayer(el, options) {
    registerDismissableLayer(el, options, false);
}
/** Registers one overlay layer for a root menu and its portaled descendants. */
export function useBranchDismissableLayer(el, options) {
    registerDismissableLayer(el, options, false);
}
/**
 * Internal (not part of the public entry point): joins `el` to the shared
 * layer stack for `Escape` ordering only. Used by `GhostTooltipContent` so one
 * `Escape` closes a tooltip opened above a dialog or popover without also
 * closing that overlay, while the tooltip stays out of outside-pointer
 * dismissal and modal focus ownership (it is not a modal or click-away layer).
 * A separate per-component `document` listener cannot provide that ordering:
 * which listener runs first depends on registration order, so local
 * `preventDefault()` alone is unreliable.
 */
export function useEscapeDismissableLayer(el, onEscape) {
    registerDismissableLayer(el, {
        disableOutsidePointer: true,
        onDismiss: (reason, event) => {
            if (reason === 'escape' && event instanceof KeyboardEvent) {
                onEscape(event);
            }
        },
    }, true);
}
function registerDismissableLayer(el, options, escapeOnly) {
    let stopWatch;
    onMounted(() => {
        stopWatch = watch(() => toValue(el), (element, _previous, onCleanup) => {
            if (!element) {
                return;
            }
            const entry = {
                id: Symbol('ghost-dismissable-layer'),
                element,
                branches: options.branches,
                escapeOnly,
                tab: options.tab,
            };
            layerOptions.set(entry.id, options);
            pushDismissableLayer(entry);
            attachDocumentListeners();
            onCleanup(() => {
                removeDismissableLayer(entry);
                layerOptions.delete(entry.id);
                if (!hasDismissableLayers()) {
                    detachDocumentListeners();
                }
            });
        }, { immediate: true });
    });
    onUnmounted(() => {
        stopWatch?.();
    });
}
