# Layout utilities

`@ghostvue/themes/recipes/layout.css` adds four `data-layout` utilities for
the layouts most apps write by hand: a vertical **stack**, a wrapping
**inline** row, a responsive auto-fill **grid**, and a badge on the **corner** of
another element. They are plain attributes
with no component and no JavaScript, so they work on any element, including
the root of a headless or themed GhostVue component, and your
`<style scoped>` rules still reach the element.

```html
<section data-layout="stack" data-layout-gap="lg">
  <h2>Projects</h2>
  <div data-layout="inline">
    <button>New project</button>
    <button>Import</button>
  </div>
  <ul data-layout="grid" style="--ghost-layout-min: 12rem">
    <li>…</li>
  </ul>
</section>
```

## Import

The utilities are opt-in. Neither `default.css`, `base.css` nor an import from
`@ghostvue/themes` loads them, so apps that do not use them pay nothing, and an
app that already has its own `data-layout` attribute sees no change until it
imports the file. Import it next to your theme, on either the all-in or the
[opt-in path](./default.md#opt-in-theme-css):

```ts
import '@ghostvue/themes/default.css'
import '@ghostvue/themes/recipes/layout.css'
```

In 0.9.0 and earlier, import it after
`@ghostvue/themes/default.css`. Later versions take [any order](./default.md#opt-in-recipe-order).

The gaps read spacing tokens, so the element must sit inside a theme host
(`.ghost-theme` or `data-ghost-theme`). Outside one, the layouts still apply
but have no gap.

## Utilities

| Attribute              | Layout                                                                             |
| ---------------------- | ---------------------------------------------------------------------------------- |
| `data-layout="stack"`  | Flex column.                                                                       |
| `data-layout="inline"` | Flex row that wraps, with items centered on the cross axis.                        |
| `data-layout="grid"`   | Grid that fits as many columns as the track minimum allows, then stretches them.   |
| `data-layout="corner"` | Places the second of two children on a corner of the first. See [Corner](#corner). |

The utilities match only these four values. An element whose `data-layout`
means something else, such as `GhostLineChart`'s `wide` and `narrow` root, is
left alone.

### Gaps

`data-layout-gap` sets the gap on a stack, an inline row or a grid from the existing
`space.stack.*` tokens. Without it, each of them uses `md`.

| `data-layout-gap` | Token                    | Compact | Comfortable | Spacious |
| ----------------- | ------------------------ | ------- | ----------- | -------- |
| `sm`              | `--ghost-space-stack-sm` | 0.25rem | 0.5rem      | 0.75rem  |
| `md` (default)    | `--ghost-space-stack-md` | 0.75rem | 1rem        | 1.25rem  |
| `lg`              | `--ghost-space-stack-lg` | 1rem    | 1.5rem      | 2rem     |

The attribute is `data-layout-gap`, not `data-gap`, so it cannot collide with
a `data-gap` attribute your app already uses.

### Grid track minimum

`--ghost-layout-min` sets the narrowest a grid column may get before the grid
drops a column; it defaults to `16rem`. Set it on the grid itself:

```html
<ul data-layout="grid" style="--ghost-layout-min: 12rem">
  …
</ul>
```

In a container narrower than the minimum, the grid keeps one full-width column
instead of overflowing.

### Filling the row {#fit}

When a grid has fewer items than columns that fit, the empty columns keep their
space, so items in every grid on a page line up at the same width. For a row of
a few tiles, that leaves a hole at the end. Add `data-layout-fit` to stretch
the items across the row instead:

```html
<ul data-layout="grid" data-layout-fit style="--ghost-layout-min: 12rem">
  <li>Open: 24</li>
  <li>Overdue: 3</li>
  <li>Due today: 5</li>
  <li>Closed: 118</li>
</ul>
```

Items still wrap when the row gets too narrow for them, down to one column.
Once they wrap, the grid looks the same with or without the attribute, so a
last row that is not full keeps its empty columns. A single item stretches to
the full width; leave the attribute off a list that can shrink to one or two
items if they would look too wide.

In Vue you can bind it to a boolean (`:data-layout-fit="isSummary"`); `false`
turns it off. It has no effect on `stack` or `inline`.

### Corner {#corner}

`data-layout="corner"` puts a small element, such as a
[badge](../components/badge.md#dots-and-corner-badges), a dot or a spinner, on the
corner of another. It holds exactly two children: the element, then the
indicator.

```html
<span data-layout="corner">
  <button aria-label="Inbox, 3 unread">…</button>
  <span class="count" aria-hidden="true">3</span>
</span>
```

| Hook                          | Values                              | Effect                                                                    |
| ----------------------------- | ----------------------------------- | ------------------------------------------------------------------------- |
| `data-layout-corner`          | `start` (default), `end`            | The top or the bottom corner. Both are at the inline end.                 |
| `--ghost-layout-corner-inset` | A length or percentage, default `0` | Moves the indicator inward. `15%` puts it on the edge of a round element. |

- The wrapper is as large as the first child, and the middle of the indicator is on
  the corner. The indicator takes no space, so leave room for the half that sticks
  out, especially in a container that clips its content.
- A press on the indicator goes through it, to the element below or to whatever is
  behind the wrapper. A control does not work as an indicator.
- A 2px ring in `--ghost-surface-bg` separates the indicator from what it covers.
- `data-layout-gap` has no effect.

## Nesting

Layouts nest without leaking into each other:

- **Gap.** Each layout sets its own gap. An `inline` row inside a
  `data-layout-gap="lg"` stack keeps its `md` default.
- **Track minimum.** Every child of a layout resets `--ghost-layout-min`, so a
  grid nested in a layout that sets it keeps the `16rem` default. A nested grid
  that sets the property on itself uses its own value.
- **Corner inset.** The children of a corner reset
  `--ghost-layout-corner-inset`, so a corner inside a corner starts at `0`.

```html
<div data-layout="stack" data-layout-gap="lg">
  <!-- Uses md, not lg. -->
  <div data-layout="inline">…</div>
</div>
```

## Density

The gaps are spacing tokens, so they follow `data-ghost-density` wherever it is
set, including a nested density. A stack with `data-layout-gap="lg"` inside a
`data-ghost-density="compact"` subtree uses compact's `lg` (1rem), not the
page's. See [density and spacing](./density.md).

## Overriding

Every rule is in the `ghostvue-theme` layer, and nearly all have zero
specificity, so any rule in your app wins, including one in a media or container query. To turn a
stack into a row on wide screens:

```css
@media (min-width: 48rem) {
  .toolbar[data-layout='stack'] {
    flex-direction: row;
  }
}
```

## Typing

Under `vueCompilerOptions.strictTemplates`, Vue rejects data attributes it has
no type for. The utilities ship opt-in types in the types-only
`@ghostvue/themes/layout` entry. Reference it once, for example in `env.d.ts`:

```ts
/// <reference types="@ghostvue/themes/layout" />
```

It adds `data-layout`, `data-layout-gap`, `data-layout-fit` and
`data-layout-corner` to plain elements and GhostVue components, with completion for their values. Any other value, such as
`data-layout="row"`, is a type error, because the stylesheet would not match
it. It also adds `--ghost-layout-min` and `--ghost-layout-corner-inset` to Vue's
`CSSProperties`, so
`:style="{ '--ghost-layout-min': '12rem' }"` type-checks. Apps that do not
reference the entry see no new types. See
[data and utility attributes](../standards/typescript.md#data-and-utility-attributes).

## App shell and three-pane recipes

These two layouts carry app decisions (breakpoints, widths, which region
scrolls, what happens on a narrow screen), so they ship as recipes to copy, not
utilities. Both use only theme tokens.

A scrollable region that holds interactive content needs a role and an
accessible name, for example `role="region"` with `aria-label`.

### App shell

One column on narrow screens; a fixed sidebar beside the content from the
breakpoint up, with the sidebar sticky and scrolling on its own. This is only
CSS: on a narrow screen the sidebar stacks above the content. For a sidebar that
moves into a drawer behind a menu button, use
[`GhostNavigationShell`](../components/navigation-shell.md).

```css
.shell {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-height: 100dvh;
}

.shell > aside {
  padding: var(--ghost-space-inset-md);
}

@media (min-width: 48rem) {
  .shell {
    grid-template-columns: 16rem minmax(0, 1fr);
  }

  .shell > aside {
    position: sticky;
    top: 0;
    align-self: start;
    max-height: 100dvh;
    overflow-y: auto;
  }
}
```

```html
<div class="shell">
  <aside aria-label="Sidebar">…</aside>
  <main data-layout="stack">…</main>
</div>
```

### Three panes

A list, a detail pane, and an inspector. The app owns the side widths through
`--left` and `--right`.

```css
.panes {
  display: grid;
  grid-template-columns: var(--left, 16rem) minmax(0, 1fr) var(--right, 20rem);
  height: 100dvh;
}

.panes > * {
  min-width: 0;
  overflow: auto;
}
```

At phone widths three fixed columns leave the center pane with no room, so
choose a narrow-screen behavior for your app, such as moving the list and
inspector into a drawer, switching to tabs, or giving each pane its own route.
