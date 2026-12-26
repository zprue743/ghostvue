---
schemaVersion: 1.0.0
component: GhostBreadcrumb
components:
  - GhostBreadcrumb
  - GhostBreadcrumbList
  - GhostBreadcrumbItem
  - GhostBreadcrumbLink
  - GhostBreadcrumbPage
  - GhostBreadcrumbSeparator
  - GhostBreadcrumbEllipsis
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'Approved and implemented (`GhostBreadcrumb` on `feat/gho-99-breadcrumb`, GHO-99). zprue743 approved the 0.9.0 amendment on 2026-12-26, as written in PR #1212: https://github.com/zprue743/ghostvue/pull/1212. Design approval only.'
manifests:
  - packages/vue/manifests/ghost-breadcrumb.manifest.json
  - packages/vue/manifests/ghost-breadcrumb-list.manifest.json
  - packages/vue/manifests/ghost-breadcrumb-item.manifest.json
  - packages/vue/manifests/ghost-breadcrumb-link.manifest.json
  - packages/vue/manifests/ghost-breadcrumb-page.manifest.json
  - packages/vue/manifests/ghost-breadcrumb-separator.manifest.json
  - packages/vue/manifests/ghost-breadcrumb-ellipsis.manifest.json
  - packages/themes/manifests/ghost-breadcrumb.manifest.json
sections:
  purpose:
    applicable: true
  nonGoals:
    applicable: true
  publicApi:
    applicable: true
  stateModel:
    applicable: true
  consumerData:
    applicable: true
  accessibility:
    applicable: true
  rendering:
    applicable: true
  environment:
    applicable: true
  performance:
    applicable: true
  composition:
    applicable: true
  testPlan:
    applicable: true
  documentationPlan:
    applicable: true
  compatibility:
    applicable: true
unresolvedQuestions: []
---

# GhostBreadcrumb specification

**Status:** Approved and implemented (`GhostBreadcrumb` on `feat/gho-99-breadcrumb`, GHO-99).

