import { toValue } from 'vue';
import { useControllableState } from './use-controllable-state';
import { useGhostId } from './use-ghost-id';
/**
 * Headless hover-card open state and deterministic SSR-safe IDs.
 *
 * Uses {@link useControllableState} so `open` can be either controlled or
 * uncontrolled while calling `onOpenChange` on every user-initiated transition.
 */
export function useGhostHoverCard(options = {}) {
    const isOpen = useControllableState({
        prop: () => toValue(options.open),
        defaultValue: () => toValue(options.defaultOpen) ?? false,
        onChange: (next) => {
            options.onOpenChange?.(next);
        },
    });
    const triggerId = useGhostId('ghost-hover-card-trigger');
    const contentId = useGhostId('ghost-hover-card-content');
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
    return {
        isOpen,
        open,
        close,
        triggerId,
        contentId,
    };
}
