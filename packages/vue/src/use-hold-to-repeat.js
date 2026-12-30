import { onScopeDispose } from 'vue';
const HOLD_DELAY_MS = 500;
const HOLD_INTERVAL_MS = 75;
/**
 * Repeats a button's action while the primary pointer button holds it. A short
 * press is left to `click`; the `click` that ends a hold must be ignored, see
 * `isEndOfHold`.
 */
export function useHoldToRepeat() {
    let timer;
    let hasRepeated = false;
    let isMouse = false;
    function stopHold() {
        // Also keeps the server away from `window`, where nothing is held.
        if (timer === undefined)
            return;
        clearTimeout(timer);
        timer = undefined;
        window.removeEventListener('blur', stopHold);
    }
    function startHold(event, act) {
        stopHold();
        hasRepeated = false;
        if (event.defaultPrevented || event.button !== 0 || !event.isPrimary)
            return;
        isMouse = event.pointerType === 'mouse';
        // Touch captures the pointer for the innermost element, which may be part of
        // an icon. That would hide that the finger left the button. jsdom does not
        // have these methods, and apps click this button in their tests.
        const touched = event.composedPath()[0];
        if (touched?.hasPointerCapture?.(event.pointerId)) {
            touched.releasePointerCapture?.(event.pointerId);
        }
        window.addEventListener('blur', stopHold);
        function repeat() {
            hasRepeated = true;
            const hasChanged = act();
            timer = setTimeout(() => {
                if (hasChanged())
                    repeat();
                else
                    stopHold();
            }, HOLD_INTERVAL_MS);
        }
        timer = setTimeout(repeat, HOLD_DELAY_MS);
    }
    onScopeDispose(stopHold);
    return {
        getHoldProps: (act) => ({
            style: { userSelect: 'none', WebkitUserSelect: 'none' },
            onPointerdown: (event) => {
                startHold(event, act);
            },
            onPointerup: stopHold,
            onPointercancel: stopHold,
            onPointerleave: stopHold,
            onContextmenu: (event) => {
                if (timer === undefined)
                    return;
                // A long press asks for the menu too. With a mouse the user asked for
                // it, and the browser does not report the release then.
                if (isMouse)
                    stopHold();
                else
                    event.preventDefault();
            },
        }),
        isEndOfHold(event) {
            // `detail` is 0 for the keyboard, assistive technology and `click()`.
            const isEnd = hasRepeated && event.detail !== 0;
            hasRepeated = false;
            return isEnd;
        },
        stopHold,
    };
}
