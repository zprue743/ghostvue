/**
 * Starts following `container`. `onScroll` runs at most once per frame after
 * the page or an ancestor scrolled, with the shift already measured. Start it
 * at activation and stop it on every exit, so nothing listens outside a drag.
 */
export function followScreenShift(container, onScroll) {
    const view = container.ownerDocument.defaultView;
    const origin = container.getBoundingClientRect();
    let x = 0;
    let y = 0;
    let frame = 0;
    function measure() {
        const box = container.getBoundingClientRect();
        x = box.left - origin.left;
        y = box.top - origin.top;
    }
    function onAnyScroll(event) {
        // The session follows the container's own scroll.
        if (event.target === container || frame !== 0 || !view)
            return;
        frame = view.requestAnimationFrame(() => {
            frame = 0;
            measure();
            onScroll();
        });
    }
    // Scroll events do not bubble. A capturing listener on the window hears the
    // document and every scrolling ancestor.
    const listening = { capture: true, passive: true };
    view?.addEventListener('scroll', onAnyScroll, listening);
    return {
        get x() {
            return x;
        },
        get y() {
            return y;
        },
        measure,
        moved: (zone) => ({
            left: zone.left + x,
            right: zone.right + x,
            top: zone.top + y,
            bottom: zone.bottom + y,
        }),
        stop: () => {
            view?.removeEventListener('scroll', onAnyScroll, listening);
            if (frame !== 0)
                view?.cancelAnimationFrame(frame);
            frame = 0;
        },
    };
}
