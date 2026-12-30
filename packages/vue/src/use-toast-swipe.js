import { computed, onBeforeUnmount, shallowRef, watch, } from 'vue';
/** Movement that turns a press into a swipe, in CSS pixels. */
const START_DISTANCE = 8;
/** Distance from the press at which a release dismisses. */
const DISMISS_DISTANCE = 48;
/** A click this soon after a swipe comes from the same press. */
const CLICK_WINDOW = 500;
/**
 * Horizontal swipe of one toast with touch or a pen (toast spec, "Swipe to
 * dismiss"). Listens on the window only from a press to its end, and adds
 * nothing to the root while it is off.
 */
export function useToastSwipe(options) {
    /** Signed distance from the press, or `null` when nothing is swiped. */
    const offset = shallowRef(null);
    let start;
    let swipedAt = -CLICK_WINDOW;
    /** Stops following the pointer. The toast stays where it is. */
    function stop() {
        start = undefined;
        window.removeEventListener('pointermove', handleMove);
        window.removeEventListener('pointerup', handleUp);
        window.removeEventListener('pointercancel', handleCancel);
        window.removeEventListener('pointerdown', handleOtherDown, true);
    }
    function end() {
        stop();
        if (offset.value === null)
            return;
        offset.value = null;
        options.setPaused(false);
    }
    function handleMove(event) {
        if (event.pointerId !== start?.pointerId)
            return;
        const x = event.clientX - start.clientX;
        if (offset.value === null) {
            const y = Math.abs(event.clientY - start.clientY);
            if (Math.max(Math.abs(x), y) < START_DISTANCE)
                return;
            if (y >= Math.abs(x)) {
                end();
                return;
            }
            options.setPaused(true);
            // A pen is not captured by itself, and a pressed button can be replaced.
            options.host()?.setPointerCapture(event.pointerId);
        }
        offset.value = x;
    }
    function handleUp(event) {
        if (event.pointerId !== start?.pointerId)
            return;
        if (offset.value !== null)
            swipedAt = event.timeStamp;
        if (Math.abs(offset.value ?? 0) >= DISMISS_DISTANCE) {
            stop();
            options.dismiss();
        }
        else
            end();
    }
    function handleCancel(event) {
        if (event.pointerId === start?.pointerId)
            end();
    }
    function handleOtherDown(event) {
        if (start && event.pointerId !== start.pointerId) {
            swipedAt = event.timeStamp;
            end();
        }
    }
    function handleDown(event) {
        if (start || !event.isPrimary)
            return;
        // The click of a new press counts, however soon it comes.
        swipedAt = -CLICK_WINDOW;
        if (event.defaultPrevented ||
            event.pointerType === 'mouse' ||
            event.button !== 0 ||
            (event.target instanceof Element &&
                event.target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])'))) {
            return;
        }
        start = event;
        window.addEventListener('pointermove', handleMove);
        window.addEventListener('pointerup', handleUp);
        window.addEventListener('pointercancel', handleCancel);
        window.addEventListener('pointerdown', handleOtherDown, true);
    }
    /** Browsers can still report a short swipe as a click on what was pressed. */
    function handleClick(event) {
        // A click from the keyboard has no detail and no press behind it.
        if (event.detail > 0 && event.timeStamp - swipedAt < CLICK_WINDOW) {
            event.preventDefault();
            event.stopPropagation();
        }
    }
    watch(options.enabled, (enabled) => {
        if (!enabled && start)
            end();
    });
    onBeforeUnmount(end);
    const bindings = computed(() => {
        if (!options.enabled() && offset.value === null)
            return {};
        const style = { touchAction: 'pan-y pinch-zoom' };
        if (offset.value !== null) {
            style['--ghost-toast-swipe-x'] = `${String(offset.value)}px`;
        }
        return {
            style,
            'data-swiping': offset.value === null ? undefined : '',
            onPointerdown: handleDown,
            onClickCapture: handleClick,
        };
    });
    return { bindings, stop };
}
