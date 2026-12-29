# GhostSplitter

`GhostSplitter` puts two panels side by side, or one above the other, with a line
between them that the user can drag: a list beside a message, a file tree beside
an editor, a console below a preview. Import it from `@ghostvue/themes` for the
default look, or see
[Advanced: headless composition](#advanced-headless-composition).

```vue
<GhostSplitter v-model:size="size" min="200px" secondary-min="300px">
  <GhostSplitterPanel side="start"><FileTree /></GhostSplitterPanel>
  <GhostSplitterHandle aria-label="File tree width" />
  <GhostSplitterPanel side="end"><Editor /></GhostSplitterPanel>
</GhostSplitter>
```

For the sidebar of a whole app, use
[`GhostNavigationShell`](./navigation-shell.md).

## List and detail {#basic-use}

<GhostExample id="splitter/list-detail" />

A splitter has a start panel, a handle and an end panel, in this order. The
**primary** panel is the one whose size is stored, and the other one takes the
rest. It is the start panel unless you set `primary="end"`.

- `size` is a percent of the splitter.
- `min` is the smallest size of the primary panel, and `secondaryMin` that of the
  other one, which is also what stops the primary panel from getting larger. Both
  take a percent as a number, or pixels such as `"200px"`.

The size is what the user chose, and the limits only change what is drawn. A list
that is 60 percent wide gets smaller in a small window when the message would not
fit, and is 60 percent again in a large one. Nothing is emitted for that.

## A way to resize without dragging {#preset-sizes}

Some people can use a pointer but cannot drag, and WCAG 2.2 AA asks for another
way that is not the keyboard. The splitter adds no buttons of its own, so control
the size with `v-model:size` and offer some sizes in a menu or as buttons, as
**Layout** does in the example above.

## Collapsing {#collapsing}

With `collapsible`, `Enter` on the handle collapses the primary panel and brings
it back. So does dragging it smaller than half of its smallest size, and dragging
back in the same drag opens it again.

`v-model:collapsed` is separate from the size, so a collapsed panel comes back to
the size it had. The panel stays mounted, hidden and `inert`, and keeps its
scroll position and form values. When it had focus, focus goes to the handle.

## Saving the size {#saving}

The splitter does not save anything, so that the server can also know the size and
the layout does not move after the page loads. Save in `resizeEnd`, which fires
once after a drag or a key press and not for each step of a drag. With a cookie in
Nuxt:

```vue
<script setup lang="ts">
import type { GhostSplitterResizeEndEvent } from '@ghostvue/vue'

const saved = useCookie<GhostSplitterResizeEndEvent>('files-layout', {
  default: () => ({ size: 30, collapsed: false }),
})
const size = ref(saved.value.size)
const collapsed = ref(saved.value.collapsed)
</script>

<template>
  <GhostSplitter
    v-model:size="size"
    v-model:collapsed="collapsed"
    collapsible
    @resize-end="saved = $event"
  >
    <!-- Panels and handle -->
  </GhostSplitter>
</template>
```

A preset from your own menu does not fire `resizeEnd`, so save there too. A saved
size that is not a number falls back to `defaultSize`, one outside 0 to 100 is
clamped, and both are reported in development.

## Nesting and stacked panels {#nested}

<GhostExample id="splitter/nested" />

A splitter has two panels. For more, put another splitter in a panel. Here the
console is the primary panel of the inner one, with `primary="end"`, so its height
is the size to keep.

`orientation="vertical"` stacks the panels. Give a stacked splitter a height,
because there is nothing to share without one.

## Narrow screens {#narrow-screen}

<GhostExample id="splitter/narrow-screen" />

Two panels rarely fit side by side on a phone. Change `orientation`, as here, make
[one page](#unsplit) of them, or show one panel at a time. The panels stay mounted
when `orientation` changes, so nothing that was typed is lost.

### One page {#unsplit}

<GhostExample id="splitter/one-page" />

With `unsplit`, the panels are ordinary blocks: the first one, then the second, each as
high as its content. There is no handle, and the page scrolls instead of the panels. You
decide when, for example with `matchMedia` as in this example. The content stays mounted,
and a focused field stays in view. Of an editor taller than the screen, you may see another
part until the next key.

```vue
<GhostSplitter v-model:size="size" class="ticket" :unsplit="isNarrow">
```

- **Height.** A splitter side by side usually has a height, and `unsplit` does not remove
  yours. Set it with a condition: `.ticket:not([data-unsplit]) { block-size: 18rem; }`.
- **Your own controls for the size,** such as a menu of [preset sizes](#preset-sizes), do
  nothing meanwhile. Hide them with `v-if="!isNarrow"`.
- **Wide content,** such as a table or code, needs a scroll area of its own, like the log
  in the example. Without one the whole page scrolls sideways.
- **A collapsed panel is shown,** because there is no handle to open it. `size` and
  `collapsed` keep their values, and the splitter comes back as it was. To leave a panel
  out on a phone, hide its content yourself.
- **Spacing.** No line is drawn between the panels. Add a border or a margin to the
  second one, with `[data-unsplit][data-side='end']`.
- **Nested splitters** each need their own `unsplit`.
- **Server rendering.** The server does not know the width of the screen. Start with the
  same value on the server and in the browser and read `matchMedia` in `onMounted`, as the
  example does. Reading it earlier gives a hydration mismatch, and the panels keep their wide
  sizes. A phone therefore shows the wide layout for a moment. Where that matters, start from
  something the server knows, such as a saved choice in a cookie.

## Styles {#themed-use}

<!-- @generated docs-api:themes/ghost-splitter begin -->

<!-- Source: packages/themes/manifests/ghost-splitter.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostSplitter` API, which it forwards.

<!-- @generated docs-api:themes/ghost-splitter end -->

<!-- @generated docs-api:themes/ghost-splitter-panel begin -->

<!-- Source: packages/themes/manifests/ghost-splitter-panel.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostSplitterPanel` API, which it forwards.

<!-- @generated docs-api:themes/ghost-splitter-panel end -->

<!-- @generated docs-api:themes/ghost-splitter-handle begin -->

<!-- Source: packages/themes/manifests/ghost-splitter-handle.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostSplitterHandle` API, which it forwards.

<!-- @generated docs-api:themes/ghost-splitter-handle end -->

The themed panels scroll their own content, and add no padding or borders. The
line is one pixel wide. Its pointer area is 24 pixels, or 44 for touch, and lies on
top of the panels without taking their space, so keep small controls away from
that edge. For a visible grip, put an element in the handle's slot.

### Room for focus rings {#focus-rings}

A panel clips what is drawn outside its edge, because it scrolls its own content.
A control that reaches the edge, such as a full-width button or input, then loses
part or all of its focus ring. Give the content room for the ring, which the
theme draws just outside a control:

```css
.files-panel {
  padding: calc(var(--ghost-focus-ring-offset) + var(--ghost-focus-ring-width));
}
```

```vue
<GhostSplitterPanel side="start" class="files-panel">
  <GhostInput aria-label="Find a file" />
</GhostSplitterPanel>
```

A textarea or a native element that fills its panel can stay flush with the
edge and draw its ring inside instead, with
`outline-offset: calc(-1 * var(--ghost-focus-ring-width))` on `:focus-visible`,
as [Narrow screens](#narrow-screen) does. For a themed `GhostButton` or
`GhostInput`, use the padding, because their focus animation sets the offset.

Panels are not animated, because the user is moving them directly.

Importing from `@ghostvue/themes` loads every style it needs. If you import it
from `@ghostvue/themes/components`, also import a palette,
`@ghostvue/themes/base.css` and `@ghostvue/themes/recipes/splitter.css`. See
[which import each recipe needs](/themes/default#recipe-imports).

## Accessibility

- The handle is a focusable `separator` and follows the [window splitter
  pattern](https://www.w3.org/WAI/ARIA/apg/patterns/windowsplitter/). Give it an
  `aria-label` that says what it resizes, such as "Message list width".
- Its value is the drawn size of the primary panel in percent.
- Panels have no role. Add a landmark or a heading inside where it helps.

| Key                        | Action                                                          |
| -------------------------- | --------------------------------------------------------------- |
| `ArrowLeft` / `ArrowRight` | Side by side: moves the line that way on screen, also in RTL    |
| `ArrowUp` / `ArrowDown`    | Stacked: moves the line that way                                |
| `Home` / `End`             | Smallest or largest size of the primary panel                   |
| `Enter`                    | With `collapsible`: collapses the primary panel, or restores it |
| `Escape`                   | During a drag: back to the size before it                       |

NVDA and VoiceOver checks have not been done yet. The server renders the right
layout when it knows the size.

See the [GhostSplitter specification](/specs/splitter) for the complete contract.

## Advanced: headless composition {#advanced-headless-composition}

The parts from `@ghostvue/vue` have the same behavior. They set the layout inline
and nothing else, so give the handle a size and a look, and the panels
`overflow: auto` when they should scroll.

<GhostExample id="splitter/headless" />

### Styling hooks

<!-- @generated docs-api:styling/ghost-splitter begin -->

<!-- Source: styling in packages/vue/manifests/ghost-splitter.manifest.json, packages/vue/manifests/ghost-splitter-handle.manifest.json, packages/vue/manifests/ghost-splitter-panel.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component             | Hook                      | Description                                                                                                  |
| --------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `GhostSplitter`       | `data-part="root"`        | The flex container, with class ghost-splitter. Needs a height when stacked. An ordinary block while unsplit. |
| `GhostSplitter`       | `data-state="horizontal"` | Applied on data-orientation when the panels are side by side.                                                |
| `GhostSplitter`       | `data-state="vertical"`   | Applied on data-orientation when the panels are stacked.                                                     |
| `GhostSplitter`       | `data-state="expanded"`   | Applied on data-state while both panels are shown.                                                           |
| `GhostSplitter`       | `data-state="collapsed"`  | Applied on data-state while the primary panel is collapsed.                                                  |
| `GhostSplitter`       | `data-state="dragging"`   | Applied during a drag.                                                                                       |
| `GhostSplitter`       | `data-state="disabled"`   | Applied while disabled.                                                                                      |
| `GhostSplitter`       | `data-state="unsplit"`    | Applied on data-unsplit while unsplit is set. There is no data-orientation then.                             |
| `GhostSplitterHandle` | `data-part="handle"`      | The handle, with class ghost-splitter-handle.                                                                |
| `GhostSplitterHandle` | `data-state="horizontal"` | Applied on data-orientation when the panels are side by side.                                                |
| `GhostSplitterHandle` | `data-state="vertical"`   | Applied on data-orientation when the panels are stacked.                                                     |
| `GhostSplitterHandle` | `data-state="dragging"`   | Applied during a drag.                                                                                       |
| `GhostSplitterHandle` | `data-state="disabled"`   | Applied while the splitter is disabled.                                                                      |
| `GhostSplitterPanel`  | `data-part="panel"`       | The panel, with class ghost-splitter-panel.                                                                  |
| `GhostSplitterPanel`  | `data-state="horizontal"` | Applied on data-orientation when the panels are side by side.                                                |
| `GhostSplitterPanel`  | `data-state="vertical"`   | Applied on data-orientation when the panels are stacked.                                                     |
| `GhostSplitterPanel`  | `data-state="start"`      | Applied on data-side of the first panel.                                                                     |
| `GhostSplitterPanel`  | `data-state="end"`        | Applied on data-side of the second panel.                                                                    |
| `GhostSplitterPanel`  | `data-state="primary"`    | Applied to the panel whose size is stored.                                                                   |
| `GhostSplitterPanel`  | `data-state="expanded"`   | Applied on data-state of the primary panel while it is shown.                                                |
| `GhostSplitterPanel`  | `data-state="collapsed"`  | Applied on data-state of the primary panel while it is collapsed.                                            |
| `GhostSplitterPanel`  | `data-state="unsplit"`    | Applied on data-unsplit while unsplit is set. There is no data-orientation then.                             |

<!-- @generated docs-api:styling/ghost-splitter end -->

## API

### GhostSplitter

<!-- @generated docs-api:vue/ghost-splitter begin -->

<!-- Source: packages/vue/manifests/ghost-splitter.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop               | Type                                   | Default        | Description                                                                                                                                                                                                                        |
| ------------------ | -------------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `collapsed`        | `boolean`                              | —              | Controlled collapsed state. Omit to run uncontrolled from `defaultCollapsed`. Needs `collapsible`.                                                                                                                                 |
| `collapsible`      | `boolean`                              | `false`        | Whether the primary panel can collapse, with `Enter` or by dragging it smaller than half of `min`.                                                                                                                                 |
| `defaultCollapsed` | `boolean`                              | `false`        | Initial collapsed state when `collapsed` is omitted.                                                                                                                                                                               |
| `defaultSize`      | `number`                               | `50`           | Initial size when `size` is omitted.                                                                                                                                                                                               |
| `disabled`         | `boolean`                              | `false`        | Fixes the size. The handle leaves the Tab order.                                                                                                                                                                                   |
| `min`              | `GhostSplitterLength`                  | `10`           | Smallest size of the primary panel, in percent (`20`) or pixels (`'200px'`).                                                                                                                                                       |
| `orientation`      | `'horizontal' \| 'vertical'`           | `"horizontal"` | `horizontal` puts the panels side by side, `vertical` puts one above the other. A vertical splitter needs a height.                                                                                                                |
| `primary`          | `GhostSplitterSide` `'end' \| 'start'` | `"start"`      | The panel that `size`, `min` and `collapsed` are about. The other one takes the rest.                                                                                                                                              |
| `secondaryMin`     | `GhostSplitterLength`                  | `10`           | Smallest size of the other panel, in percent (`20`) or pixels (`'200px'`). This limits how large the primary panel can get.                                                                                                        |
| `size`             | `number`                               | —              | Controlled size of the primary panel, in percent of the splitter. Omit to run uncontrolled from `defaultSize`.                                                                                                                     |
| `step`             | `number`                               | `5`            | Percent per arrow key.                                                                                                                                                                                                             |
| `unsplit`          | `boolean`                              | `false`        | Turns the splitter into ordinary blocks, one below the other, for a screen without room for two panels. Both panels are shown at the height of their content, the handle is hidden, and `size` and `collapsed` are kept for later. |

| Event       | Payload                       | Description                                                                                                                                              |
| ----------- | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `resizeEnd` | `GhostSplitterResizeEndEvent` | Once after a completed drag or a key press that changed something, after the models. Not for a canceled drag, a change the app made or a resized window. |

| Slot      | Slot props | Description                                              |
| --------- | ---------- | -------------------------------------------------------- |
| `default` | —          | A start panel, a handle and an end panel, in this order. |

<!-- @generated docs-api:vue/ghost-splitter end -->

### GhostSplitterPanel

<!-- @generated docs-api:vue/ghost-splitter-panel begin -->

<!-- Source: packages/vue/manifests/ghost-splitter-panel.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop   | Type                                   | Default  | Description                      |
| ------ | -------------------------------------- | -------- | -------------------------------- |
| `side` | `GhostSplitterSide` `'end' \| 'start'` | Required | Which of the two panels this is. |

| Slot      | Slot props | Description                                          |
| --------- | ---------- | ---------------------------------------------------- |
| `default` | —          | Content of the panel, which can be another splitter. |

<!-- @generated docs-api:vue/ghost-splitter-panel end -->

### GhostSplitterHandle

<!-- @generated docs-api:vue/ghost-splitter-handle begin -->

<!-- Source: packages/vue/manifests/ghost-splitter-handle.manifest.json. Run pnpm docs:api:write after it changes. -->

| Slot      | Slot props | Description                                           |
| --------- | ---------- | ----------------------------------------------------- |
| `default` | —          | Decoration, such as a grip. It must hold no controls. |

<!-- @generated docs-api:vue/ghost-splitter-handle end -->
