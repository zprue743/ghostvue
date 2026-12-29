---
'@ghostvue/themes': patch
---

An opt-in recipe, such as `recipes/scheduler.css` or `recipes/data-grid.css`, now looks
the same whether it loads before or after `default.css`. Before, the file that loaded
last won, and every import from `@ghostvue/themes` loads `default.css`.

If your app imports an opt-in recipe first, you see a visible change: the rules it lost
now apply. For example, the date input and its calendar button in the Scheduler editor
share one row, a grid cell of a column with `align: 'end'` is right-aligned, and the
toggle of a board column stays in view.
`default.css` moved to the layer `ghostvue-theme.default`. Your own CSS outside
`ghostvue-theme` still wins, and rules that you put directly in `ghostvue-theme` now win
over `default.css` in any order too.
