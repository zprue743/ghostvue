---
schemaVersion: 1.0.0
component: GhostIcon
components:
  - GhostIcon
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved this specification on 2026-12-24, in a blanket approval of the pull requests awaiting a maintainer, recorded in PR #1016: https://github.com/zprue743/ghostvue/pull/1016. zprue743 approved the 0.9.0 review on 2026-12-26, as written in PR #1210: https://github.com/zprue743/ghostvue/pull/1210. Design approval only.'
manifests:
  - packages/vue/manifests/ghost-icon.manifest.json
  - packages/themes/manifests/ghost-icon.manifest.json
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

# GhostIcon specification

**Status:** Approved on 2026-12-24 by zprue743 for `0.8.0` (see
[Approval](#approval)).

> **Reviewed for `0.9.0` (approved 2026-12-26):** sizes, spinning and icon
> libraries need no new API. See
> [Sizes, spinning and icon libraries](#icon-0-9-0-review).

## Purpose and user problems

`GhostIcon` draws an icon that the app supplies. It is for icons in navigation
rails, buttons, badges, links and table cells.

GhostVue has no icon component, so each app writes its own around an inline
`svg`. That wrapper has to get four things right every time:

- hide a decorative icon from assistive technology, and keep an icon that
  carries meaning exposed and named;
- paint in the surrounding text color, so tone, mode, disabled and
  forced-colors styling apply;
- follow the size of the text or control it sits in;
- work with path data as well as with components from an icon library, which
  set their own pixel size.

## Non-goals

- **No artwork.** The component ships no icons and picks no icon library. This
  follows [ADR 0013](../adr/0013-icon-strategy.md).
- **No icon names.** There is no `name` prop, registry or provider. An app that
  wants names keeps its own typed map from names to path data, which the guide
  shows. Unused icons then stay out of the bundle.
- **No new behavior in other components.** Icon slots and default marks in
  existing components stay as they are.
- **No name for a control.** An icon-only button is named on the button, as
  the [GhostButton specification](/specs/button) requires.
- **No size, color or rotation props.** Size and color follow the text, and CSS
  changes them.
- **No mirroring for right-to-left pages.** Only some icons should mirror, and
  the component cannot tell which. The guide shows the CSS for the ones that do.

## Public API

### Props and configuration

`GhostIcon` from `@ghostvue/vue`. The themed `GhostIcon` from
`@ghostvue/themes` takes the same props and slot and adds none.

| Prop      | Type                          | Default       | Contract                                                                                                              |
| --------- | ----------------------------- | ------------- | --------------------------------------------------------------------------------------------------------------------- |
| `path`    | `string \| readonly string[]` | omitted       | SVG path data. A string draws one `path` element and an array draws one per entry, in order.                          |
| `viewBox` | `string`                      | `'0 0 24 24'` | Coordinate system that `path` was drawn in.                                                                           |
| `filled`  | `boolean`                     | `false`       | `false` strokes the outline: 2 units wide, round caps and joins, no fill. `true` fills the shape and draws no stroke. |

The props describe `path`. They have no effect while the slot is filled.

Native attributes and listeners fall through to the root and win over the
component's own values. `stroke-width="1.5"` therefore thins a line icon, and
`aria-label` names it. `class` and `style` merge.

Named exports: `GhostIcon` and the type `GhostIconProps`.

### v-model contracts

There is no model.

### Events, callbacks, slots, and exposed methods

The default slot replaces `path`. It takes an icon component, such as
`<GhostIcon><HouseIcon /></GhostIcon>`, or an `svg` element. The component does
not inspect or change slot content.

There are no component events and no exposed methods. A template ref reads the
root through `$el`. On the themed wrapper `$el` is the
`span.ghost-themed-scope` wrapper, and the icon is its only child.

## State model

The component is display-only and has no state.

### Loading, empty, disabled, read-only, and error states

None apply. With neither `path` nor slot content, the component renders an
empty, hidden `svg` that keeps its size, so an icon that arrives later does not
move the text beside it. Path data is not validated: the browser draws a
malformed path up to its first error.

### Async behavior

There is none.

## Consumer data

`path` is read and never changed. Each entry of an array becomes its own `path`
element, because SVG reads a relative `m` at the start of joined path data as an
offset from the previous path.

## Accessibility contract

### Semantics and relationships

- **Decorative, the default.** The root has `aria-hidden="true"`.
- **Named.** When the consumer passes a non-empty `aria-label` or
  `aria-labelledby`, the root has `role="img"` and no `aria-hidden`. The role
  and the name are on the root, so they also hold for an icon component in the
  slot that hides its own `svg`.
- The `svg` drawn from `path` has `focusable="false"`, so legacy engines add no
  tab stop. An `svg` in the slot is the consumer's.

A native attribute names the icon, not a `label` prop, because the attribute
already says it and TypeScript already accepts it. The switch is automatic
because a named icon that stayed `aria-hidden` would lose its name with no
visible sign.

Use a name only when nothing beside the icon says the same thing. An icon next
to its label stays decorative.

### Keyboard interaction

None. An icon is not a control.

### Focus behavior

The root is not focusable.

### Assistive technology expectations

A decorative icon is not announced. A named icon is announced as an image with
its name. An icon in a named button adds nothing to the button's name.

## Rendering and customization

The root depends on where the artwork comes from:

| Artwork | Root                                                       |
| ------- | ---------------------------------------------------------- |
| `path`  | The `svg`, with `width` and `height` of `1em`              |
| Slot    | A `span` around the content, with no dimensions of its own |

With `path`, one element is enough, and attributes such as `stroke-width` land
where they work. In the slot, the wrapper is needed because many icon components
are functional components, which pass `class`, `style` and listeners to their
`svg` and drop everything else, including `aria-label`.

Stable styling hooks on the root in both cases:

- class `ghost-icon`
- `data-part="icon"`, the hook that the themed GhostButton and GhostBadge
  recipes already size

The themed recipe gives the root a width and height of
`--ghost-action-icon-size` (`1.1em`), makes an `svg` directly inside it fill that box, and
stops it from shrinking in a flex row. Because the token is in `em`, one icon
fits small, medium and large controls. The recipe sets no color.

The headless component ships no styles. An `svg` drawn from `path` is sized
through `font-size`, or `width` and `height`. Slot content keeps the size its
library gives it until the app styles it.

## Environment behavior

### SSR and hydration

Rendering is a pure function of props, attributes and slot presence. Server and
client markup are the same.

### Mobile and touch

An icon is not a touch target. The control around it owns the target size.

## Performance

The component renders one element plus one per path, and registers no
listeners, observers or lifecycle hooks. A list may render hundreds.

## Composition

`GhostIcon` goes in the default slot of GhostButton, GhostBadge, GhostLink and
menu items, and inside plain links. The logic is two attribute branches, so
there is no public composable: an app that renders its own `svg` sets
`aria-hidden="true"` and `data-part="icon"` itself, as before.

## Test plan

- **Unit:** one and several paths; stroke and fill attributes; `viewBox`;
  decorative and named roots, including a name added and removed later; slot
  root; a functional icon component; attribute precedence; no mutation of
  `path`; server markup.
- **Types:** native SVG attributes on the headless and the themed component.
- **Browser:** computed size in small, medium and large themed buttons, a badge
  and a link; color from the control; a library icon that sets its own size; the
  accessibility tree for decorative and named icons; axe on every example;
  forced colors.
- **Packed consumer:** a themed and a headless icon from the built packages.

## Documentation plan

`docs/components/icon.md` leads with a navigation rail, then covers icons in
controls, icon libraries, named icons, right-to-left pages and headless
styling. The default theme guide links to it from its icons section.

## Compatibility and release impact

Additive, with minor Changesets for `@ghostvue/vue` and `@ghostvue/themes`. No
existing component, token or hook changes. `path`, `viewBox`, `filled`, the slot,
the naming rule and the styling hooks become public contract.

[ADR 0013](../adr/0013-icon-strategy.md) gets an amendment that records why a
component for consumer-supplied artwork fits its decision.

## Open architectural questions

None.

## Sizes, spinning and icon libraries {#icon-0-9-0-review}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-26 for `0.9.0`**, as written in
> [PR #1210](https://github.com/zprue743/ghostvue/pull/1210): add nothing to `GhostIcon` and answer the three requests in the documentation.

| Request                                  | What works today                                                                                                                                                                                      |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sizes                                    | The icon follows the text around it. `font-size` on the icon, or `--ghost-action-icon-size` on a parent, changes it. A `size` prop would work against the button, badge or input that sizes its icon. |
| Spinning                                 | An icon that spins says "busy", which is [`GhostSpinner`](/specs/spinner) with its name and its reduced motion, or `loading` on `GhostButton`.                                                        |
| Lucide, Iconify or an app's own icon set | The default slot takes the library's component. The app imports the icons it uses, so none are bundled that it does not. An adapter would add a dependency and nothing else.                          |

The [icon strategy](../adr/0013-icon-strategy.md) already rejects names and
adapters. Changing that would need a new decision there first.

The icon page gains one runnable example: the same icon in small and large text
and in a button, from path data and from a component in the slot, one named and
one decorative.

| Must hold                                                          | Would break it                | Evidence                                                                         |
| ------------------------------------------------------------------ | ----------------------------- | -------------------------------------------------------------------------------- |
| An app that uses `GhostIcon` bundles no icon it did not import     | An adapter pulls in a catalog | The packed consumer check: no icon library in the dependencies of either package |
| A component in the slot is as large as path data in the same place | The library's fixed 24px wins | Browser test of both in text and in a button                                     |

## Approval {#approval}

zprue743 approved this specification on 2026-12-24, in a blanket approval of the
pull requests awaiting a maintainer. Recorded in
[PR #1016](https://github.com/zprue743/ghostvue/pull/1016).
