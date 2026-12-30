/*
 * One drag of a separator handle (GhostSplitterHandle and
 * GhostDataTableColumnResizer). The handle follows the pointer at once and
 * holds the pointer itself, unlike `pointer-drag-session.ts`, whose drags wait
 * for a threshold or a touch hold and scroll their container. Not exported
 * from the package.
 */
/**
 * Starts the drag for the `pointerdown` that the handle accepted. The returned
 * function ends it early; `true` keeps the result.
 *
 * @param target The handle. It captures the pointer, also over an iframe.
 * @param onMove Receives the distance from the press in CSS pixels, at most
 *   once per frame.
 * @param onEnd Called once. `isKept` is `false` after `Escape`, a second
 *   pointer, a lost one, or a press that never moved. `onMove` has already
 *   received the final distance of a kept drag.
 */
export function startHandleDrag(event, target, isHorizontal, onMove, onEnd) {
    const { pointerId } = event;
    const view = target.ownerDocument.defaultView ?? window;
    const axis = isHorizontal ? 'clientX' : 'clientY';
    let distance = 0;
    let hasMoved = false;
    let frame = 0;
    const listeners = new AbortController();
    const { signal } = listeners;
    const onHandle = { signal };
    // On the window and first, before any handler of a dialog.
    const onWindow = { capture: true, signal };
    const apply = () => {
        frame = 0;
        onMove(distance);
    };
    const handleMove = (move) => {
        if (move.pointerId !== pointerId)
            return;
        distance = move[axis] - event[axis];
        hasMoved ||= distance !== 0;
        if (hasMoved)
            frame ||= view.requestAnimationFrame(apply);
    };
    const handleUp = (up) => {
        handleMove(up);
        if (up.pointerId === pointerId)
            stop(true);
    };
    const handleLost = (lost) => {
        if (lost.pointerId === pointerId)
            stop(false);
    };
    const handleOtherPointer = (other) => {
        if (other.pointerId !== pointerId)
            stop(false);
    };
    const handleEscape = (press) => {
        if (press.key !== 'Escape')
            return;
        // The key belongs to the drag, not to a dialog around the handle.
        press.preventDefault();
        press.stopImmediatePropagation();
        stop(false);
    };
    function stop(keep) {
        if (signal.aborted)
            return;
        view.cancelAnimationFrame(frame);
        listeners.abort();
        if (target.hasPointerCapture(pointerId)) {
            target.releasePointerCapture(pointerId);
        }
        const isKept = keep && hasMoved;
        if (isKept)
            apply();
        onEnd(isKept);
    }
    target.addEventListener('pointermove', handleMove, onHandle);
    target.addEventListener('pointerup', handleUp, onHandle);
    target.addEventListener('pointercancel', handleLost, onHandle);
    target.addEventListener('lostpointercapture', handleLost, onHandle);
    view.addEventListener('pointerdown', handleOtherPointer, onWindow);
    view.addEventListener('keydown', handleEscape, onWindow);
    target.setPointerCapture(pointerId);
    return stop;
}