> **Amendment (approved 2026-12-26 and implemented):** links through the application's router and a recipe for
> long trails are specified in the
> [Router links and long trails amendment](#long-trails-amendment).

## Purpose and user problems

`GhostBreadcrumb` exposes a composable navigation trail that helps people
orient within a hierarchy and jump to ancestor pages. The compound parts render
valid breadcrumb markup (`nav` → `ol` → `li`) with WAI-ARIA APG semantics,
decorative separators hidden from assistive technologies, and an optional
ellipsis disclosure so collapsed middle segments stay reachable by keyboard and
screen readers.

## Non-goals

- Application routing or automatic URL-derived trails.
- Command palettes, menus with typeahead, or `aria-haspopup="menu"` listboxes
  (ellipsis uses the existing `GhostPopover` disclosure pattern only).
- Progress or step indicators (`aria-current="step"`).
- Single-file convenience that hides the list/item structure.

## Public API

### Parts and exports

Headless exports from `@ghostvue/vue`:

- `GhostBreadcrumb` (landmark `nav` wrapper)
- `GhostBreadcrumbList` (`ol` trail container)
- `GhostBreadcrumbItem` (`li` segment wrapper)
- `GhostBreadcrumbLink` (ancestor anchor or polymorphic `as` host)
- `GhostBreadcrumbPage` (current page text with `aria-current="page"`)
- `GhostBreadcrumbSeparator` (decorative separator inside an item)
- `GhostBreadcrumbEllipsis` (popover disclosure for collapsed segments)
- `useGhostBreadcrumb` (root styling-hook bindings)
- Supporting types in `ghost-breadcrumb.ts`

Themed exports from `@ghostvue/themes`:

- The same part names with default trail styling via `ghost-breadcrumb.css`

### Props and configuration

#### `GhostBreadcrumb`

| Prop        | Type                               | Default        | Contract                                                                                                                                                                       |
| ----------- | ---------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `as`        | `string \| Component`              | `'nav'`        | Root landmark element.                                                                                                                                                         |
| `ariaLabel` | `string`                           | `'Breadcrumb'` | Accessible name for the navigation.                                                                                                                                            |
| `messages`  | `Partial<GhostBreadcrumbMessages>` | omitted        | Built-in names: `label` and `ellipsis`, by the [messages convention](../standards/public-api.md#convention-messages). `ariaLabel`, and `label` on the ellipsis, win over them. |

Native attributes fall through to the root.

#### `GhostBreadcrumbList`

| Prop | Type                  | Default | Contract          |
| ---- | --------------------- | ------- | ----------------- |
| `as` | `string \| Component` | `'ol'`  | Ordered list host |

#### `GhostBreadcrumbItem`

| Prop | Type                  | Default | Contract                                                    |
| ---- | --------------------- | ------- | ----------------------------------------------------------- |
| `as` | `string \| Component` | `'li'`  | Must remain `li` for valid trail markup when using default. |

#### `GhostBreadcrumbLink`

| Prop | Type                  | Default | Contract                                                                                                                                                                      |
| ---- | --------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `as` | `string \| Component` | omitted | Ancestor link; consumer supplies `href` on `a` or button hosts. When omitted, the provider's `resolveLink` decides, then `'a'`; see [router links](#breadcrumb-router-links). |

#### `GhostBreadcrumbPage`

| Prop | Type                  | Default  | Contract                                  |
| ---- | --------------------- | -------- | ----------------------------------------- |
| `as` | `string \| Component` | `'span'` | Current page; sets `aria-current="page"`. |

#### `GhostBreadcrumbSeparator`

| Prop | Type                  | Default  | Contract                                                        |
| ---- | --------------------- | -------- | --------------------------------------------------------------- |
| `as` | `string \| Component` | `'span'` | Decorative; always `aria-hidden="true"`. Default slot text `/`. |

#### `GhostBreadcrumbEllipsis`

| Prop    | Type     | Default                           | Contract                                            |
| ------- | -------- | --------------------------------- | --------------------------------------------------- |
| `label` | `string` | `'Show more breadcrumb segments'` | Accessible name for the disclosure trigger control. |

Default slot: popover body (typically a vertical list of `GhostBreadcrumbLink`
nodes). `icon` slot overrides the visible `…` trigger glyph.

### v-model contracts

None.

### Events, callbacks, slots, and exposed methods

- Each interactive part exposes `{ element, focus, blur }` where a focusable host
  exists (link, ellipsis trigger).
- `GhostBreadcrumb` and list/item/page/separator parts expose `element` when the
  host is a native element or themed wrapper with `.element`.

## State model

Static navigation; no internal selection state. `GhostBreadcrumbEllipsis`
delegates open state to nested `GhostPopover`.

## Consumer data

Consumers own href targets, segment labels, and which segments collapse into the
ellipsis popover.

## Accessibility contract

Follows [WAI-ARIA APG Breadcrumb pattern](https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/).

### Semantics and relationships

- Root renders `nav` with `aria-label` (from `ariaLabel`).
- List renders `ol` with `data-part="list"`.
- Items render `li` with `data-part="item"`.
- Links render focusable ancestors without `aria-current`.
- Current page renders `aria-current="page"` on the page part only.
- Separators render `aria-hidden="true"` and must live inside an `li` (sibling to
  link/page content), never as direct children of `ol`.
- Ellipsis trigger is a `button` with an accessible name; collapsed links live
  in popover content and remain tabbable when the popover is open.

### Keyboard interaction

- Tab moves through ancestor links, the ellipsis trigger, and open popover links.
- `Enter` / `Space` on the ellipsis trigger toggles the popover (via `GhostPopover`).
- `Escape` closes the ellipsis popover and returns focus to its trigger. So does
  following a link in it, unless the link opens a new tab.

### Focus behavior

Visible focus rings on links and the ellipsis trigger. Popover content receives
focus on open per `GhostPopover` defaults.

### Assistive technology expectations

The trail is announced as a navigation landmark. The current page is the last
segment with `aria-current="page"`. Separators are ignored.

## Rendering and customization

`data-part` values: `root`, `list`, `item`, `link`, `page`, `separator`,
`ellipsis`. Root sets `data-ghost-breadcrumb=""`. Classes: `ghost-breadcrumb`,
`ghost-breadcrumb-list`, etc., for unstyled layout hooks.
`GhostBreadcrumbEllipsis` forwards consumer attributes to its host span. When
the host carries `data-themed`, the part mirrors it onto the trigger and the
portaled popover content so theme rules reach the body-level panel.

## Environment behavior

### SSR and hydration

Markup is deterministic; ellipsis popover IDs come from `GhostPopover` /
`useGhostId`. SSR test ensures `nav`/`ol`/`li` structure and `aria-current` on
the current page hydrate without mismatch.

### Mobile and touch

Touch targets for links and ellipsis follow consumer/theme sizing.

## Performance

No observation or virtualization; intended for short trails (typically &lt; 10 segments).

## Composition

`GhostBreadcrumbEllipsis` composes `GhostPopover`, `GhostPopoverTrigger`, and
`GhostPopoverContent` internally.

## Test plan

- Unit: markup, `aria-label`, `aria-current`, separator `aria-hidden`, invalid
  `ol` structure avoided in docs/examples.
- Vue: compound mount, ellipsis opens and exposes links, custom separator slot.
- SSR hydration via `expectSsrHydration`.
- Browser: example keyboard/axe (`tests/e2e/ghost-breadcrumb.spec.ts`).
- Visual: themed example snapshots (`breadcrumb/basic`, `breadcrumb/collapsed`).
- Type tests: `GhostBreadcrumbConsumer.vue`.

## Documentation plan

- `docs/components/breadcrumb.md` with basic and collapsed examples.
- Roadmap row updated to merged when shipped.

## Compatibility and release impact

New experimental API on `@ghostvue/vue` and themed wrappers on `@ghostvue/themes`.
Changeset: minor.

## Open architectural questions

None; styling hooks follow existing `data-part` conventions (GHO-38).

## Router links and long trails amendment {#long-trails-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-26 for `0.9.0`**, as written in [PR #1212](https://github.com/zprue743/ghostvue/pull/1212). Implemented for 0.9.0. One small addition, one fix and one guide recipe.

### Router links {#breadcrumb-router-links}

An app can set `resolveLink` on a [config provider](/specs/config-provider#links) so that
every `GhostLink` uses its router. A breadcrumb link in the same app still reloads the page
unless each one gets `:as="RouterLink"`.

`GhostBreadcrumbLink` uses the resolver under the
[rules of `GhostLink`](/specs/link#provider-link-resolver) that apply to it: `as` is not set,
`href` is a non-empty string, there is no `download`, and `target` is unset or `_self`. What
the resolver returns is merged in the same way. `as="a"` keeps one link native. The default of
`as` changes from `'a'` to unset, which renders the same anchor when there is no resolver.
Links inside `GhostBreadcrumbEllipsis` are the same part and behave the same. A returned
`target="_blank"` gets a safe `rel` but no new-tab hint; use `GhostLink` through `as` for that.

- **An ancestor is never the current page.** Vue Router marks a link as current when the path
  matches, whatever the query, so `/reports` would be marked on `/reports?id=q3`. A resolved
  breadcrumb link clears `aria-current`, unless the app set it on the link.
- **Following a link closes the ellipsis list.** Today the page reload hides that nothing
  closes it. A plain click that follows a link in the list closes the list, and the usual
  focus return applies. A modified click that opens a new tab leaves it open.

### Fix: a consumer class {#breadcrumb-consumer-class}

A `class` on `GhostBreadcrumbItem` replaces the part's own class, so the item loses its theme
styles. On `GhostBreadcrumbLink` the opposite happens: the consumer's class is dropped. Both
parts merge the two, as every other part does. The recipe below depends on it.

### Trails that adapt to their space {#breadcrumb-responsive}

The guide gets an example that shows the whole trail where it fits and the ellipsis where it
does not. It needs no measuring: the middle items and the ellipsis item are both rendered, and
a container query shows one of them.

```css
.trail {
  container-type: inline-size;
}
@container (width > 30rem) {
  .trail .collapsed {
    display: none;
  }
}
@container (width <= 30rem) {
  .trail .middle {
    display: none;
  }
}
```

- `display: none` removes an item from the accessibility tree and the tab order as well, so
  each ancestor is offered once at any width.
- The current page is a separate item that no rule hides.
- The right layout is in the server's HTML, with no jump after loading.
- The width is the app's choice for its own trail. A trail with names from users also limits a link
  with `max-inline-size`, `overflow: hidden`, `white-space: nowrap` and
  `text-overflow: ellipsis`.
- If the space grows while the list of hidden pages is open, the list stays until it is
  closed, and focus then falls to the page. That takes a resize with the list open, so the
  example does not add code for it.
- A size container does not take its width from its content. In a flex header the trail needs
  `flex: 1`, or it has no width.

Tried in Chromium, Firefox and WebKit with the shipped parts.

### Not now {#breadcrumb-not-now}

| Request                            | Why not, and what to use                                                                                                                                      |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| An `items` prop                    | [Non-goals](#non-goals) already leaves it out. A `v-for` is as short and keeps each link typed by its router.                                                 |
| Overflow measured by the component | It needs an observer, runs only in the browser, so a server-rendered trail jumps, and can move an item that has focus. The container query has none of these. |

### Tests {#long-trails-tests}

| Must hold                                     | Broken if                                                                 | Evidence                                                                 |
| --------------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| A resolver applies to plain breadcrumb links  | The page reloads although `GhostLink` beside it does not                  | Vue tests shared with `GhostLink`: each condition, merge order, `as="a"` |
| Without a resolver nothing changes            | Any difference in the HTML other than a merged class, or in `to` checking | Existing tests and strict-template rows, unchanged                       |
| Each ancestor is reachable once at any width  | A page is in the trail and in the list, or in neither                     | Browser test of the example at two widths: roles, tab order, axe         |
| The current page is always visible and marked | It is collapsed or loses `aria-current`                                   | The same test                                                            |
| No ancestor is marked as the current page     | A router link marks `/reports` on `/reports?id=q3`                        | Vue test with Vue Router through `resolveLink`                           |
| Following a link in the list closes it        | The list stays open over the next page                                    | Browser test with a router; a modified click leaves it open              |
| A consumer class is merged on every part      | The item loses its layout, or the link drops the class                    | Vue test over all parts, both packages                                   |

### Compatibility and size {#long-trails-compatibility}

A minor Changeset for `@ghostvue/vue` and `@ghostvue/themes`. The config provider is new in
`0.9.0`, so no published app has a resolver whose breadcrumbs would change, if both ship
together. Estimate: 200 B gzip for `GhostBreadcrumbLink` and the ellipsis, shared with pagination and
`GhostLink` in an app that uses them.
