---
'@ghostvue/vue': minor
---

`GhostBoard` pointer and touch dragging is now on by default: `pointerDrag` defaults to `true`, and `@ghostvue/themes/recipes/board.css` styles the drag hooks. A board without the recipe needs CSS for the hooks (see the board guide's minimal rules), or a drag works but shows nothing on screen. Set `:pointer-drag="false"` to keep a board without dragging; **Move to…** is unchanged.
