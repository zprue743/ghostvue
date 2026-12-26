# Layout primitives: components, `data-layout` utilities, or recipes (exploration)

**Status:** decided 2026-12-06. @zprue743 approved the
[recommendation](#recommendation) with the answers recorded in
[Decisions](#decisions). The approved contract is the
[decisions](#decisions) section; the sketches in sections 2 to 5 are the
exploration that led to it, and where they differ (attribute names, gap
scale), the decisions win. No production code, token, or stylesheet changes
ship with this document.

**Related:** [ADR 0004](../adr/0004-headless-styled-layering.md),
[ADR 0005](../adr/0005-design-token-taxonomy.md),
[ADR 0009](../adr/0009-ambient-interactivity.md),
[density and spacing](../themes/density.md),
[elevation and materials](../themes/elevation.md),
[package boundaries](../architecture/package-boundaries.md),
[component gate](../contributing/component-gate.md).

## 1. Question

Apps built on GhostVue repeatedly hand-write the same five layouts with theme
tokens:

1. a vertical **stack** with a token gap,
2. a wrapping **row** (inline cluster),
3. a responsive **auto-fill grid**,
4. a **sticky-sidebar app shell**,
5. a **three-pane** layout (list, detail, inspector).

GhostVue has no layout component or layout utility today. The existing
`data-elevation`, `data-material`, `data-gradient` and `data-motion`
attributes in `@ghostvue/themes` show a second possible shape. This document
writes each layout as a consumer writes it now, sketches it as a component
and as a `data-layout` attribute, compares the options, and recommends the
smallest useful set.

A resizable split-pane component is out of scope and needs its own
assessment.

## 2. What a consumer writes today

Every value below is an existing semantic token, so density
(`data-ghost-density`) and palette changes already apply. The rules were
rendered in Chromium at 1024px and 375px against the generated default
tokens: the stack gap resolved to 16px (12px under compact density), the
grid filled two 292px columns in a 600px box, and the shell switched from one
column to `256px 1fr` with a sticky sidebar at the breakpoint.

```css
/* 1. Stack */
.stack {
  display: flex;
  flex-direction: column;
  gap: var(--ghost-space-stack-md);
}

/* 2. Wrapping row */
.row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ghost-space-gap-md);
}

/* 3. Auto-fill grid. min() keeps one column on a container narrower
   than the track minimum instead of overflowing. */
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(16rem, 100%), 1fr));
  gap: var(--ghost-space-gap-lg);
}

/* 4. Sticky-sidebar app shell */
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

/* 5. Three panes, widths owned by the app */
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

All five together are about 360 bytes gzipped. Layouts 1–3 are a handful of
declarations whose only GhostVue-specific part is the gap token. Layouts 4 and
5 carry app decisions: the breakpoint, the sidebar and pane widths, which
region scrolls, and what collapses on a narrow screen. At 375px the fixed
three-pane grid leaves the center pane 0px wide, so every app must choose its
own narrow-screen behavior (drawer, tabs, or a stacked route).

The scroll regions in layouts 4 and 5 still need a role and accessible name
when they hold interactive content, as the repository rules already require.

## 3. Option A: components

```vue
<GhostStack gap="md">…</GhostStack>
<GhostInline gap="sm" align="center">…</GhostInline>
<GhostGrid min="16rem" gap="lg">…</GhostGrid>
```

Each would be a thin headless component in `@ghostvue/vue` that renders one
element (`as`, default `div`) and maps props to inline styles or `data-*`
attributes, with a themed wrapper in `@ghostvue/themes` supplying the token
values.

- **Bundle cost.** A one-element headless component is in the same range as
  `@ghostvue/vue:GhostSeparator` (600-byte budget) per component, plus a themed
  wrapper and a CSS recipe each. Three components cost more than the CSS they
  replace.
- **SSR.** Fine. No browser APIs are needed.
- **Responsive behavior.** Props cannot express media or container queries
  without a breakpoint vocabulary GhostVue does not have. Responsive changes
  stay in CSS, so the component covers only the static case.
- **Tokens and density.** Works, but a `gap` prop restates the token scale as a
  second public vocabulary that must track `space.*` roles.
- **Layering (ADR 0004).** There is no behavior or accessibility to put in a
  composable, so the headless layer would be markup with props. Themed
  wrappers render `span.ghost-themed-scope`, so a consumer's
  `<style scoped>` rule on the component does not reach the element that
  gets `class`. That is the existing wrapper-root scoping gap described in
  [styling themed components from your app](../themes/default.md#styling-themed-components-from-your-app),
  and layout elements are the ones consumers style most.
- **Gate cost.** Each component needs a spec, manifest, tests, docs and an
  example.

## 4. Option B: `data-layout` attributes

```html
<section data-layout="stack" data-gap="lg">…</section>
<div data-layout="inline">…</div>
<ul data-layout="grid" style="--ghost-layout-min: 12rem">
  …
</ul>
```

A prototype covering stack, inline and grid with three gap steps is about
290 bytes gzipped:

```css
@layer ghostvue-theme {
  :where([data-layout='stack']) {
    display: flex;
    flex-direction: column;
    gap: var(--ghost-space-stack-md);
  }
  :where([data-layout='inline']) {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--ghost-space-gap-md);
  }
  :where([data-layout='grid']) {
    display: grid;
    grid-template-columns: repeat(
      auto-fill,
      minmax(min(var(--ghost-layout-min, 16rem), 100%), 1fr)
    );
    gap: var(--ghost-space-gap-lg);
  }
  /* Custom properties inherit. Reset the track minimum on every child of a
     layout so a nested grid gets its own default, not its ancestor's. */
  :where([data-layout]) > * {
    --ghost-layout-min: initial;
  }
  /* Set gap directly rather than through an inherited custom property, so a
     nested layout without data-gap keeps its own default and a nested
     data-ghost-density change resolves the token on that element. */
  :where([data-layout][data-gap='sm']) {
    gap: var(--ghost-space-stack-sm);
  }
  :where([data-layout][data-gap='md']) {
    gap: var(--ghost-space-stack-md);
  }
  :where([data-layout][data-gap='lg']) {
    gap: var(--ghost-space-stack-lg);
  }
}
```

In Chromium, an `inline` layout nested in a `data-gap="lg"` stack kept its
12px default, `data-gap="lg"` under nested compact density resolved to 16px,
and a grid nested in a parent that set `--ghost-layout-min: 8rem` kept the
16rem default while a grid that set it on itself used 8rem.

- **Bundle cost.** Zero JavaScript, a few hundred bytes of CSS.
- **SSR.** Fine. Plain attributes.
- **Responsive behavior.** Grid is intrinsically responsive. Consumers change
  a stack into a row with their own media or container query, because the
  zero-specificity layer lets any consumer rule win.
- **Tokens and density.** Gaps read existing `space.*` roles, so density and
  themes apply with no new tokens.
- **Layering.** Matches how elevation, materials, gradients and motion already
  ship: documented utilities in `@ghostvue/themes`, not components. Works on
  any element, including headless and themed component roots, and
  `<style scoped>` rules apply because there is no wrapper.
- **Gate cost.** A recipe, docs page, visual test and Changeset. No component
  gate.

## 5. Comparison

| Concern                | Components                                     | `data-layout` attributes              | Docs recipe only            |
| ---------------------- | ---------------------------------------------- | ------------------------------------- | --------------------------- |
| Shipped cost           | JS per component + wrapper + CSS               | ~290 B gzipped CSS                    | None                        |
| SSR                    | Fine                                           | Fine                                  | Fine                        |
| Responsive             | Static only; queries stay in CSS               | Grid intrinsic; queries in app CSS    | App CSS                     |
| Density and themes     | Yes, through a second prop vocabulary          | Yes, through existing `space.*`       | Yes, if the app uses tokens |
| ADR 0004 fit           | Weak: no behavior to put in the headless layer | Same shape as existing recipes        | n/a                         |
| Scoped consumer styles | Miss on themed wrapper roots today             | Apply                                 | Apply                       |
| Removes duplicated CSS | Layouts 1–3                                    | Layouts 1–3                           | None, but documents it once |
| New public API         | Three components                               | Two attributes, two custom properties | None                        |

## 6. Recommendation {#recommendation}

1. **Do not ship layout components.** They have no behavior or accessibility
   to own, cost more than the CSS they replace, and repeat the wrapper-root
   scoping gap.
2. **Ship `data-layout="stack | inline | grid"` in `@ghostvue/themes`**, next
   to the other semantic recipes, with `data-gap="sm | md | lg"` and the
   `--ghost-layout-min` custom property for the grid track minimum, set on the
   grid itself. This is
   the smallest set that removes the CSS every app repeats.
3. **Keep the app shell and three-pane layout as documented recipes**, not
   utilities. Their breakpoints, widths and narrow-screen behavior are app
   decisions, and a shipped version would either hard-code them or grow a
   breakpoint API. Section 2 is the starting text for that recipe.
4. **No component is chosen**, so no component spec follows from this
   exploration.

### Decisions needed before implementation

These were the open questions. Each is answered in [Decisions](#decisions)
below.

- **Names.** `data-layout` plus `data-gap`, or a namespaced
  `data-layout-gap` to avoid colliding with consumer `data-gap` attributes.
- **Gap scale.** Whether `data-gap` reads `space.stack.*` for every layout (as
  in the prototype) or `space.gap.*` for inline and grid, which would need
  `xs` and a fourth step.
- **Where it loads.** In `base.css` (always present, like elevation) or an
  opt-in `@ghostvue/themes/recipes/layout.css`.
- **Release.** New public attributes need a Changeset and a minor release.

If approved, the implementation is a recipe, a docs page under
`docs/themes/`, a visual reference test at each density, a bundle budget
entry, and a Changeset.

## 7. Decisions {#decisions}

Approved by @zprue743 on 2026-12-06, target 0.6.0.

- **No layout components.** The app shell and three-pane layouts stay
  documented recipes on the new docs page, starting from section 2.
  _Narrowed on 2026-12-24:_ @zprue743 approved a navigation shell for 0.8.0,
  because switching between a rail and a drawer is behavior, not layout. See
  the [GhostNavigationShell specification](/specs/navigation-shell). The app
  shell recipe stays for apps that want only CSS.
- **Names.** `data-layout="stack | inline | grid"` and a namespaced
  `data-layout-gap="sm | md | lg"`, so the utility cannot collide with an
  app's own `data-gap` attribute. `--ghost-layout-min` sets the grid track
  minimum on the grid itself, as proposed, and is reset on each child of a
  layout so nested grids keep their own default.
  _Added on 2026-12-24:_ a `data-layout-fit` switch on the grid uses
  `auto-fit` instead of `auto-fill`, so a row with fewer items than tracks
  stretches to fill the width. It is a modifier rather than a fourth
  `data-layout` value, so the gap and nesting rules apply unchanged, and
  `auto-fill` stays the default because changing it would reflow existing
  pages.
  _Approved on 2026-12-26 for 0.9.0, not implemented yet:_ a fourth value, `corner`, places a badge on the
  corner of another element. It has no gap. See the
  [badge specification](/specs/badge#badge-corner).
- **Gap scale.** Every layout reads the existing `space.stack.*` scale for
  its gap: `data-layout-gap` maps `sm`, `md` and `lg` to
  `--ghost-space-stack-sm`, `-md` and `-lg`. Without the attribute, every
  layout uses `md`. No new tokens. The prototype's `space.gap.*` defaults for
  `inline` and `grid` are not used.
- **Where it loads.** An opt-in `@ghostvue/themes/recipes/layout.css`, not
  `base.css` and not `default.css`, so apps that do not use it pay nothing and
  apps that already use their own `data-layout` attribute see no change until
  they import it. Source `packages/themes/src/ghost-layout.css`, left out of
  `themesCssImports` (which composes `default.css`) and added to the opt-in
  recipe list that the Gantt recipe introduces (see the
  [Gantt themed recipe amendment](/specs/gantt#gantt-recipe-contract)).
  `copy-css.mjs` already publishes it.
- **Cascade.** As in the prototype: the `ghostvue-theme` layer and `:where()`
  on every selector, so any consumer rule, including a media or container
  query that turns a stack into a row, wins.
- **Release.** New public attributes and a new custom property, so a minor
  Changeset for `@ghostvue/themes`, targeted at 0.6.0.

The implementation is the recipe, a docs page under `docs/themes/` (the three
utilities, nesting, density, and the app shell and three-pane recipes), a
visual reference test at each density including the nested cases measured
in section 4, typing for `data-layout`, `data-layout-gap` and
`--ghost-layout-min` so `strictTemplates` consumers get completions and
errors, a bundle budget entry, and the Changeset. The typing ships as an
opt-in type augmentation in `@ghostvue/themes` (for example a
`@ghostvue/themes/layout` types entry an app references alongside the
stylesheet), so apps that do not use the utilities see no new attribute
types.
