import { useDialogState } from './dialog-shared';
/**
 * Headless dialog open state, modal mode flag, and deterministic SSR-safe IDs.
 *
 * Uses `useControllableState` so `open` can be either controlled or
 * uncontrolled while calling `onOpenChange` on every user-initiated transition.
 * The implementation is shared with `useGhostDrawer` through the internal
 * `dialog-shared` module.
 */
export function useGhostDialog(options = {}) {
    return useDialogState(options, 'ghost-dialog');
}
