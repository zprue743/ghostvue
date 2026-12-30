import { nextTick, provide, shallowRef, watch } from 'vue';
import { isFocusable } from './get-tabbable-elements';
import { getTriggerTabNeighbor } from './get-trigger-tab-neighbor';
import { hasFocusableAncestor, keepFocusAfterPress, } from './outside-press-focus';
import { useBranchDismissableLayer } from './use-dismissable-layer';
import { resolveTextDirection } from './text-direction';
import { branchHasFocus, branchSurfaces, eventMenuLevel, menuLevelKey, useGhostMenuLevel, } from './use-ghost-menu-branch';
import { useGhostMenuLevelCollection } from './use-ghost-menu-collection';
/** One dismissal layer owns the root and all its inline or portaled children. */
export function useGhostMenuRoot(host, surface, openAdjacent) {
    const shouldRestoreFocus = shallowRef(true);
    const active = shallowRef(null);
    const level = useGhostMenuLevel(null, {
        active,
        tab: closeOnTab,
        select: closeOnSelection,
        // A direction written on the surface, by a config provider or the
        // consumer, is the one the reader sees. Without it a teleported surface
        // follows its trigger.
        direction: () => {
            const own = surface.value?.dir;
            return own === 'ltr' || own === 'rtl'
                ? own
                : resolveTextDirection(host.triggerElement.value ?? surface.value);
        },
        adjacent: openAdjacent &&
            ((key) => {
                const trigger = host.triggerElement.value;
                if (trigger) {
                    shouldRestoreFocus.value = false;
                    openAdjacent(trigger, key);
                    // Moving to another menu focuses its trigger at once. Focus still in
                    // this branch means there was no other menu, so this one restores
                    // normally later. `isOpen` cannot tell: a controlled menu still
                    // reads open until its owner updates.
                    if (branchHasFocus(level))
                        shouldRestoreFocus.value = true;
                }
            }),
    }, () => surface.value, () => host.isOpen.value);
    provide(menuLevelKey, level);
    watch(host.isOpen, (open) => {
        if (open)
            shouldRestoreFocus.value = true;
        else
            active.value = null;
    }, { flush: 'sync' });
    function closeOnTab(event) {
        shouldRestoreFocus.value = false;
        const trigger = host.triggerElement.value;
        if (trigger) {
            // A portaled surface may be last in the document regardless of its host,
            // so Tab order is measured from the trigger without the menu surfaces.
            const next = getTriggerTabNeighbor(trigger, event.shiftKey, branchSurfaces(level));
            if (next) {
                event.preventDefault();
                // No `preventScroll`: the browser's own Tab reveals the stop it moves
                // to, and preventing the event cancels that.
                next.focus();
            }
            else {
                trigger.focus({ preventScroll: true });
            }
        }
        host.close();
    }
    function closeOnSelection() {
        const focused = surface.value?.ownerDocument.activeElement;
        if (focused instanceof HTMLElement &&
            focused !== focused.ownerDocument.body &&
            isFocusable(focused) &&
            !branchSurfaces(level).some((menu) => menu.contains(focused))) {
            // A selected action may have already focused another live control.
            shouldRestoreFocus.value = false;
        }
        host.close();
    }
    function restoreFocus() {
        if (host.restoreFocus)
            host.restoreFocus();
        else
            host.triggerElement.value?.focus({ preventScroll: true });
    }
    useBranchDismissableLayer(surface, {
        ignore: () => host.dismissIgnore ? host.dismissIgnore() : host.triggerElement.value,
        branches: () => branchSurfaces(level).slice(1),
        onPointerInside: (event) => eventMenuLevel(level, event)?.dismissOutsideChild(event),
        onDismiss(reason, event) {
            if (reason === 'escape') {
                const parent = eventMenuLevel(level, event)?.parent;
                if (parent) {
                    event.preventDefault();
                    parent.activeChild()?.requestClose(true);
                    return;
                }
            }
            const restore = reason !== 'outside-pointer' || !hasFocusableAncestor(event.target);
            shouldRestoreFocus.value = restore;
            host.close();
            if (restore && reason === 'outside-pointer') {
                keepFocusAfterPress(() => host.isOpen.value);
            }
            void nextTick(() => {
                if (host.isOpen.value)
                    shouldRestoreFocus.value = true;
                else if (restore)
                    restoreFocus();
            });
        },
    });
    useGhostMenuLevelCollection(surface, {
        active: () => active.value === null || active.value === level,
        onFocusIn: () => {
            active.value = level;
        },
        onNavigate: level.dismissOnNavigate,
        onTab: closeOnTab,
    });
    return { level, shouldRestoreFocus };
}
