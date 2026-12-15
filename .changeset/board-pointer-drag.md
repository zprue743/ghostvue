---
'@ghostvue/vue': minor
---

`GhostBoard` cards can be dragged with a mouse, pen or touch between and within columns. Dragging is opt-in for now: set `pointer-drag` (it defaults to `false`, and `:pointer-drag="false"` keeps a board without it). A drop calls `requestMove` once with the same `BoardMoveRequest` as **Move to…**, which stays unchanged as the keyboard and screen reader path. A mouse or pen drag starts after 4 px of movement and a touch drag after a 500 ms hold; links, buttons, form controls and focusable content in the `card` slot keep their own presses, and slot content can opt out with `@pointerdown.stop` plus `user-select: text`. Near an edge of the scroll region a drag auto-scrolls it on both axes.

The board moves nothing on screen itself and the theme recipe does not style the drag hooks yet, so add CSS for them. Minimal CSS: move the dragged card with `[data-part='card'][data-dragging] { translate: var(--ghost-board-drag-x) var(--ghost-board-drag-y); }`, and draw `data-drop-target`, `data-drop-before` and `data-drop-end` (plus the `data-drop-notice` tone) with pseudo-elements that take no layout space. Movable cards with `pointer-drag` carry inline `touch-action: pan-x pan-y`, `user-select: none` and `-webkit-touch-callout: none`.
