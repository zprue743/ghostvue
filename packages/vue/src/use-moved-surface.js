import { shallowRef, watch } from 'vue';
/**
 * Whether `surface` has had a position since it mounted, for a hover card or
 * tooltip that is handed from one trigger to another while open.
 *
 * Internal. `useFloating` drops `isPositioned` when its anchor changes, which
 * is right for a surface that should hide until it is placed. One that moves is
 * already on screen, and hiding it would flash and drop focus from inside it.
 */
export function useMovedSurface(isShared, surface, isPositioned) {
    const hasBeenPositioned = shallowRef(false);
    watch([surface, isPositioned], ([element, positioned], [previousElement]) => {
        if (!element || element !== previousElement) {
            hasBeenPositioned.value = false;
        }
        if (element && positioned && isShared()) {
            hasBeenPositioned.value = true;
        }
    }, { flush: 'sync' });
    return hasBeenPositioned;
}
