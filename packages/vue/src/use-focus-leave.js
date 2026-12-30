import { nextTick, onBeforeUnmount } from 'vue';
/** The open popup of a control in `root` that holds `related`, if any. */
function findControlledPopupTarget(root, related) {
    if (!(related instanceof Element) || typeof document === 'undefined') {
        return null;
    }
    const hosts = [];
    if (root.hasAttribute('aria-controls')) {
        hosts.push(root);
    }
    hosts.push(...root.querySelectorAll('[aria-controls]'));
    for (const host of hosts) {
        const raw = host.getAttribute('aria-controls');
        if (!raw)
            continue;
        for (const id of raw.trim().split(/\s+/)) {
            if (!id)
                continue;
            const candidate = document.getElementById(id);
            if (candidate?.contains(related)) {
                return candidate;
            }
        }
    }
    return null;
}
/**
 * Reports when focus leaves a group of controls. A popup that a control inside
 * names in `aria-controls`, such as a portaled calendar, counts as inside.
 *
 * `getKey` names what the group reports for, or returns `undefined` to report
 * nothing. A key that changed while a popup was open is not reported. Bind the
 * returned handler to `focusout` on the root.
 */
export function useFocusLeave(getRoot, getKey, onLeave) {
    let activePopup = null;
    let activePopupListener = null;
    let isUnmounted = false;
    function cleanupPopupListener() {
        if (activePopup && activePopupListener) {
            activePopup.removeEventListener('focusout', activePopupListener);
        }
        activePopup = null;
        activePopupListener = null;
    }
    onBeforeUnmount(() => {
        isUnmounted = true;
        cleanupPopupListener();
    });
    return (event) => {
        const key = getKey();
        const root = getRoot();
        if (!key || !root) {
            return;
        }
        const related = event.relatedTarget;
        if (related instanceof Node && root.contains(related)) {
            return;
        }
        const popup = findControlledPopupTarget(root, related);
        if (popup) {
            cleanupPopupListener();
            const onPopupFocusOut = (popupEvent) => {
                const next = popupEvent.relatedTarget;
                if (next instanceof Node) {
                    if (popup.contains(next)) {
                        return;
                    }
                    cleanupPopupListener();
                    if (root.contains(next)) {
                        return;
                    }
                    if (getKey() === key) {
                        onLeave(key);
                    }
                    return;
                }
                cleanupPopupListener();
                void nextTick(() => {
                    if (isUnmounted) {
                        return;
                    }
                    const active = document.activeElement;
                    if (active && (root.contains(active) || popup.contains(active))) {
                        return;
                    }
                    if (getKey() === key) {
                        onLeave(key);
                    }
                });
            };
            activePopup = popup;
            activePopupListener = onPopupFocusOut;
            popup.addEventListener('focusout', onPopupFocusOut);
            return;
        }
        cleanupPopupListener();
        onLeave(key);
    };
}
