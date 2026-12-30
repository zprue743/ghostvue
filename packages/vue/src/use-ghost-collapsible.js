import { toValue } from 'vue';
import { useControllableState } from './use-controllable-state';
import { useGhostId } from './use-ghost-id';
/**
 * Headless collapsible open state and deterministic SSR-safe IDs.
 *
 * Uses {@link useControllableState} so `open` can be either controlled or
 * uncontrolled while calling `onOpenChange` on every user-initiated transition.
 */
export function useGhostCollapsible(options = {}) {
    const isOpen = useControllableState({
        prop: () => toValue(options.open),
        defaultValue: () => toValue(options.defaultOpen) ?? false,
        onChange: (next) => {
            options.onOpenChange?.(next);
        },
    });
    const triggerId = useGhostId('ghost-collapsible-trigger');
    const contentId = useGhostId('ghost-collapsible-content');
    function open() {
        if (!isOpen.value) {
            isOpen.value = true;
        }
    }
    function close() {
        if (isOpen.value) {
            isOpen.value = false;
        }
    }
    function toggle() {
        isOpen.value = !isOpen.value;
    }
    return {
        isOpen,
        open,
        close,
        toggle,
        triggerId,
        contentId,
    };
}
