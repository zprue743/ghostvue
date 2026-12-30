import { toValue } from 'vue';
import { useControllableState } from './use-controllable-state';
import { useGhostId } from './use-ghost-id';
/**
 * Headless tooltip open state and deterministic SSR-safe IDs.
 *
 * Uses {@link useControllableState} so `open` can be either controlled or
 * uncontrolled while calling `onOpenChange` on every transition.
 */
export function useGhostTooltip(options = {}) {
    const isOpen = useControllableState({
        prop: () => toValue(options.open),
        defaultValue: () => toValue(options.defaultOpen) ?? false,
        onChange: (next) => {
            options.onOpenChange?.(next);
        },
    });
    const triggerId = useGhostId('ghost-tooltip-trigger');
    const contentId = useGhostId('ghost-tooltip-content');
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
