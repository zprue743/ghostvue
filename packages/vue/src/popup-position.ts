/**
 * Distance in pixels between a popup and the trigger that the same component
 * draws, so that the popup clears the focus ring. The themed content parts have
 * the same default (docs/standards/public-api.md#convention-popup-position). The
 * headless content parts keep theirs, because their app draws the trigger.
 */
export const BUILT_IN_POPUP_OFFSET = 6

/**
 * Distance in pixels that `flip` and `shift` keep between a popup and the edge
 * of the window, or of a box that clips it
 * (docs/standards/public-api.md#convention-popup-edge).
 */
export const POPUP_EDGE = 8
