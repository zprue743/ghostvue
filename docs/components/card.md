# GhostCard

`GhostCard` is a composable surface with optional **header**, **content**, and
**footer** parts. Use it for dashboard tiles, catalog items, and settings panels.
The consumer owns layout inside each part; the primitive supplies stable hooks and
optional ambient spotlight via `useGhostInteractiveSurface`.

Import it from `@ghostvue/themes` for default surface chrome. To style your own
cards, see [Advanced: headless composition](#advanced-headless-composition).

## Project summary cards

<GhostExample id="card/project-summary" />

Two themed `GhostCard` surfaces from `@ghostvue/themes` show the two card
patterns side by side, in one column on narrow previews and two columns from
`34rem` (a container query on the example's own frame):

- **Northwind Web** is a static `article` with its controls in `#footer`.
  **View logs** is a link to the deployment's logs and **Deploy** queues a
  deploy and reports it in a status line inside the card.
- **Deployment runbook** is `as="a"` with `href` and `interactive="spotlight"`.
  The whole card is one link and contains no other controls.

Parts render only when their slots have content. The default root is `article`.

## Actions in the footer

Keep the root non-interactive when the card holds its own links or buttons, as
the Northwind Web card does. Each footer control is its own tab stop, and the
card announces as an article rather than as one large control. Report the
result of an in-place action, such as the queued deploy, in a status line that
stays mounted so the new text is announced.

## Clickable (navigational) card

When `as="a"` with `href`, the **entire card** is one link, like the Deployment
runbook card. Do not nest buttons or other links in header, content, or
footer—that violates the interactive content model and fails accessibility
checks. Secondary actions belong on a sibling surface or outside the link card.

### Accessible patterns

1. **Navigate:** `as="a"` + `href` on the root; slots contain only static markup.
2. **Act in place:** default `article` / `div` root; put `GhostButton` or links
   in `#footer` or `#content`.
3. **Spotlight only:** `effects={['spotlight']}` or themed `interactive="spotlight"`
   adds decoration; it does not make the card focusable.

## Figures {#figures}

<GhostExample id="card/stats" />

There is no separate stat component, because a figure needs only a card and some text.
Say above the cards what the figures are about and which time they cover.
Write the trend out, as in "Up 12% from October". An arrow or a color alone doesn't say
compared with what, and not everyone can see it. A rise is not always good news, so say
that in words too, as the badge on **Error rate** does.

## Timeline {#timeline}

<GhostExample id="card/timeline" />

A history of events is an ordered list, oldest event first. Each event has:

- a word for its kind, such as "Failed", so that the marker is not the only sign;
- a `<time>` with a `datetime`, and a visible text that names the time zone.

The markers and the line are in the example's own style block. To show the newest event
first, reverse the array and add `reversed` to the `<ol>`.

## Ambient spotlight

<GhostExample id="card/themed" />

Themed `interactive="spotlight"` tracks the pointer across the card. Pointer
tracking uses `data-interactive-state` so a future `data-state` on the card is
reserved for consumer semantics.

Subtle text has the muted color on such a card, so it stays readable
[over the glow](./interactive-surface.md#text-over-glow).

## Elevation and materials {#elevation}

<GhostExample id="card/surfaces" />

A themed card has the look of elevation 1. The
[`data-elevation` and `data-material`](../themes/elevation.md) attributes change it:

- `data-elevation`, from `0` to `5`, sets the background, border and shadow. Use `0` for
  a flat card inside another card.
- `data-material` (`solid`, `glass` or `grain`) replaces the background, and `glass` also
  the border color. The card keeps its shadow unless you set `data-elevation` as well.

The corners and the padding stay the card's. For tighter padding, add a class:

```css
.dense {
  padding: var(--ghost-space-inset-sm);
}
```

### Themed props {#themed-use}

<!-- @generated docs-api:themes/ghost-card begin -->

<!-- Source: packages/themes/manifests/ghost-card.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostCard` API, which it forwards:

| Prop          | Type          | Default | Description                           |
| ------------- | ------------- | ------- | ------------------------------------- |
| `interactive` | `'spotlight'` | —       | Opt-in ambient spotlight on the card. |

<!-- @generated docs-api:themes/ghost-card end -->

The themed wrapper sets `data-themed` on the inner root.

## Accessibility

- Prefer native `article`, `a`, or `button` over invented roles.
- Never nest interactive elements inside an `a` or `button` card root.
- The spotlight glow is `aria-hidden`; reduced motion disables tracking.

See the [specification](/specs/card) for the full contract.

## Advanced: headless composition

For teams that bring their own design system, the headless `GhostCard` from
`@ghostvue/vue` renders the same parts and roots with no surface chrome.

### Basic use

<GhostExample id="card/basic" />

### Headless footer actions {#headless-footer-actions}

<GhostExample id="card/actions" />

### Headless navigational card {#headless-navigational-card}

<GhostExample id="card/link" />

### Headless spotlight {#headless-spotlight}

<GhostExample id="card/interactive" />

### Composable

`useGhostCard` returns `as`, `rootProps`, and `isActionRoot` for custom hosts.
The [GhostCard reference page](/reference/vue/ghost-card) renders the
`card/composable` example with its source.

### Styling hooks

<!-- @generated docs-api:styling/ghost-card begin -->

<!-- Source: styling in packages/vue/manifests/ghost-card.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component   | Hook                                                | Description                                                                                                                                                                                                                                                                                                                    |
| ----------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GhostCard` | `data-part="root"`                                  | Card surface host.                                                                                                                                                                                                                                                                                                             |
| `GhostCard` | `data-part="header"`                                | Header slot wrapper.                                                                                                                                                                                                                                                                                                           |
| `GhostCard` | `data-part="content"`                               | Default slot wrapper.                                                                                                                                                                                                                                                                                                          |
| `GhostCard` | `data-part="footer"`                                | Footer slot wrapper.                                                                                                                                                                                                                                                                                                           |
| `GhostCard` | `data-part="glow"`                                  | Decorative spotlight layer when effects includes spotlight.                                                                                                                                                                                                                                                                    |
| `GhostCard` | `data-interactive`: `spotlight`                     | Always on the root: "spotlight" when effects includes spotlight, an empty value otherwise.                                                                                                                                                                                                                                     |
| `GhostCard` | `data-interactive-state`: `off`, `idle`, `tracking` | Spotlight pointer state on the root, present only when effects includes spotlight: off during SSR or while reduced motion or a coarse pointer disables the effect, idle while the pointer is outside the host, tracking while the pointer is over it and the glow follows the pointer CSS variables. Absent without spotlight. |

<!-- @generated docs-api:styling/ghost-card end -->

## API

<!-- @generated docs-api:vue/ghost-card begin -->

<!-- Source: packages/vue/manifests/ghost-card.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop      | Type                                                                                          | Default     | Description                                                                       |
| --------- | --------------------------------------------------------------------------------------------- | ----------- | --------------------------------------------------------------------------------- |
| `as`      | `GhostCardElement \| TTarget` `'a' \| 'article' \| 'aside' \| 'button' \| 'div' \| 'section'` | `"article"` | Root element. Use `a` only when the whole card navigates without nested controls. |
| `effects` | `'spotlight'[]`                                                                               | `"[]"`      | Ambient spotlight recipes. Empty list keeps the card inert.                       |

| Slot      | Slot props | Description                                         |
| --------- | ---------- | --------------------------------------------------- |
| `default` | —          | Primary body; rendered in data-part="content".      |
| `footer`  | —          | Optional bottom region for actions on static roots. |
| `header`  | —          | Optional top region.                                |

<!-- @generated docs-api:vue/ghost-card end -->

Native attributes fall through to the root. The component sets `class`,
`data-ghost-card`, `data-part="root"`, and spotlight hooks when enabled.

The root exposes `element: HTMLElement | null` through a template ref.
