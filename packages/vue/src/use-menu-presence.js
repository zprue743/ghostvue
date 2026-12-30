import { computed, shallowRef, watch } from 'vue';
import { useGhostPresence } from './use-ghost-presence';
/** Keeps one menu or list surface shown while its own exit motion runs. */
export function useMenuPresence(options) {
    const presence = useGhostPresence({
        present: options.open,
        element: options.element,
        disabled: () => !options.positioned(),
    });
    // Latched until the next opening: a replacement that closes again before this
    // exit would have ended must not bring the old surface back.
    const dropped = shallowRef(false);
    watch([options.open, () => options.replaced?.() ?? false], ([open, replaced]) => {
        dropped.value = !open && (dropped.value || replaced);
    }, { flush: 'sync' });
    const isPresent = computed(() => presence.isPresent.value && !dropped.value);
    const presentElement = computed(() => isPresent.value ? options.element() : null);
    return {
        isPresent,
        presentElement,
        openElement: computed(() => (options.open() ? presentElement.value : null)),
        dataState: presence.dataState,
        exitAttrs: computed(() => presence.isExiting.value ? { inert: true } : {}),
        exitStyle: computed(() => presence.isExiting.value ? { pointerEvents: 'none' } : {}),
    };
}
