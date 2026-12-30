import { nextTick, shallowReadonly, shallowRef, toValue, watch, } from 'vue';
import { useControllableState } from './use-controllable-state';
/** The focused element of the document or shadow root that holds `node`. */
export function getActiveElement(node) {
    const root = node.getRootNode();
    return root instanceof Document || root instanceof ShadowRoot
        ? root.activeElement
        : null;
}
/** Whether focus is on the element or inside it. */
export function containsFocus(element) {
    return element?.contains(getActiveElement(element)) ?? false;
}
/**
 * Open state for a disclosure that opens and closes by itself until the reader
 * chooses. Internal to `GhostReasoning` and `GhostToolCall`; what to do on a
 * signal, and when a choice expires, stays with them.
 *
 * With `open` bound, a new value that nobody here asked for is a choice made
 * through the parent. The last request is remembered for one render update to
 * tell the two apart: a `v-model` answers within it, and a value that arrives
 * later was set for another reason.
 */
export function useAutoDisclosure(options) {
    const chosen = shallowRef(false);
    let requested;
    const isOpen = useControllableState({
        prop: () => toValue(options.open),
        defaultValue: options.initialOpen,
        onChange(next) {
            requested = next;
            options.onOpenChange?.(next);
            // After the callback, so this waits for the update it may have queued.
            void nextTick(() => {
                requested = undefined;
            });
        },
    });
    // One watcher, so that `open` is handled before a signal of the same update.
    watch([() => toValue(options.open), () => toValue(options.signal)], ([open, signal], [previousOpen, previousSignal]) => {
        if (open !== undefined && open !== previousOpen && open !== requested) {
            chosen.value = true;
        }
        if (!Object.is(signal, previousSignal)) {
            options.onSignal(signal, previousSignal);
        }
    });
    return {
        isOpen: shallowReadonly(isOpen),
        chosen,
        toggle() {
            chosen.value = true;
            isOpen.value = !isOpen.value;
        },
        request(open) {
            isOpen.value = open;
        },
        focusInside: () => containsFocus(toValue(options.contentElement)),
    };
}
