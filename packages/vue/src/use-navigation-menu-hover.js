import { nextTick, onBeforeUnmount, watch } from 'vue';
import { createPointerTravel } from './pointer-travel';
function isMouse(event) {
    return event.pointerType === 'mouse';
}
/**
 * Whether the pointer itself moved. When content moves under a still pointer,
 * browsers send events too.
 */
function hasMoved(event) {
    return event.movementX !== 0 || event.movementY !== 0;
}
/** Opens and closes the panels of a navigation menu for a mouse. */
export function useNavigationMenuHover(options) {
    const travel = createPointerTravel();
    let openTimer;
    let closeTimer;
    /** The item that hovering opened, until a click keeps it. */
    let opened;
    /** The trigger under the pointer. */
    let hovered;
    /** Its panel closed while the pointer was on it, so it must leave first. */
    let blocked;
    function clearOpen() {
        clearTimeout(openTimer);
        openTimer = undefined;
    }
    function clearClose() {
        clearTimeout(closeTimer);
        closeTimer = undefined;
    }
    function hasFocusInPanel() {
        const panel = options.openItem()?.panel.value;
        return panel?.contains(document.activeElement) ?? false;
    }
    function isOpenedBy(item) {
        return opened === item && options.openItem() === item;
    }
    function isTowardPanel() {
        const panel = options.openItem()?.panel.value;
        return panel ? travel.isToward(panel.getBoundingClientRect()) : false;
    }
    function scheduleOpen(item) {
        clearOpen();
        openTimer = setTimeout(() => {
            openTimer = undefined;
            if (!options.isEnabled() ||
                item.isDisabled.value ||
                options.openItem() === item ||
                hasFocusInPanel()) {
                return;
            }
            clearClose();
            opened = item;
            options.open(item);
            void nextTick(() => {
                // An app that controls the menu did not take the value.
                if (options.openItem() !== item && opened === item)
                    opened = undefined;
            });
        }, options.openDelay());
    }
    function scheduleClose() {
        clearClose();
        const item = options.openItem();
        if (!item || !isOpenedBy(item))
            return;
        closeTimer = setTimeout(() => {
            closeTimer = undefined;
            if (isOpenedBy(item) && !hasFocusInPanel())
                options.close();
        }, options.closeDelay());
    }
    function handlePointermove(event) {
        if (!isMouse(event))
            return;
        travel.add(event);
        // On its way to the panel, also across other triggers.
        if (closeTimer !== undefined && isTowardPanel())
            scheduleClose();
    }
    watch(options.openItem, (item, previous) => {
        if (opened !== item)
            opened = undefined;
        if (previous && previous === hovered)
            blocked = previous;
    }, { flush: 'sync' });
    onBeforeUnmount(() => {
        clearOpen();
        clearClose();
    });
    return {
        triggerMove(item, event) {
            if (!isMouse(event) || !options.isEnabled() || event.buttons !== 0)
                return;
            if (!hasMoved(event))
                return;
            hovered = item;
            if (options.openItem() === item) {
                clearClose();
                return;
            }
            if (blocked === item || item.isDisabled.value)
                return;
            travel.add(event);
            if (openTimer === undefined || isTowardPanel())
                scheduleOpen(item);
        },
        triggerLeave(item, event) {
            if (!isMouse(event))
                return;
            clearOpen();
            if (hovered === item)
                hovered = undefined;
            if (blocked === item)
                blocked = undefined;
            if (options.openItem() === item)
                scheduleClose();
        },
        panelEnter(event) {
            if (isMouse(event))
                clearClose();
        },
        panelLeave(event) {
            if (isMouse(event))
                scheduleClose();
        },
        isOpenedBy,
        settle() {
            clearOpen();
            clearClose();
            opened = undefined;
        },
        listen() {
            travel.clear();
            // Capture, so that the direction is known when a trigger asks for it.
            const settings = { capture: true, passive: true };
            document.addEventListener('pointermove', handlePointermove, settings);
            return () => {
                document.removeEventListener('pointermove', handlePointermove, settings);
                clearClose();
            };
        },
    };
}
