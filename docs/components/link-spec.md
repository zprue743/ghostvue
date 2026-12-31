---
schemaVersion: 1.0.0
component: GhostLink
components:
  - GhostLink
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved the specification on 2026-12-17, together with the rest of the disclosure and navigation family, after an independent spec-versus-shipped review of the reconciled text whose recommended changes were all applied; recorded in PR #890: https://github.com/zprue743/ghostvue/pull/890. Non-blocking unresolved questions stay open. On 2026-12-25 zprue743 approved the provider link resolver amendment, recorded with its implementation. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-link.manifest.json
  - packages/themes/manifests/ghost-link.manifest.json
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

# GhostLink specification

**Status:** Approved on 2026-12-17 by @zprue743 with the rest of the disclosure and navigation family, after an independent review of the reconciliation (2026-12-15) whose recommended changes were all applied; recorded in [PR #890](https://github.com/zprue743/ghostvue/pull/890).

> **Amendment (approved 2026-12-25):** links without `as` can use the router
> through a [config provider](/specs/config-provider#links). See
> [Provider link resolver](#provider-link-resolver).

## Purpose and user problems

`GhostLink` is the inline navigation primitive for in-app routes, outbound URLs,
and mixed content (help text, tables, empty states). It preserves native link
semantics on a real anchor (or router-provided anchor) while standardizing
external indicators, `target="_blank"` safety (`rel` augmentation), and disabled
behavior that remains valid for assistive technology.

## Non-goals

- Button, toggle, and menu-item behavior. Use `GhostButton` or action surfaces
  when the control does not navigate.
- Fetching, validating, or rewriting URLs. The consumer owns `href`, `to`, and
  routing configuration, also when a provider's `resolveLink` returns them.
- Importing or requiring `vue-router`, Nuxt, or any router package. Router
  integration is compositional only (`as` + fallthrough props).
- Visited-link styling policy beyond themed defaults. Consumers may override
  with CSS; headless output does not track visit state.
- Download attribute orchestration, prefetch, or analytics. Pass native
  attributes through fallthrough when needed.
- `useControllableState` and `useGhostId`. There is no model and ids are
  consumer-owned native attributes.

## Public API

### Props and configuration

Headless `@ghostvue/vue` `GhostLink` / `useGhostLink`:

| Prop          | Type               | Default              | Contract                                                                                                                                                                                                                                                                                            |
| ------------- | ------------------ | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `as`          | `'a' \| Component` | `undefined`          | Root tag or component (for example `RouterLink` / `NuxtLink`). Unset renders a native `<a>`, or what the [provider link resolver](#provider-link-resolver) returns. `as="a"` always renders a native anchor and skips the resolver. Headless output must stay valid HTML for every supported value. |
| `disabled`    | `boolean`          | `false`              | Removes navigation: no `href` on native anchors, `aria-disabled="true"`, `tabindex="-1"` (a consumer `tabindex` is overridden), and activation is cancelled in the capture phase. Also hides the external indicator and the new-tab hint.                                                           |
| `external`    | `boolean`          | `false`              | Shows the external-link indicator for same-tab outbound navigation. `target="_blank"` implies an external indicator even when `external` is false.                                                                                                                                                  |
| `newTabLabel` | `string`           | `'Opens in new tab'` | Visually hidden text appended when `target` is `_blank` so the accessible name includes new-tab intent. Rendered after the content as ` (<newTabLabel>)`, for example "Docs (Opens in new tab)". English by default; a translated app passes its own.                                               |

Native anchor attributes (`href`, `target`, `rel`, `download`, `hreflang`,
`referrerpolicy`, `type`, `ping`, accessible name, and event listeners) are
included in the public type and fall through to the root host, and a consumer
`class` is merged with `ghost-link`. Two attributes are component-owned:

- `href` is applied only when the host is a native `<a>` and the link is
  enabled. A component host (`as`) never receives `href`; pass the
  component's own destination prop (for example `to`), which falls through.
- `rel` is passed through, with `noopener` and `noreferrer` added when
  `target="_blank"`; other tokens the consumer set are kept. This applies to
  native and component hosts.

Named ESM exports: `GhostLink`, `useGhostLink`, and the types `GhostLinkProps`,
`GhostLinkElement`, `GhostLinkExposed`, `UseGhostLinkOptions`, and
`GhostLinkRootProps`. The helpers `resolveGhostLinkHtmlElement` and
`mergeLinkRel` are internal since 0.12.0.
`useGhostLink({ as, disabled, external, href, target, rel })` returns
`isDisabled`, `isNativeAnchor`, `isComponentHost`, `showExternalIndicator`,
`showNewTabHint`, and `rootProps` (the attributes to bind on a custom host);
`newTabLabel` and the indicator markup stay with the component.

The default slot carries the visible link text. An optional `externalIndicator`
slot replaces the default decorative icon (the slot wrapper stays
`aria-hidden="true"`). A `new-tab-hint` slot is not offered: `newTabLabel` and
`GhostVisuallyHidden` keep the accessible name stable.

Themed `@ghostvue/themes` `GhostLink` wraps the unstyled component and adds
visual props. Same behavioral props; these exist only on the themed wrapper:

| Prop         | Type                                                                | Default                | Contract                                                                                                              |
| ------------ | ------------------------------------------------------------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `appearance` | `'link' \| 'button'`                                                | `'link'`               | Selects inline link styling (`'link'`) or the `GhostButton` visual recipe (`'button'`).                               |
| `variant`    | `'inline' \| 'subtle' \| 'solid' \| 'soft' \| 'outline' \| 'ghost'` | `'inline'` / `'solid'` | `'inline'` \| `'subtle'` when `appearance="link"`; `'solid'` \| `'soft'` \| `'outline'` \| `'ghost'` when `'button'`. |
| `tone`       | `'accent' \| 'neutral' \| 'danger'`                                 | `'accent'`             | Semantic color intent. `'danger'` applies when `appearance="button"`.                                                 |
| `size`       | `'sm' \| 'md' \| 'lg'`                                              | `'md'`                 | Control size matching `GhostButton` when `appearance="button"`.                                                       |

The themed wrapper sets matching `data-appearance`, `data-variant`, `data-tone`,
and `data-size` attributes on the inner host. Defaults omit the attribute so CSS
treats a missing hook as the default (`link` / `inline` (or `solid` when
`appearance="button"`) / `accent` / `md`). `data-size` is rendered only with
`appearance="button"`; `size` has no effect on an inline link. The wrapper
does not validate combinations: a `variant` or `tone` outside the set for the
current `appearance` is passed through as its `data-*` value and matches no
recipe. It wraps the host in a `<span class="ghost-themed-scope">`
(`display: contents`) like other themed primitives; consumer attributes and
`class` land on the inner host. It forwards both slots and the exposed
members.

`tone` stays `accent`, `neutral`, or `danger`; there is no `success`,
`warning`, or `info` tone. With `appearance="button"`, `GhostLink` uses the
`GhostButton` recipe and tone set, and Button tones name the intent of an
action, not a state. Inline links rely on their color and underline to read as
links, so a status color would make a link look like status text. Status tones
belong to components that report state:
[`GhostBadge`](/specs/badge#props-and-configuration),
[`GhostInlineAlert`](/specs/inline-alert#status-tone-amendment), and
[`GhostProgress`](/specs/progress#status-tone-amendment).

> **API decision (#340):** Button-styled navigation links live on themed
> `GhostLink` via `appearance="button"` rather than adding `as` / `href` to
> `GhostButton`. Keeping navigation on `GhostLink` preserves real `<a>` /
> router-link semantics, `disabled` `href` removal, capture-phase `click` and
> `auxclick` cancellation, `target="_blank"` `rel` safety, and `GhostButton`'s
> invariant that its root is always a native `<button>`.

### Provider link resolver {#provider-link-resolver}

`GhostLink` calls the `resolveLink(href)` of the nearest
[config provider](/specs/config-provider#links) that sets it, only when all of
these hold:

- `as` is not set;
- `href` is a non-empty string;
- the link is not `disabled` and not `external`;
- it has no `download` attribute;
- `target` is unset or `_self`.

| The resolver returns          | The link renders                                                                                         |
| ----------------------------- | -------------------------------------------------------------------------------------------------------- |
| `undefined`                   | The native anchor with its own `href`.                                                                   |
| `{ as: Component, ...props }` | That component with those props. It never receives the link's `href`, as for a component passed to `as`. |
| `{ as: 'a', href, ...props }` | A native anchor with the returned `href`. Without a returned `href`, the link's own is kept.             |

Attributes on the link win over returned props with the same name, except
`href`. An attribute that is `undefined` is not set. `class`, `style` and
listeners are merged. A returned `target` or `rel` follows the same rules as the
link's own, so `target="_blank"` still gets a safe `rel`, the external
indicator and the new-tab hint.

A disabled link is not resolved, so it is a native anchor without `href`. This
is stricter than `as` with a router link, which keeps the `href` the router
renders. Changing `disabled` on a resolved link replaces its element, so a link
that is disabled while it has focus loses it. An application that must keep
focus passes `as` itself.

`useGhostLink` does not read the provider. Other parts that render a link, such
as breadcrumbs, do not use the resolver unless their own contract says so.

### v-model contracts

There is no model.

### Events, callbacks, slots, and exposed methods

No component-specific events. Native listeners attach to the root host. Disabled
links cancel `click` and `auxclick` in the capture phase before consumer
handlers run.

Slots:

- `default` — visible link content (required for an accessible name unless
  `aria-label` / `aria-labelledby` is provided).
- `externalIndicator` — decorative icon markup inside `data-part="external-icon"`.

A component template ref exposes:

- `element: HTMLElement | null`
- `focus(options?: FocusOptions): void`
- `blur(): void`

`element` resolves through `resolveGhostLinkHtmlElement` so themed wrappers and
`as` components that expose `.element` resolve to the navigable host. Methods are
no-ops before mount and after unmount. `focus()` is also a no-op while
disabled; `blur()` still works while disabled.

## State model

States are `enabled` and `disabled`. `data-state="disabled"` reflects the
disabled prop. There is no loading state.

### Loading, empty, disabled, read-only, and error states

Disabled removes `href` on native `<a>` hosts (even when `href` is present in
fallthrough), sets `aria-disabled="true"`, `tabindex="-1"`, and `data-state="disabled"`.
The control is not in sequential focus order and cannot activate. `target`
and `rel` stay on the host. The external indicator and the new-tab hint are
not rendered while disabled, whatever `external` and `target` say. For component
hosts, `disabled: true` is also passed to the component (as a prop when it
declares one, otherwise as an attribute); `aria-disabled`, `tabindex="-1"`,
and capture-phase `click` / `auxclick` cancellation still apply. A component
host that renders its own `href` (a router link) keeps it, so the browser's
own link commands, such as the context menu's "open in new tab", still work
on a disabled router link.

### Async behavior

None. Navigation side effects belong to the router or the browser.

## Consumer data

No consumer data is accepted or mutated.

## Accessibility contract

### Semantics and relationships

The default host is a native `<a>` with a real `href` when enabled. Text content
normally provides the accessible name. When `target="_blank"`, visually hidden
text (`newTabLabel`) is included so assistive technology hears new-tab intent.
The decorative external icon is `aria-hidden="true"`.

`as` may be a framework link component that ultimately renders an anchor.
`GhostLink` does not change router semantics; it only merges styling hooks and
disabled/external behavior onto the provided host.

### Keyboard interaction

Native link keys apply on enabled hosts (`Tab` to focus, `Enter` to activate).
Disabled hosts are removed from tab order and ignore activation. An enabled
native `<a>` with no `href` is not focusable, as in HTML; `GhostLink` does not
add a `tabindex` or `role` to it.

### Focus behavior

Enabled links participate in normal tab order. Disabled links use `tabindex="-1"`,
and the exposed `focus()` is a no-op while disabled. A consumer can still focus
the element directly (for example `element.focus()`); that does not restore
navigation, because a disabled native anchor has no `href`.

Themed focus uses the shared focus-ring tokens (`--ghost-focus-ring-*`) on
`:focus-visible`, matching `GhostButton`.

### Assistive technology expectations

Screen readers announce the link name plus the new-tab hint when
`target="_blank"`. The external icon is supplementary and hidden from the
accessibility tree.

## Rendering and customization

Headless roots use `class="ghost-link"`, `data-part="root"`, optional
`data-state="disabled"`, and `data-part="external-icon"` for the indicator.
The new-tab hint is a `GhostVisuallyHidden` span (`class="ghost-visually-hidden"`)
after the indicator.
Consumers customize through fallthrough attributes, slots, and CSS hooks — not
through internal DOM guarantees beyond those parts.

## Environment behavior

### SSR and hydration

Markup is deterministic: disabled state, `rel` augmentation, external indicator,
and new-tab hint render the same on server and client. A hydration test covers
`target="_blank"`, and a server-render test covers disabled plus
`target="_blank"`, because both affect attributes and supplementary content.

### Mobile and touch

Native link touch behavior applies. Themed styles do not shrink below readable
text size; consumers own minimum target size when links sit in toolbars.

## Performance

No internal observers or layout reads.

## Composition

Reuses `GhostVisuallyHidden` for the new-tab hint and
`resolveGhostLinkHtmlElement` (same resolution strategy as overlay triggers).
Does not compose `GhostButton`.

## Test plan

- `useGhostLink` unit tests: `rel` merge, disabled `href` removal, indicator
  flags, tabindex.
- `GhostLink` Vue tests: native attrs, disabled activation, `_blank` hint,
  `as` component smoke, expose/focus, SSR string render.
- Provider link resolver: a table over every condition, attribute order, merged
  listeners, `disabled` changes and hydration with the real Vue Router, for the
  headless and the themed link (`packages/themes/src/ghost-link-resolver.test.ts`).
- Themed wrapper tests: `data-*` hooks and expose forwarding
  (`tests/integration/ghost-link-themed.test.ts`).
- Theme CSS token test (no hard-coded colors;
  `tests/integration/ghost-link-theme-css.test.ts`).
- SSR hydration integration test with `expectSsrHydration` for an enabled
  `target="_blank"` link (`tests/integration/ghost-link-ssr.test.ts`).
- Playwright: keyboard focus, disabled behavior, axe on examples.
  `ghost-link-keyboard.spec.ts` presses `Tab` and `Enter` on enabled and
  disabled links; the manifest maps both keys to it.
- Visual baselines for registered `link/*` examples via `pnpm test:visual:docker`.
- Type: props and fallthrough are checked through `pnpm typecheck` and the
  typed examples. There is no dedicated consumer type fixture for the link
  yet.

## Documentation plan

Publish `docs/components/link.md` with API reference, headless and themed
examples, external/disabled guidance, and `as` router composition. Register
examples in `examples/registry.ts` and the docs sidebar.

## Compatibility and release impact

New public API in `@ghostvue/vue` and `@ghostvue/themes`. Minor Changeset for
both packages.

## Open architectural questions

None. Styling-hooks vocabulary beyond `data-part` / `data-state` is a
library-wide decision; this component does not decide it.
