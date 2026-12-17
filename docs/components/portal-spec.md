---
schemaVersion: 1.0.0
component: GhostPortal
components:
  - GhostPortal
packages:
  - '@ghostvue/vue'
specStatus: approved
approval:
  evidence: 'zprue743 approved the specification on 2026-12-17, together with the rest of the display components family, after an independent spec-versus-shipped review of the reconciled text whose recommended changes were all applied; recorded in PR #890: https://github.com/zprue743/ghostvue/pull/890. Non-blocking unresolved questions stay open. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-portal.manifest.json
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
    applicable: false
    reason: 'GhostPortal only teleports slot children and does not accept consumer data collections.'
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
unresolvedQuestions:
  - question: 'A selector target that is not in the document when GhostPortal first renders (a typo, or an element rendered later in the same tree without defer) is resolved once to null; the post-mount switch from inline to teleported then throws "Cannot read properties of null (reading insertBefore)" in the component update. Plain Vue Teleport only warns. Should GhostPortal keep the content inline and warn in development instead? Fix before promoting GhostPortal to beta.'
    blocking: false
    reviewer: zprue743
---

# GhostPortal specification

**Status:** Approved on 2026-12-17 by @zprue743 with the rest of the display components family, after an independent review of the reconciliation (2026-12-15) whose recommended changes were all applied; recorded in [PR #890](https://github.com/zprue743/ghostvue/pull/890). The `GhostPortal` public contract was accepted in
[ADR 0011](../adr/0011-overlay-primitives.md).

## Purpose and user problems

`GhostPortal` is a thin, SSR-safe wrapper around Vue `<Teleport>` for rendering overlay content outside the parent DOM hierarchy so floating panels, dialogs, and tooltips escape ancestor `overflow`, `transform`, and stacking-context clipping.

## Non-goals

- Does not manage focus trapping, dismiss layers, or positioning; those belong to `useFocusScope`, `useDismissableLayer`, and `useFloating`.
- Does not ship themed styling or wrapper DOM elements around the default slot.

## Public API

The generated contract is `packages/vue/manifests/ghost-portal.manifest.json`.
`GhostPortal` exists only in `@ghostvue/vue`; there is no themed wrapper.

| Prop       | Type                        | Default  | Contract                                                                                                                                                                        |
| ---------- | --------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `to`       | `string \| Element \| null` | `'body'` | Teleport target: a CSS selector or an element. `null` keeps the content inline, which lets a consumer pass an element ref that is not set yet. `undefined` selects the default. |
| `disabled` | `boolean`                   | `false`  | Renders the slot inline at the declaring position instead of teleporting. Reactive: toggling it moves the same DOM nodes between the target and the inline position.            |
| `defer`    | `boolean`                   | `false`  | Passed to `<Teleport defer>`: the target lookup waits until the current render has been mounted, so a target rendered later in the same tree resolves.                          |

```ts
type GhostPortalTarget = string | Element | null
```

Named ESM exports: `GhostPortal` and the types `GhostPortalProps` and
`GhostPortalTarget`. There is no `useGhostPortal` composable, no model, no
events, and no exposed members. The single `default` slot is the content to
teleport. `GhostPortal` renders no element, so attributes do not fall through
to anything; put `class`, `id`, and ARIA attributes on the slotted content.

Target rules:

- A selector target must already be in the document when `GhostPortal` first
  renders, because Vue resolves it once at that point, before teleporting is
  enabled. `'body'` always qualifies. For a target rendered later in the same
  tree, set `defer`. An element passed as `to` can arrive later: the content
  stays inline while `to` is `null` and moves when it becomes an element.
- Changing `to` moves the content to the new target.
- A selector that matches nothing at that first lookup is a consumer error.
  The intended behavior is to keep the content inline and warn in
  development. The shipped component instead throws from the update that
  follows mount. This is recorded as a non-blocking question in the
  frontmatter.
- Several portals with the same target append in mount order.

## State model

`GhostPortal` tracks a single client-only `mounted` boolean initialized to `false` and set to `true` in `onMounted`. Teleportation is disabled whenever `disabled` is `true`, `!mounted`, or `to == null` (falling back to `'body'` as the internal `<Teleport>` target when `to` is nullish so `<Teleport>` receives a valid target prop while remaining disabled).

## Accessibility contract

`GhostPortal` renders no wrapper element and adds no ARIA roles or attributes of its own. Overlay components using `GhostPortal` preserve Vue-tree `provide`/`inject` context for focus-scope ancestry (`useFocusScope`) and layer ordering (`useDismissableLayer`), while owning their own dialog/popover/tooltip roles and labels.

Teleporting changes DOM order. Teleported content is read by assistive technology and reached by `Tab` at the target's position (by default the end of `<body>`), not where it is declared. `GhostPortal` handles no keys and does not move, trap, or restore focus. A consumer who uses it directly owns what the overlay components otherwise provide: moving focus into the content and back to the trigger, and any `aria-controls`, `aria-describedby`, or `aria-labelledby` relationship between the trigger and the content. ID references keep working across the move because the content stays in the same document.

## Rendering and customization

Renders only `<Teleport :to="teleportTarget" :disabled="teleportDisabled" :defer="defer"><slot /></Teleport>` with no extra wrapper elements; Vue leaves its `teleport start` / `teleport end` comment anchors at the declaring position. Consumers customize destination and inline fallback via `to`, `disabled`, and `defer`. There are no styling hooks: no class, `data-part`, or `data-state`.

## Environment behavior

During SSR and initial client hydration (`mounted === false`), teleportation is disabled so content renders inline without touching `document` or requiring `ssrContext.teleports`. After client mount, `<Teleport>` moves the slot content to `to` unless `disabled` is `true` or `to == null`. The move relocates the existing DOM nodes; component state inside the slot is kept. Server HTML therefore shows the content at the declaring position, and it leaves that position one update after mount. A selector target must exist when the portal first renders on the client, or `defer` must be set; see the target rules under [Public API](#public-api).

## Performance

Constant-time wrapper around Vue `<Teleport>` with a single `shallowRef(false)` and two computed booleans.

## Composition

Shared overlay primitive in `@ghostvue/vue` composed by `GhostDialog`, `GhostPopover`, `GhostTooltip`, `GhostHoverCard`, and related overlay components.

## Test plan

Covered by `packages/vue/src/GhostPortal.test.ts` and `packages/vue/src/overlay-ssr.test.ts` for SSR inline rendering without `document` queries, default `body` teleportation after mount, `disabled` / `to={null}` inline rendering, `defer`, and unmount cleanup.

Not covered yet: a selector target that matches nothing, and a selector target that is rendered later without `defer`. Both need a test when the open question in the frontmatter is resolved. There is no browser test for `GhostPortal` on its own; the overlay components' browser suites exercise it through `portal` / `portalTo`.

## Documentation plan

Documented in [ADR 0011](../adr/0011-overlay-primitives.md), [the roadmap](../roadmap.md), and the generated manifest `packages/vue/manifests/ghost-portal.manifest.json`.

There is no usage page (`docs/components/portal.md`) and no executable example yet. Both are required before `GhostPortal` can be promoted to `beta`; they do not affect this specification. The usage page should cover the default `body` target, a custom target with `defer`, `disabled` for inline rendering, the SSR behavior, and the focus and reading-order responsibilities above.

## Compatibility and release impact

Shipped in `@ghostvue/vue` under PR #59; no breaking changes. The public contract comprises `to` / `disabled` / `defer` and their defaults, the `default` slot, inline rendering during SSR and hydration, and the absence of a wrapper element. Changing the default target, adding a wrapper element, or teleporting during SSR requires compatibility review. `defer` relies on Vue 3.5, the minimum version `@ghostvue/vue` already requires.

## Open architectural questions

- **Unresolved selector target.** Non-blocking for this specification, recorded in the frontmatter, and to be fixed before `GhostPortal` is promoted to `beta`. Options: keep the content inline and warn in development (recommended; it matches the `to == null` fallback), or adopt Vue's behavior and render nothing with a warning. Either removes the thrown error.
