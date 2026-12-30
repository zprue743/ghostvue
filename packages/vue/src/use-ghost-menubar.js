import { shallowRef, toValue, watch } from 'vue';
import {} from './ghost-menubar';
import { getFocusableElements, getTabbableElements, isDisabledElement, } from './get-tabbable-elements';
import { useRovingFocusItems } from './use-roving-focus';
import { belongsToMenu } from './use-ghost-menu-collection';
import { resolveTextDirection } from './text-direction';
/**
 * Menubar root: horizontal roving focus among triggers and at-most-one open menu.
 */
export function useGhostMenubar(hostRef, options) {
    const registrations = new Map();
    const triggerTabStop = shallowRef(null);
    useRovingFocusItems(hostRef, {
        orientation: 'horizontal',
        loop: true,
        ...(options?.dir !== undefined ? { dir: options.dir } : {}),
        onTabStopChange: (current) => {
            triggerTabStop.value = current ?? null;
        },
    }, 
    // Keep custom bar controls in the existing roving order. An inline menu
    // maintains its own Tab stop and must never become the bar's active trigger.
    (root) => getFocusableElements(root).filter((item) => item !== root && belongsToMenu(root, item)));
    function getMenubarElement() {
        return toValue(hostRef) ?? null;
    }
    function getMenubarTriggers(root) {
        return Array.from(root.querySelectorAll('[data-part="trigger"]')).filter((element) => belongsToMenu(root, element) && !isDisabledElement(element));
    }
    function hasOpenMenu() {
        for (const entry of registrations.values()) {
            if (entry.isOpen.value) {
                return true;
            }
        }
        return false;
    }
    function closeAllExcept(exceptId) {
        for (const [id, entry] of registrations) {
            if (id !== exceptId && entry.isOpen.value) {
                entry.close();
            }
        }
    }
    function findRegistrationByTrigger(trigger) {
        for (const entry of registrations.values()) {
            if (entry.triggerElement.value === trigger) {
                return entry;
            }
        }
        return undefined;
    }
    function registerMenu(id, entry) {
        const stopWatch = watch(entry.isOpen, (open) => {
            if (open) {
                closeAllExcept(id);
            }
        });
        // Menus that start open together: the first registered one stays open.
        if (entry.isOpen.value && hasOpenMenu()) {
            entry.close();
        }
        registrations.set(id, { ...entry, stopWatch });
    }
    function unregisterMenu(id) {
        const entry = registrations.get(id);
        entry?.stopWatch();
        registrations.delete(id);
    }
    function nextTriggerIndex(triggers, currentIndex, key) {
        if (key === 'Home') {
            return 0;
        }
        if (key === 'End') {
            return triggers.length - 1;
        }
        const root = getMenubarElement();
        if (!root) {
            return currentIndex;
        }
        const dir = resolveTextDirection(root, toValue(options?.dir));
        const delta = key === (dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight') ? 1 : -1;
        return (currentIndex + delta + triggers.length) % triggers.length;
    }
    function moveTriggerFocus(currentTrigger, key) {
        const root = getMenubarElement();
        if (!root) {
            return;
        }
        const triggers = getMenubarTriggers(root);
        const currentIndex = triggers.indexOf(currentTrigger);
        if (currentIndex === -1) {
            return;
        }
        const nextIndex = nextTriggerIndex(triggers, currentIndex, key);
        const nextTrigger = triggers[nextIndex];
        if (!nextTrigger) {
            return;
        }
        nextTrigger.focus({ preventScroll: true });
        triggerTabStop.value = nextTrigger;
    }
    function openAdjacentMenu(currentTrigger, key) {
        const root = getMenubarElement();
        if (!root) {
            return;
        }
        const triggers = getMenubarTriggers(root);
        const currentIndex = triggers.indexOf(currentTrigger);
        if (currentIndex === -1) {
            return;
        }
        const nextIndex = nextTriggerIndex(triggers, currentIndex, key);
        const nextTrigger = triggers[nextIndex];
        // The only enabled trigger has no adjacent menu: keep this one and its focus.
        if (!nextTrigger || nextTrigger === currentTrigger) {
            return;
        }
        const currentRegistration = findRegistrationByTrigger(currentTrigger);
        if (currentRegistration?.isOpen.value) {
            currentRegistration.close();
        }
        nextTrigger.focus({ preventScroll: true });
        triggerTabStop.value = nextTrigger;
        const nextRegistration = findRegistrationByTrigger(nextTrigger);
        if (!nextRegistration) {
            return;
        }
        nextRegistration.setFocusLastOnOpen(false);
        nextRegistration.open();
    }
    function focusNextTabStopAfterMenubar(from) {
        const tabbables = getTabbableElements(document.body);
        const current = from ??
            (document.activeElement instanceof HTMLElement
                ? document.activeElement
                : null);
        if (current) {
            const currentIndex = tabbables.indexOf(current);
            if (currentIndex >= 0) {
                tabbables[currentIndex + 1]?.focus({ preventScroll: true });
                return;
            }
        }
        const root = getMenubarElement();
        if (!root) {
            return;
        }
        const triggers = getMenubarTriggers(root);
        let lastIndex = -1;
        for (const trigger of triggers) {
            const index = tabbables.indexOf(trigger);
            if (index > lastIndex) {
                lastIndex = index;
            }
        }
        tabbables[lastIndex + 1]?.focus({ preventScroll: true });
    }
    return {
        registerMenu,
        unregisterMenu,
        triggerTabStop,
        hasOpenMenu,
        moveTriggerFocus,
        openAdjacentMenu,
        focusNextTabStopAfterMenubar,
        closeAllExcept,
        getMenubarElement,
    };
}
