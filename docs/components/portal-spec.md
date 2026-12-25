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
unresolvedQuestions: []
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
- A selector that matches nothing at that first lookup (a typo, or a target
  rendered later in the same tree without `defer`) is a consumer error. The
  content stays inline and development builds log `GHOST123` with the
  selector. That selector is not looked up again, even if a matching element
  appears later; changing `to` looks the new value up. A changed `to` that
  matches nothing also keeps or moves the content inline and logs
  `GHOST123`.
- Several portals with the same target append in the order they move into it,
  and each move goes to the end of the target. A portal nested in another one
  moves after it, so it stacks above its container at an equal `z-index`. This
  holds when both mount in the same render, and when the container is disabled
  and enabled again or changes target: the nested content moves with it and
  then after it. Enabling a portal again after
  `disabled` also moves it to the end. Portals that become free to move in the
  same update move in setup order, whatever else changes in that update: a
  backdrop stays under its dialog when the app opens it in its mounted hook.
- A dialog keeps its portals while it is closed, so its root moves them to the
  end of the target each time it opens, backdrop first. The last dialog or
  drawer to open is on top, wherever it is declared. Internal: the portal gets
  a new `<Teleport>` while its slot renders nothing.

## State model

`GhostPortal` tracks a client-only `mounted` boolean initialized to `false` and set to `true` in `onMounted`, and the resolved target element. The target is resolved when Vue's `<Teleport>` would look it up: just before mount without `defer`, at mount with `defer`, and whenever `to` changes after mount. An element is used as is, `null` resolves to nothing, and a selector resolves through `document.querySelector`. Teleportation is disabled whenever `disabled` is `true`, `!mounted`, no target resolved, or the portal is nested in one that has not settled yet. A portal is settled while it is mounted and no move of its own or of a portal around it is pending; nested portals read this through an internal injection and move later in the same tick. The first move, and each move after the portal around it settles, renders synchronously from a post-flush callback ordered by component id, not with the regular render queue, which updates a portal early when its parent changes in the same flush. While disabled, the internal `<Teleport>` receives `to` when it is a selector and `'body'` otherwise, so it has a valid target prop. While enabled it receives the resolved element. The two always differ, so every enable is a target change that appends to the end of the target and never uses a target `<Teleport>` failed to resolve.

## Accessibility contract

`GhostPortal` renders no wrapper element and adds no ARIA roles or attributes of its own. Overlay components using `GhostPortal` preserve Vue-tree `provide`/`inject` context for focus-scope ancestry (`useFocusScope`) and layer ordering (`useDismissableLayer`), while owning their own dialog/popover/tooltip roles and labels.

Teleporting changes DOM order. Teleported content is read by assistive technology and reached by `Tab` at the target's position (by default the end of `<body>`), not where it is declared. `GhostPortal` handles no keys and does not move, trap, or restore focus. A consumer who uses it directly owns what the overlay components otherwise provide: moving focus into the content and back to the trigger, and any `aria-controls`, `aria-describedby`, or `aria-labelledby` relationship between the trigger and the content. ID references keep working across the move because the content stays in the same document.

## Rendering and customization

Renders only `<Teleport :to="teleportTarget" :disabled="!destination" :defer="defer"><slot /></Teleport>` with no extra wrapper elements; Vue leaves its `teleport start` / `teleport end` comment anchors at the declaring position. Consumers customize destination and inline fallback via `to`, `disabled`, and `defer`. There are no styling hooks: no class, `data-part`, or `data-state`.

## Environment behavior

During SSR and initial client hydration (`mounted === false`), teleportation is disabled so content renders inline without touching `document` or requiring `ssrContext.teleports`. After client mount, `<Teleport>` moves the slot content to `to` unless `disabled` is `true` or `to == null`. The move relocates the existing DOM nodes; component state inside the slot is kept. Server HTML therefore shows the content at the declaring position, and it leaves that position one update after mount. A selector target must exist when the portal first renders on the client, or `defer` must be set; see the target rules under [Public API](#public-api).

## Performance

Constant-time wrapper around Vue `<Teleport>` with a few shallow refs and computeds, two watchers, one post-flush effect, and two injections.

## Composition

Shared overlay primitive in `@ghostvue/vue` composed by `GhostDialog`, `GhostPopover`, `GhostTooltip`, `GhostHoverCard`, and related overlay components.

## Test plan

Covered by `packages/vue/src/GhostPortal.test.ts` and `packages/vue/src/overlay-ssr.test.ts` for SSR inline rendering without `document` queries, default `body` teleportation after mount, `disabled` / `to={null}` inline rendering, `defer`, and unmount cleanup.

`GhostPortal.test.ts` also covers a selector target that matches nothing (with and without `defer`), a target rendered later without `defer`, a `to` change to and from an unresolved selector, and re-enabling after the first selector failed: each keeps the content inline without throwing and logs `GHOST123` once. It covers the order of a portal nested in one that mounts in the same render (selector and element targets), in one that is disabled and enabled again, and in one that changes target with it, plus the move to the end on re-enable; `tests/e2e/board-recipe.spec.ts` and `tests/e2e/scheduler-recipe.spec.ts` check that a list and a calendar opened from a themed dialog are above it. The registered `portal/activity-tray` example runs in the shared example accessibility and visual suites, and `tests/e2e/portal.spec.ts` checks it moves its notice into the tray and back inline with `disabled`. The overlay components' browser suites exercise `GhostPortal` through `portal` / `portalTo`.

## Documentation plan

Documented in [ADR 0011](../adr/0011-overlay-primitives.md), [the roadmap](../roadmap.md), and the generated manifest `packages/vue/manifests/ghost-portal.manifest.json`.

The usage page [`docs/components/portal.md`](./portal.md) covers the default `body` target, a custom target with `defer`, element targets, the unresolved-target warning, `disabled` for inline rendering, the SSR behavior, and the focus and reading-order responsibilities above. Its executable example is `examples/portal/activity-tray.vue`.

## Compatibility and release impact

Shipped in `@ghostvue/vue` under PR #59; no breaking changes. The public contract comprises `to` / `disabled` / `defer` and their defaults, the `default` slot, inline rendering during SSR and hydration, and the absence of a wrapper element. Changing the default target, adding a wrapper element, or teleporting during SSR requires compatibility review. `defer` relies on Vue 3.5, the minimum version `@ghostvue/vue` already requires.

## Open architectural questions

None.
