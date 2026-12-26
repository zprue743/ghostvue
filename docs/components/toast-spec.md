---
schemaVersion: 1.0.0
component: GhostToastProvider
components:
  - GhostToastProvider
  - GhostToastViewport
  - GhostToast
  - GhostToastTitle
  - GhostToastDescription
  - GhostToastAction
  - GhostToastClose
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: '@zprue743 approved resolved decisions in chat on 2026-11-22; recorded in PR #270. The status tone amendment was approved on 2026-12-24 under the 0.8.0 pull request decisions that zprue743 delegated, with the proposed option for both review questions, recorded in PR #996: https://github.com/zprue743/ghostvue/pull/996.'
manifests:
  - packages/vue/manifests/ghost-toast-provider.manifest.json
  - packages/vue/manifests/ghost-toast-viewport.manifest.json
  - packages/vue/manifests/ghost-toast.manifest.json
  - packages/vue/manifests/ghost-toast-title.manifest.json
  - packages/vue/manifests/ghost-toast-description.manifest.json
  - packages/vue/manifests/ghost-toast-action.manifest.json
  - packages/vue/manifests/ghost-toast-close.manifest.json
  - packages/themes/manifests/ghost-toast.manifest.json
  - packages/themes/manifests/ghost-toast-viewport.manifest.json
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

# GhostToast specification

**Status:** Approved for [GHO-33](https://linear.app/ghost-vue/issue/GHO-33).
Implementation PRs must match this spec.

**Approved direction (@zprue743, 2026-11-17, option A):** provider-scoped state through
`useGhostToast` (canonical `useGhost*` naming); no module-global SSR queue; at
most three toasts visible with FIFO overflow; ordinary announcements polite;
assertive live output only for an explicitly urgent message; never steal focus;
informational toasts auto-dismiss after eight seconds by default; errors and
toasts with actions persist until dismissed; pause auto-dismiss timers on
pointer hover, focus within the toast, and hidden page visibility; announce
queued items only when they enter the visible set (not while waiting in the
overflow queue).

**Related:** [ADR 0012](../adr/0012-modal-overlays.md) (`[data-ghost-live]` must
remain interactive during modal background inert),
[`GhostInlineAlert` specification](/specs/inline-alert) (inline vs global
feedback boundary), [accessibility standard](../standards/accessibility.md).

> **Amendment (approved 2026-12-24, implemented for 0.8.0):** the themed
> `GhostToast` `tone` gains `success` and `warning`, painted from the existing
> `--ghost-status-*` tokens as on `GhostInlineAlert`. Tone stays visual only:
> `type` still decides persistence and `urgency` still decides the live
> region. The headless API does not change. See the
> [Status tone amendment](#toast-status-tone-amendment).

> **Amendment (approved 2026-12-25, implemented):** success and warning
> types, timed action toasts, stack placement, a portal target, swipe to dismiss
> and exit motion. See [Timing, placement and dismissal](#toast-behavior-amendment).
> Where the text above it differs, the amendment applies.

## Purpose and user problems

`GhostToast` gives applications transient, non-blocking global feedback:
operation results, background job completion, and recoverable errors that should
not demand a modal. Sighted users read a small stack of notifications, usually
near a viewport edge. Assistive technology hears concise announcements when each
notification becomes visible, without focus moving to the toast stack.

The headless API centers on a **provider-scoped** imperative surface
(`useGhostToast`) so any descendant can publish feedback, while
`GhostToastViewport` owns the notification **region**, the visible stack, timers,
and twin screen-reader announcers (polite and assertive). State never lives in a
module-global queue, so
SSR and multi-provider trees stay isolated.

## Non-goals

- Inline contextual feedback next to related content (`GhostInlineAlert`).
- Modal or alert-dialog interruption (`GhostDialog`, `GhostAlertDialog`).
- Rich two-way chat, inbox, or notification center UX (history, grouping, read
  state, pagination).
- Swipe-to-dismiss gestures in v1 (pointer dismiss uses an explicit close
  control). An opt-in is [approved](#toast-swipe).
- Replacing page-level `aria-live` regions owned by other widgets (for example
  `GhostFileUpload` batch announcers).
- A parallel styling-hooks vocabulary beyond ADR 0004 (`data-part`, class,
  omitted-default `data-*` visual hooks).

## Public API

### Parts and exports

Headless exports from `@ghostvue/vue`:

| Export                         | Role                                                                                                                 |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `GhostToastProvider`           | Renderless `provide` / `inject` root; owns toast store, timers, and queue policy for one subtree.                    |
| `GhostToastViewport`           | Renders the notification region, visible toast stack, and twin screen-reader announcers. Typically one per provider. |
| `GhostToast`                   | Presentational root for one visible toast item (stable `data-ghost-toast` + part hooks).                             |
| `GhostToastTitle`              | Short heading / primary line for a toast.                                                                            |
| `GhostToastDescription`        | Supporting copy (optional).                                                                                          |
| `GhostToastAction`             | Optional action control (native `<button type="button">`).                                                           |
| `GhostToastClose`              | Optional dismiss control (native `<button type="button">`).                                                          |
| `useGhostToast`                | Imperative API: `toast`, `update`, `dismiss`, `dismissAll`, plus reactive read models.                               |
| `ghostToastProviderContextKey` | Advanced composition / testing.                                                                                      |

Types (representative; exact names follow manifest generation):

- `GhostToastProviderProps`
- `GhostToastViewportProps`
- `GhostToastData`, `GhostToastOptions`, `GhostToastUpdateOptions`
- `GhostToastId`, `GhostToastUrgency`, `GhostToastType`
- `UseGhostToastReturn`, `GhostToastProviderContext`

Named ESM exports only; no default export.

### `GhostToastProvider`

| Prop             | Type      | Default           | Contract                                                                                                                                                                                                                                                                                                                                  |
| ---------------- | --------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `duration`       | `number`  | `8000`            | Default auto-dismiss interval for toasts without an `action` that are not `type: 'error'`. Must be a finite number `>= 0` after validation; non-finite or negative values log a development warning and fall back to **8000**. `0` means persist for those toasts. It never applies to error and action toasts (see duration resolution). |
| `limit`          | `number`  | `3`               | Maximum concurrently **visible** toasts. Additional items wait in the FIFO overflow queue. Must be a finite integer `>= 1`.                                                                                                                                                                                                               |
| `label`          | `string`  | `'Notifications'` | Accessible name for the viewport region (`aria-label` on the viewport root).                                                                                                                                                                                                                                                              |
| `swipeToDismiss` | `boolean` | `false`           | A sideways swipe with touch or a pen dismisses a toast. See [Swipe to dismiss](#toast-swipe).                                                                                                                                                                                                                                             |

No emits, slots, or exposed methods on the provider itself. The default slot
renders children only (`provide` scope).

### `GhostToastViewport`

| Prop       | Type                 | Default  | Contract                                                                                                                                                                                                                                    |
| ---------- | -------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `as`       | `'div' \| 'section'` | `'div'`  | Host element for the stack. Use `section` when the region should be a landmark.                                                                                                                                                             |
| `portal`   | `boolean`            | `true`   | When `true`, teleports the viewport to `portalTo` and both announcers to `document.body` via `GhostPortal` so stacking context and `position: fixed` recipes stay predictable. When `false`, renders in place (SSR tests, embedded panels). |
| `portalTo` | `GhostPortalTarget`  | `'body'` | Mount target of the region while `portal` is on. See [Placement and target](#toast-placement).                                                                                                                                              |

Exposed template ref: `element: HTMLElement | null` (viewport host after mount).

The viewport renders:

1. A **visible stack** of up to `limit` toast roots (consumer template or
   default structure).
2. Two **screen-reader announcers** (`polite` and `assertive`; see
   Accessibility).

Stable attributes on the viewport host:

- `role="region"`
- Accessible name: provider `label` supplies default `aria-label` on the
  viewport host. Consumer fallthrough `aria-labelledby` on `GhostToastViewport`
  passes through to the region and **suppresses** that default `aria-label` (no
  separate viewport prop).
- `data-ghost-live=""` per ADR 0012
- `data-part="viewport"`
- class `ghost-toast-viewport`

### `useGhostToast(options?)`

`useGhostToast()` must run inside an active `GhostToastProvider`. When no
provider is present, development builds throw a descriptive error; production
behavior matches other Ghost providers (fail fast on call, not on import).

Optional `options` apply as defaults for `toast()` calls from that composable
instance (merged per call).

**Return value:**

| Member       | Type                                           | Contract                                                                                                         |
| ------------ | ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `toasts`     | `Readonly<Ref<readonly GhostToastRecord[]>>`   | Reactive list of **visible** toasts only, oldest-first order (index `0` is the front of the FIFO visible stack). |
| `toast`      | `(options: GhostToastOptions) => GhostToastId` | Create or replace by `id` (see Stable identity). Returns the toast id.                                           |
| `update`     | `(id, patch: GhostToastUpdateOptions) => void` | Merge updates into an existing toast in the store (visible or queued). No-op when id unknown.                    |
| `dismiss`    | `(id: GhostToastId) => void`                   | Remove toast from store; if visible, may promote the next queued item.                                           |
| `dismissAll` | `() => void`                                   | Clear visible and queued toasts; cancel all timers.                                                              |

`GhostToastUpdateOptions` extends the mutable fields of `GhostToastOptions` and
adds:

| Field            | Type      | Default | Contract                                                                                                                                          |
| ---------------- | --------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `announceUpdate` | `boolean` | `false` | When `true` and the toast is **visible**, re-announce merged `title` / `description` through the same polite or assertive announcer used on show. |

`GhostToastRecord` (read model for controlled rendering) includes at minimum:
`id`, resolved `type`, `urgency`, `title`, `description`, `duration`,
`remainingMs` (when auto-dismiss applies and not paused), `pauseReasons` (debug
/ advanced), and open/close lifecycle flags the viewport needs.

### Imperative options (`GhostToastOptions`)

| Field         | Type                                             | Default     | Contract                                                                                                                                                                                                                                                                                                                                                  |
| ------------- | ------------------------------------------------ | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`          | `string`                                         | generated   | Stable identity for `update` / `dismiss`. When omitted, the store assigns an auto id (see Stable identity). Callable from `toast()` outside `setup`; auto ids do not use `useGhostId` at call time.                                                                                                                                                       |
| `type`        | `'default' \| 'success' \| 'warning' \| 'error'` | `'default'` | Themed `tone` hooks only; not a separate ARIA role on the visible root. See [Status types](#toast-status-types). `type: 'error'` **always persists** until dismiss and ignores `duration`.                                                                                                                                                                |
| `urgency`     | `'default' \| 'urgent'`                          | `'default'` | `urgent` routes this toast's show announcement to the **assertive** live region. Visible stack layout is unchanged.                                                                                                                                                                                                                                       |
| `duration`    | `number \| null \| undefined`                    | `undefined` | Time on screen. Ignored on `type: 'error'` (development warning). A toast with an `action` times out only with a value passed together with the action or after it; see [Timed actions](#toast-timed-actions). `null` or `0` → persist. Positive finite number → milliseconds. Non-finite or negative → development warning, then treated as `undefined`. |
| `title`       | `string`                                         | —           | Primary message (required non-empty after trim for `toast()` to enqueue).                                                                                                                                                                                                                                                                                 |
| `description` | `string`                                         | `undefined` | Optional supporting text included in the active live region and visible UI.                                                                                                                                                                                                                                                                               |
| `action`      | `{ label: string; onClick: () => void }`         | `undefined` | When present, the toast **persists** until dismissed unless a `duration` is passed with the action or after it. `onClick` runs in user activation; the store does not auto-dismiss after action unless the handler calls `dismiss`.                                                                                                                       |
| `onDismiss`   | `() => void`                                     | `undefined` | Called once when the toast leaves the store (timer expiry, close button, programmatic `dismiss`, or provider disposal). Not called when `update` replaces content in place.                                                                                                                                                                               |

**Duration resolution:**

1. **`type: 'error'`** → **persist until dismiss**. The `duration` field is
   **ignored**. In development, log a warning when `duration` is not `undefined`
   on these toasts.
2. **`action` present** → **persist until dismiss**, unless a finite `duration`
   `> 0` was passed together with the action or after it. The provider's
   `duration` and one given to `useGhostToast()` never apply. See
   [Timed actions](#toast-timed-actions).
3. **Other toasts** (`0` and `null` always mean persist):
   - **Explicit `duration`** when not `undefined`: non-finite or negative
     (including `NaN`) → development warning, then treated as `undefined`;
     `null` or `0` → persist; finite `> 0` → that many milliseconds.
   - **Provider default:** non-finite or negative provider `duration` →
     development warning, then **8000**; provider `duration` `0` → persist;
     provider `duration` `> 0` → that interval.
   - No applicable rule → **8000** ms.

Examples: informational, no `duration` → 8000 ms. `type: 'error'` → persist even
with `duration: 5000` (warning in dev). Toast with `action` → persist; with
`action` and `duration: 10000` → 10000 ms. Informational
with `duration: 5000` → 5000 ms. Informational with `duration: -1` → warning,
then provider default (8000). Provider `duration: 0` and informational → persist.

### Stable identity

During provider setup (in `setup()` only), the store captures a `storeKey` from
`useGhostId('ghost-toast-store')`. **Generated** ids use the reserved form
`${storeKey}:auto:${n}` where `n` is a monotonically increasing per-provider
counter starting at `1`. Consumer **explicit** ids are accepted as-is but must
not use the `${storeKey}:auto:` prefix; in development, a collision or
prefix-masquerade attempt logs a warning and treats the call as an update to the
existing record.

- `toast({ id: 'save' })` when no record exists creates a new toast with that id.
- `toast({ id: 'save', ... })` when a record with the same id exists **updates**
  it in place (same queue position and visibility slot if already visible or
  queued).
- `update('save', patch)` merges fields without resetting visibility slot unless
  `patch` changes duration policy such that a running timer must be recomputed
  (see State model).
- Generated ids are unique within a provider; consumers should pass explicit ids
  when they need idempotent "latest save status" behavior.

### v-model contracts

There is no `v-model`. Visibility and copy are store-owned. Consumers may bind
UI to `toasts` from `useGhostToast()` for fully custom rendering (controlled
**presentation**, not controlled store ownership).

### Events, callbacks, slots, and exposed methods

`GhostToast*` part components follow the dialog/inline-alert pattern: named slots
where applicable, fallthrough attrs to the native host, `data-part` hooks, no
focus steal on insert.

`GhostToastClose` emits `click` after the store dismisses (default behavior:
dismiss parent toast id from context). `GhostToastAction` forwards click to the
`action.onClick` supplied at creation.

The viewport may expose a default slot scoped with `{ toasts }` or dedicated
`#toast="{ toast }"` iteration slot; exact slot names are fixed at
implementation time to match manifest records (minimum: render props for each
`GhostToastRecord`).

## State model

### Store layout

Each provider maintains one logical store:

```
all records (creation order) ──► fifo queue ──► visible window (max limit)
```

- **Creation order** is FIFO for overflow: when the visible window is full, new
  records append to the tail of the waiting queue.
- When a visible toast is dismissed or auto-expires, the next waiting record
  promotes to visible and triggers a **show** transition (including
  announcement and timer start).
- Dismissing a queued (not yet visible) toast removes it without promotion side
  effects beyond freeing a future slot.

No global module state. Two sibling providers in the same app are independent.

### Toast lifecycle (per record)

Valid states: `queued` → `visible` → `dismissed` (terminal). Updates may occur
in `queued` or `visible`.

Transitions:

| Event               | From                  | To                    | Notes                                                                 |
| ------------------- | --------------------- | --------------------- | --------------------------------------------------------------------- |
| `toast()` create    | —                     | `queued` or `visible` | Visible immediately when window has capacity; otherwise `queued`.     |
| Promotion           | `queued`              | `visible`             | On dismiss/expire of a visible peer.                                  |
| Auto-dismiss timer  | `visible`             | `dismissed`           | Only when duration policy applies and timer elapses without pause.    |
| `dismiss()` / close | `queued` or `visible` | `dismissed`           | Clears timers for that id.                                            |
| Provider dispose    | any                   | `dismissed`           | All records cleared; timers canceled; `onDismiss` invoked per record. |

### Auto-dismiss and pause (remaining-time accounting)

Each auto-dismiss toast keeps:

- `durationMs` — resolved policy duration.
- `remainingMs` — milliseconds left when the timer last started or resumed.
- `pauseReasons` — a set containing any of `'hover' | 'focus' | 'hidden'`.

Timer rules:

1. Start (or restart) the countdown only when the toast is `visible` and
   `remainingMs > 0`.
2. **Pause** when `pauseReasons` is non-empty: cancel the active timer; freeze
   `remainingMs` at the value when the pause began (computed from deadline minus
   `performance.now()` or `Date.now()` consistently within the implementation).
3. **Resume** when `pauseReasons` becomes empty: schedule `remainingMs` from
   now.
4. Overlapping reasons are ref-counted or set-based: hovering while focused
   keeps pause until **both** pointer leave and focus leave; hidden page adds a
   third reason that composes with the others (document `visibilityState ===
'hidden'`).
5. `update()` that changes duration policy recomputes `remainingMs` from the new
   policy (full duration for a lengthened timer; clamp to zero for shortened).
6. Promotion from `queued` to `visible` starts with full `durationMs` (queued
   time does not consume auto-dismiss budget).

Pointer hover pause attaches to the visible `GhostToast` root (`mouseenter` /
`mouseleave`). Focus pause uses `focusin` / `focusout` on the toast root with
`relatedTarget` checks so moving focus between action and close does not flap the
timer. Page visibility uses `document.visibilitychange`.

### Loading, empty, disabled, read-only, and error states

Not component-level enums beyond `type: 'error'` on records. The viewport renders
nothing when `toasts` is empty (region remains in the DOM for landmark stability).

### Async behavior

`toast()` and `update()` are synchronous store writes. `action.onClick` may be
async; the store does not await it. Race tests cover out-of-order `update` and
`dismiss` calls for the same id (last write wins; dismiss after update must not
resurrect).

## Consumer data

Toast **content** is consumer-owned strings and callbacks (`title`,
`description`, `action`, `onDismiss`). The store does not mutate consumer objects
after enqueue; `update` accepts fresh fields. No collections or keyed item
accessors.

## Accessibility contract

### Semantics and relationships

**Visible stack:** Each `GhostToast` root is a plain container (`div` by default)
with `data-ghost-toast=""` and `data-part="root"`. Meaning comes from text nodes
and controls (`GhostToastTitle`, `GhostToastDescription`, `GhostToastAction`,
`GhostToastClose`). The visible toast root does **not** use `role="alert"` or
`role="status"` (avoid duplicate announcements with the live regions).

**Notification region:** `GhostToastViewport` is `role="region"` with
`aria-label` from provider `label`. It groups the visible stack for sighted users
and landmark navigation. Individual toasts are not nested landmarks.

**Screen-reader announcers:** Two visually hidden siblings via
`useGhostVisuallyHidden` styles (same technique as `GhostFileUpload`). The
implementation does **not** flip one region between polite and assertive.

| Region    | `role`   | `aria-live` | `data-part`           |
| --------- | -------- | ----------- | --------------------- |
| Polite    | `status` | `polite`    | `announcer-polite`    |
| Assertive | `alert`  | (implicit)  | `announcer-assertive` |

The polite region uses `aria-atomic="true"`. The assertive region uses
`role="alert"` (implicit assertive live output) and must not also use
`role="status"`.

**Single-announcement behavior:** When a toast transitions to `visible`, exactly
one live region receives one atomic string built from `title` and `description`
(filtered, joined with space): the **assertive** region when `urgency: 'urgent'`,
otherwise the **polite** region. The implementation uses a monotonic `key` on the
active region's child (file-upload pattern) so identical consecutive text still
produces a new node and AT announces it. The inactive region is not updated for
that show. Queued toasts do not write to either region until promotion. Updating copy on a
**visible** toast re-announces only when `update(..., { announceUpdate: true })`
(default `false`).

**Urgency:** Only `urgency: 'urgent'` writes the show flush to
`announcer-assertive`. All other shows use `announcer-polite`. Ordinary
informational toasts must not use assertive output.

**Modal interaction:** Viewport host carries `data-ghost-live` so `useInertOthers`
leaves the stack interactive and readable during open modals (ADR 0012).

### Keyboard interaction

| Key                 | Context                                            | Behavior                                                                                                                                                                                                                             |
| ------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Tab` / `Shift+Tab` | Toast with action/close                            | Normal tab order through focusable controls only.                                                                                                                                                                                    |
| `Enter` / `Space`   | Focused action or close                            | Activates the focused button.                                                                                                                                                                                                        |
| `Escape`            | Focus within a toast (close and/or action present) | Dismisses **only that toast**; `stopPropagation()` so an open dialog behind is not closed. Focus returns to the element that was active before focus entered the toast region (same when `GhostToastClose` removes a focused toast). |

No roving tabindex across toasts: each toast's controls participate in document
tab order in stack order (oldest first) when focused from the tab key.

### Focus behavior

**Never steal focus:** Creating, updating, promoting, or auto-dismissing a toast
must not call `focus()` or move the active element. User-driven focus changes
come from activating `GhostToastAction` or `GhostToastClose`, from `Escape`
dismissing a focused toast (T5), and from **focus return** after dismiss: focus
restores to the element that was active before the user entered the toast
region.

Pointer hover and focus pause timers only; they do not transfer focus.

### Assistive technology expectations

When a toast becomes visible, AT users hear the live-region text once (polite or
assertive per urgency). Visible toast copy is available in the accessibility tree
in document order inside the notification region. Dismissal does not announce by
default. Error toasts persist until the user dismisses them, and so do action
toasts unless the app gives that toast a `duration`. Other toasts may auto-dismiss
without focus change.

## Rendering and customization

Headless customization uses:

- Imperative `toast()` / `toasts` for fully custom markup inside the viewport
  slot.
- Part components with `data-part` hooks: `viewport`, `announcer-polite`,
  `announcer-assertive`, `root`,
  `title`, `description`, `action`, `close`.
- class `ghost-toast`, `ghost-toast-viewport`, etc.
- `data-ghost-toast=""` on each toast root for queries and theme recipes.

Headless ships **no** enter/exit motion of its own. Themed `@ghostvue/themes`
`GhostToast` (same release train as headless — see [Resolved decisions](#resolved-decisions))
passes behavioral props through and adds `data-themed`, `data-variant`, and
`data-tone` consistent with `GhostInlineAlert` / `GhostEmptyState`. The themed
tones are `accent`, `neutral`, `danger`, `success`, and `warning`; the last two
come from the [Status tone amendment](#toast-status-tone-amendment). Themed stack
chrome adds enter and [exit](#toast-exit) animation via motion tokens, disabled
under `prefers-reduced-motion`. In-place `update()` / duplicate `id` merges keep the
toast root **key** stable so enter animation does not replay.

Default stack positioning (corner, gap, z-index) is theme-owned, not headless.

## Environment behavior

### SSR and hydration

- `GhostToastProvider` is renderless; no timers in `setup()` on server.
- `GhostToastViewport` renders deterministic shell markup: empty stack + empty
  polite and assertive announcers on server when no client-only records exist.
- **No module-global queue:** server render never reads client-created toasts;
  each request with SSR must mount its own provider (Nuxt layout pattern).
- Auto-dismiss, `visibilitychange`, and pointer listeners register in
  `onMounted` (or equivalent) and clean up on unmount / provider disposal.
- On the **client**, `toast()` before `GhostToastViewport` mounts queues records
  silently in the provider store and **flushes** when the viewport mounts (promote
  visible, start timers).
- During **SSR**, `toast()` is a **no-op** with a development warning (no shared
  queue or timers on the server).
- Timers start only after mount when the record becomes `visible`.

Hydration tests (`expectSsrHydration`) cover viewport + both announcer regions
with an empty stack.

### Mobile and touch

Close and action buttons use native `<button type="button">`; touch targets are
the consumer/theme responsibility (`GhostButton` in themed recipes). No swipe
dismiss in v1.

## Performance

Expected scale: at most three visible; the **waiting** overflow queue is
**unbounded** in v1 (reusing an `id` merges in place). Development builds log a
warning when more than **20** records are waiting. Store operations are `O(n)` in
queue length. One timer per visible auto-dismiss toast. Pause tracking is constant
time per toast.

Identity: toast ids are strings; no `WeakMap` required for content deduplication.

## Composition

Machine-readable contracts (`packages/vue/manifests/ghost-toast-*.manifest.json` and
`packages/themes/manifests/ghost-toast.manifest.json`) are created when
implementation starts; this proposed spec does not reference them until those
files exist.

| Primitive                                        | Use                                                                         |
| ------------------------------------------------ | --------------------------------------------------------------------------- |
| `GhostPortal`                                    | Optional body teleport for viewport (`portal=true`).                        |
| `useGhostId`                                     | Provider-scoped `storeKey` during provider `setup()` only (auto id prefix). |
| `useGhostVisuallyHidden` / `visuallyHiddenStyle` | Announcer hiding.                                                           |
| `GhostButton`                                    | Themed actions only (headless uses native buttons).                         |
| `onScopeDispose` / provider `onUnmounted`        | Timer and listener cleanup.                                                 |

Does not compose `useFocusScope`, `useDismissableLayer`, or overlay stacks.

## Test plan

### Unit tests (`useGhostToast` / provider store)

- **FIFO visibility:** With `limit: 3`, creating four toasts leaves three
  visible (oldest three) and one queued; dismissing one promotes the fourth.
- **Duration defaults:** Informational toast uses 8000 ms; `type: 'error'`
  always persists (`duration` ignored; dev warning when set); `action` persists
  without a `duration` of its own;
  informational `duration: null` / `0` persist; informational `duration: 5000` →
  5000 ms; informational negative/`NaN` `duration` → warning then provider default;
  provider `duration: 0` makes informational toasts persist.
- **Id generation:** `${storeKey}:auto:${n}` from imperative `toast()`; explicit
  id must not use the auto prefix; collision warning.
- **Timer pause overlap:** Fake timers with simultaneous hover + focus + hidden
  flags; `remainingMs` decreases only while all clears; no time lost to
  double-counting pause intervals.
- **Update/dismiss races:** `update` then `dismiss` on same id; `dismiss` during
  promotion; duplicate `toast({ id })` merges without duplicate visible slots.
- **Provider disposal:** Unmount provider clears store, cancels timers, calls
  `onDismiss` once each, removes document listeners.
- **SSR isolation:** Two providers in one test app do not share state; no import
  side effects on module globals.
- **T1 pre-mount / SSR:** SSR `toast()` is a no-op with dev warning; client
  `toast()` before viewport mount queues silently, then flushes on viewport mount
  (visible promotion and timers).
- **T2 `announceUpdate`:** Visible toast `update` without `announceUpdate` does
  not touch live regions; `announceUpdate: true` re-announces via the correct
  polite or assertive announcer.
- **T4 queue warning:** More than 20 waiting records logs a dev warning;
  unbounded queue still accepts new records.
- **T5 Escape:** `Escape` on a focused toast dismisses only that toast,
  `stopPropagation` leaves an open dialog behind; focus returns to the pre-toast
  element (same when Close removes a focused toast).

### Vue component tests

- Viewport region attributes: `role="region"`, `aria-label`, `data-ghost-live`.
- **T3 viewport naming:** Consumer `aria-labelledby` on the viewport suppresses
  default `aria-label` from provider `label`.
- Polite region keeps `role="status"` / `aria-live="polite"`; assertive region
  keeps `role="alert"`; urgent shows update `announcer-assertive` only, default
  shows update `announcer-polite` only.
- Keyed child on the active live region increments on each show.
- `GhostToastClose` dismisses without focusing itself on insert.
- Portal on/off rendering targets.

### Browser tests (Playwright)

- Create toast from nested route; no `document.activeElement` change on show.
- Tab reaches action/close inside stack; auto-dismiss does not run while hovered
  (pointer move fixture).
- `document.visibilityState` hidden pauses then resumes (Playwright page
  emulation).
- axe on viewport with zero and multiple toasts; with dialog open, toast remains
  operable (`data-ghost-live`).

### Accessibility and keyboard tests

- Documented keys on close/action (activation only); **T5** Escape path with
  dialog open behind the toast stack.
- Integration test: urgent show touches assertive `role="alert"` region only;
  default show touches polite `status` region only; assertive region never uses
  `role="status"`.
- Optional manual NVDA/VoiceOver scripts in manifest evidence when promoting to
  stable.

### Compile-time / type tests

- `packages/vue/type-tests/GhostToastConsumer.vue` exercises `useGhostToast`
  inference and `toast` option shapes.

### Regression fixtures

- Examples: `examples/toast/basic.vue`, `examples/toast/persist-error.vue`,
  `examples/toast/queue-overflow.vue` (registered when implemented).

## Documentation plan

- `docs/components/toast.md` with provider setup, imperative API, duration
  rules, urgency guidance, custom viewport slot, and modal + live region note.
- Cross-link from `inline-alert.md` and `roadmap.md`.
- Accessibility section: polite vs urgent, no focus steal, pause behavior,
  region labeling.
- Executable examples listed in manifest when implementation lands.

## Compatibility and release impact

Additive minor release for `@ghostvue/vue` and `@ghostvue/themes`. Headless and
themed stack ship in the **same release** as two stacked PRs (headless first).
New exports only; no breaking changes. Changeset required when packages publish.

## Resolved decisions

1. **T1 — Pre-mount `toast()`:** Client queues silently and flushes on viewport
   mount; SSR calls are no-ops with a dev warning (no shared queue/timers on the
   server). **Reason:** Keeps SSR safe without module-global state. _Approved by
   @zprue743, Nov 22, 2026._
2. **T2 — `announceUpdate`:** Re-announce visible toast text only when
   `GhostToastUpdateOptions.announceUpdate` is `true` (default `false`). **Reason:**
   Avoids noisy live regions on routine progress updates. _Approved by @zprue743, Nov
   22, 2026._
3. **T3 — Viewport naming:** Consumer `aria-labelledby` on the viewport passes
   through and suppresses the default `aria-label` from provider `label`; no new
   prop. **Reason:** Reuses fallthrough instead of competing label props. _Approved
   by @zprue743, Nov 22, 2026._
4. **T4 — Queue cap:** No waiting-queue cap in v1; dev warning when more than 20
   toasts are waiting; reusing an `id` merges/updates. **Reason:** Simplicity
   with a loud dev signal for runaway enqueue. _Approved by @zprue743, Nov 22, 2026._
5. **T5 — Escape:** `Escape` on a focused toast dismisses only that toast,
   stops propagation so dialogs behind stay open, and restores focus to the
   element focused before the user entered the toast region (same for Close
   removing a focused toast). **Reason:** Matches non-modal dismiss without
   breaking modal stacks. _Approved by @zprue743, Nov 22, 2026._
6. **T6 — Themed v1:** Themed toast ships in the same release as headless, as two
   PRs (headless first). **Reason:** Consumers get one release boundary while
   keeping review slices small. _Approved by @zprue743, Nov 22, 2026._
7. **T7 — Motion:** No animation in headless; themed adds enter-only animation
   via motion tokens with `prefers-reduced-motion` off; in-place updates keep the
   key so animation does not replay. **Reason:** Motion stays in the styled layer.
   _Approved by @zprue743, Nov 22, 2026._ "Enter-only" was replaced on 2026-12-25 by
   [Exit motion](#toast-exit).

## Status tone amendment (approved) {#toast-status-tone-amendment}

> **Replaced in part on 2026-12-25:** `type: 'success'` and `type: 'warning'` now
> exist and pick these tones. See [Status types](#toast-status-types). The slot
> pattern below keeps working.

> [!IMPORTANT]
> **Approved on 2026-12-24** under the 0.8.0 pull request decisions that
> the maintainer @zprue743 delegated, with the proposed option for both
> [review questions](#toast-status-tone-questions). The approval covers the
> text in [PR #996](https://github.com/zprue743/ghostvue/pull/996). In short:
> the themed `GhostToast` `tone` accepts `success` and `warning` beside
> `accent`, `neutral`, and `danger`, painted from the existing
> `--ghost-status-*` tokens and following the `GhostInlineAlert` rule that
> tone is visual only. It changes nothing in `@ghostvue/vue`.

### Problem {#toast-status-tone-problem}

App-builder feedback on `0.7.0` asks for toasts that look like the rest of
the status vocabulary. A "Changes saved" toast and a "Storage almost full"
toast can only be `neutral`, `accent`, or `danger` today. `accent` follows the
brand color, so a success toast turns purple in Vibrant and is close to
`neutral` in Mono, and a warning toast either looks like ordinary copy or
borrows `danger`, which says something failed. `GhostBadge`,
[`GhostInlineAlert`](/specs/inline-alert#status-tone-amendment), and
[`GhostProgress`](/specs/progress#status-tone-amendment) already take
`success` and `warning` for the same reason, and a toast that reports the
same outcome as an alert on the page should be able to use the same tone.

### Decisions this amendment keeps {#toast-status-tone-precedent}

- **No `info` tone.** Informational toasts keep `neutral`, as decided for
  `GhostBadge`, `GhostInlineAlert`, and `GhostProgress` in
  [PR #729](https://github.com/zprue743/ghostvue/pull/729).
- **No status tones on Button, Switch, Spinner, or Link.** The same PR
  kept `GhostButton`, `GhostSwitch`, `GhostSpinner`, and `GhostLink` at
  `accent`, `neutral`, and `danger`; see the
  [Button](/specs/button), [Switch](/specs/switch), [Spinner](/specs/spinner),
  and [Link](/specs/link) specs. A toast reports a state, so it belongs with
  the components that take status tones. This amendment does not reopen that
  decision; the action and close buttons inside a toast gain no tone.
- **No new tokens.** The tones read the existing status tokens, exactly as
  `GhostInlineAlert` does, with no per-component tokens.

### Public API {#toast-status-tone-api}

Themed `GhostToast` in `@ghostvue/themes` only:

| Prop   | Type                                                          | Default                                                      | Contract                                                                                                            |
| ------ | ------------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| `tone` | `'neutral' \| 'accent' \| 'danger' \| 'success' \| 'warning'` | unset: `type: 'error'` maps to `danger`, others to `neutral` | Semantic color intent, independent of `variant`. Visual only: it never changes persistence, announcement, or roles. |

- The exported `GhostToastTone` type gains `success` and `warning`. The
  new tones render `data-tone="success"` and `data-tone="warning"` on the
  toast root. `neutral` still omits `data-tone`.
- **Default unchanged.** When `tone` is unset, the wrapper still picks it
  from the record's `type`: `danger` for `'error'`, `neutral` otherwise. No
  record maps to `success` or `warning` by itself; the consumer always
  chooses them.
- **Headless unchanged.** `GhostToastType` stays `'default' | 'error'` and
  `GhostToastUrgency` stays `'default' | 'urgent'` in `@ghostvue/vue`.
  `GhostToastOptions`, `GhostToastRecord`, the headless manifests, and the
  `data-type` hook do not change. The themed `GhostToastViewport` gains no
  prop.
- **Unknown values.** A JavaScript caller that passes another value, such as
  `'info'`, gets it as `data-tone` with no warning, as today. No tone rule
  matches it, so the generic toned rule tints it with the `neutral` colors;
  the type is the guard.

### Choosing a tone per toast {#toast-status-tone-route}

Records carry no tone, so a consumer who calls `toast()` picks the tone where
the themed `GhostToast` is rendered: in the viewport's `toast` slot (or the
`default` slot). Without a slot, the themed viewport renders each record with
the default tone from `type`, so `success` and `warning` are reachable only
through a slot. The docs show the supported pattern, which keys the tone by
the toast's id in application state:

```vue
<script setup lang="ts">
import { shallowReactive } from 'vue'
import type {
  GhostToastId,
  GhostToastTone,
  UseGhostToastReturn,
} from '@ghostvue/themes'

// Tone per toast id. Written before toast() so the first render already has
// it; removed in onDismiss so the map does not grow.
const tones = shallowReactive(new Map<GhostToastId, GhostToastTone>())

function showSaved({ toast }: UseGhostToastReturn) {
  tones.set('save-status', 'success')
  toast({
    id: 'save-status',
    title: 'Changes saved',
    onDismiss: () => tones.delete('save-status'),
  })
}
</script>

<template>
  <GhostToastViewport>
    <template #toast="{ toast }">
      <GhostToast :toast="toast" :tone="tones.get(toast.id)">
        <!-- title, description, action, close as in Custom rendering -->
      </GhostToast>
    </template>
  </GhostToastViewport>
</template>
```

- `tones.get()` returns `undefined` for toasts the app did not tone, so they
  keep the default from `type`. A queued toast picks up its tone when it is
  promoted, because the entry is written before `toast()`.
- `onDismiss` runs for every way a toast leaves the store, including
  provider disposal, so the map entry is always removed. During SSR,
  `toast()` is a no-op, so the pattern belongs in client event handlers, as
  every `toast()` call already does.
- Changing a tone later is a write to the app's map, not an `update()` call.
  The viewport keys the root by id, so the element is patched in place and
  the enter animation does not replay (decision T7). A tone change is not
  announced.
- A themed viewport option that maps a record to a tone, so the default
  content can use status tones without a slot, was considered and left out;
  see [Review questions](#toast-status-tone-question-route).

### Tone is visual only {#toast-status-tone-behavior}

The [duration resolution](#imperative-options-ghosttoastoptions) and
[single-announcement behavior](#semantics-and-relationships) above apply
unchanged to every tone:

- **Persistence stays on `type` and `action`.** A `tone="warning"` toast with
  `type: 'default'` and no action still auto-dismisses after the resolved
  duration (8 seconds by default). To keep a warning on screen, the consumer
  passes `duration: null` or `0`, adds an action, or uses `type: 'error'` when
  it really is an error. A `tone="success"` toast on a `type: 'error'`
  record still persists. The wrapper does not warn about such combinations;
  the docs say to keep tone and `type` consistent.
- **Announcement stays on `urgency`.** A `success` or `warning` toast is
  announced politely unless `urgency: 'urgent'`, and urgent output still
  goes only to the assertive region. Tone never selects a live region and is
  not part of the announced string.
- **No role or name.** Tone sets no `role`, `aria-*` attribute, or hidden
  text. The visible root stays a plain container (no `role="alert"` or
  `role="status"`), and the headless `data-type` hook still reflects only
  `type`.
- **Color is supplementary.** The title and description must say what
  happened ("Changes saved", "Storage almost full"); a toast reads the same
  with color removed. The toast gains no icon part.

### Token mapping {#toast-status-tone-tokens}

`accent`, `neutral`, and `danger` keep their action-tone colors and the
existing soft tint. `success` and `warning` read the status tokens directly,
the same pair `GhostInlineAlert` uses for its `soft` and `solid` variants:

| Variant   | Title and description text | Fill                       | Border                         | Gradient fill |
| --------- | -------------------------- | -------------------------- | ------------------------------ | ------------- |
| `surface` | `--ghost-status-<tone>-fg` | `--ghost-status-<tone>-bg` | `--ghost-status-<tone>-border` | none          |
| `solid`   | `--ghost-status-<tone>-bg` | `--ghost-status-<tone>-fg` | `--ghost-status-<tone>-fg`     | none          |

`<tone>` is `success` or `warning`.

- **Description.** The `surface` description uses the status `fg`, not
  `--ghost-text-muted`, because the checked contrast pair is
  `status.<tone>.fg` on `status.<tone>.bg`.
- **Surface fill.** The status `bg` replaces the OKLab mix the existing tones
  use. Mixing `status.<tone>.fg` into `elevation.3.bg` would need a new,
  unchecked contrast pair; the status pair is already checked by
  `pnpm contrast`.
- **Solid.** `solid` swaps the `fg` and `bg` pair, so it keeps the same ratio.
  The solid base rule sets an action gradient; status tones turn it off,
  because themes define gradients only for action tones.
- **Elevation.** Radius, shadow (`--ghost-elevation-3-shadow` and
  `-highlight`), padding, layout, motion, and stack placement do not change.
- **Action and close.** They already use `color: inherit`, and the action
  border and the default close icon stroke are `currentColor`, so all take
  the toast's text color. Their hover mix (`currentColor` at
  `--ghost-state-mix-soft`) and the focus indicator are unchanged. Other
  controls a consumer renders in a slot, such as a `GhostButton`, keep their
  own colors, as they do in the shipped tones; the docs use the toast's own
  action and close parts.
- **Wiring.** As today, the recipe sets tone colors only through the private
  `--_ghost-toast-*` properties inside `@layer ghostvue-theme` with zero
  specificity, so consumer CSS still wins and the forced-colors block below
  still overrides every tone.

### Contrast {#toast-status-tone-contrast}

**Basis.** WCAG 2 relative-luminance contrast, computed from the compiled
light and dark tokens of the four flagship palettes (default, Calm, Vibrant,
Mono) with the same token compiler and `culori` contrast function that
`pnpm contrast` uses. Hover fills composite `currentColor` at 12%
(`state.mix.soft`) over the toast fill in sRGB. Text needs at least 4.5:1;
borders and focus indicators of the controls need at least 3:1.

**Token values.** The status tokens are shared, not palette-specific: they
live in `palettes/shared.css`, and none of the four flagships overrides them.
Every palette therefore has the same values in each mode:

| Mode  | Tone      | `fg`      | `bg`      | `border`  |
| ----- | --------- | --------- | --------- | --------- |
| light | `success` | `#006029` | `#f5fcf6` | `#d1eed6` |
| light | `warning` | `#873b00` | `#fff9f5` | `#ffdfce` |
| dark  | `success` | `#9feeb3` | `#05220f` | `#045227` |
| dark  | `warning` | `#fed98e` | `#261a00` | `#5c4300` |

**Results** (identical in all four palettes, because the pairs involve only
status tokens and the focus tokens, which are also shared):

| Pair                                                                 | Light `success` | Light `warning` | Dark `success` | Dark `warning` |
| -------------------------------------------------------------------- | --------------- | --------------- | -------------- | -------------- |
| Text, action label, close icon, outline-action border (`fg` on `bg`) | 7.44            | 7.58            | 12.36          | 12.62          |
| Action or close label on its hover fill, `surface`                   | 6.14            | 6.25            | 9.22           | 9.32           |
| Action or close label on its hover fill, `solid`                     | 5.62            | 5.74            | 9.86           | 10.01          |
| Focus outline (`focus.ring.color`) on the `surface` fill             | 17.12           | 17.11           | 16.91          | 17.07          |
| Focus halo (`focus.ring.contrast`) on the `solid` fill               | 7.76            | 7.91            | 13.05          | 13.20          |

- **Text.** Every text pair meets AA in both variants and both modes. The
  `fg` on `bg` pair is already a required pair in `pnpm contrast`, so a
  token change that broke it would fail that check.
- **Focus on `solid`.** The outer outline (`focus.ring.color`) on the solid
  status fill is only 1.35 to 2.30:1. The existing two-color indicator
  carries it: the halo (`focus.ring.contrast`, drawn between the button and
  the outline) is at least 7.76:1 against the fill, and outline against halo
  is 17.85:1. This is the same treatment, and the same limitation, as the
  shipped solid `accent`, `neutral`, and `danger` toasts, whose outline is
  1.00 to 2.93:1 against their fills. This amendment keeps it unchanged.
- **Toast edge.** The `surface` fill is close to the page (1.04 to 1.11:1),
  and the status border is 1.24 to 2.02:1 against the page. The toast is not
  a control, so WCAG requires no edge contrast; the elevation shadow still
  outlines it, as for the shipped `neutral` toast, whose fill matches a light
  page exactly.
- **Telling the tones apart.** `success` and `warning` differ in hue, not
  lightness (about 1.0:1 between them), in every palette, including Mono,
  whose status tokens are the shared ones. Color is supplementary, so this
  is acceptable; the text carries the meaning.
- **Custom themes.** A theme built with `defineTheme` can change the status
  seeds. The toast then depends on the same `status.<tone>.fg` and `bg` pair
  that `GhostBadge` and `GhostInlineAlert` already require at AA.

### Forced colors {#toast-status-tone-forced-colors}

Unchanged. Under `forced-colors: active` the existing block paints every
toast root with `Canvas` fill, `CanvasText` text and border, no gradient, and
no shadow, and the description with `CanvasText`; action and close use
`ButtonText`, and the focus outline uses `Highlight`. The block targets the
toast root, not a tone, so `success` and `warning` render exactly like the
other tones. Tones are not distinguishable in forced colors, by design: the
title and description carry the meaning. The build must keep the new tone
rules before the forced-colors block (the themed integration test already
checks the source order for the existing rules) and must not set `color`,
`background-color`, or `border-color` on a tone selector directly.

Print is also unchanged: the themed viewport is hidden in print.

### What does not change {#toast-status-tone-unchanged}

Provider, viewport, store, queue, limit, timers, pause reasons, Escape and
focus return, the keyed stack, both announcers, `announceUpdate`, SSR,
the default tone mapping, `accent`, `neutral`, and `danger`, the `variant`
values, and the `data-type` hook.

### Implementation acceptance cases {#toast-status-tone-acceptance}

The build adds:

1. **Wrapper (unit).** `tone="success"` and `tone="warning"` render the
   matching `data-tone` on a `type: 'default'` and on a `type: 'error'`
   record; an explicit tone wins over the `type` default; `neutral` and an
   unset tone on a default record render none. A type test accepts both new
   tones and rejects `tone="info"`.
2. **Tone is visual only (unit).** For each new tone, a `type: 'default'`
   toast still auto-dismisses after the resolved duration, a
   `type: 'error'` toast still persists, and a default-urgency show writes
   only the polite announcer while an urgent one writes only the assertive
   announcer. The root has no `role`, and `data-type` follows only `type`.
3. **Token wiring (integration).** `ghost-toast.css` maps each new tone and
   variant to the status tokens in the table, reads no action-tone token for
   them, turns the solid gradient off, and keeps the tone rules before the
   forced-colors block.
4. **Contrast (browser).** For each new tone, both variants, light and dark,
   and all four flagships, a browser check measures the rendered title,
   description, action label, and close label (at least 4.5:1), the
   outline-action border (opaque and at least 3:1), and the focused action's
   indicator: on `surface` the outline, on `solid` the halo, at least 3:1
   against the fill. `pnpm contrast` keeps passing.
5. **Distinct tones in Mono.** In Mono, light and dark, `neutral`, `success`,
   `warning`, and `danger` surface toasts side by side resolve to different
   fills. `success` and `warning` text differ from each other and from the
   surface text color that `neutral` and `danger` share.
6. **Forced colors (browser).** With forced colors emulated, both new tones
   in both variants render `Canvas` and `CanvasText` with no background image.
7. **Defaults unchanged.** Existing tones, the `type` default, the
   registered toast examples, and their visual baselines render as before.
8. **Docs, manifest, and baselines.** The themed manifest records the new
   tone values and hooks, `pnpm docs:api:write` updates the API table, a
   registered example shows the slot pattern above with a success and a
   warning toast, and new visual baselines come from
   `pnpm test:visual:docker`.

### Documentation plan {#toast-status-tone-docs}

- `docs/components/toast.md` lists the new tones, explains which to pick
  (`success` for completed or healthy, `warning` for degraded or needs
  attention soon, `danger` for failures) and that `accent` does not mean
  success, and shows the slot pattern.
- It says plainly that tone does not keep a toast on screen or make it
  urgent, and shows how to persist a warning (`duration: null` or an action).
- A `@ghostvue/themes` Changeset.

### Compatibility {#toast-status-tone-compatibility}

Additive for `@ghostvue/themes` (minor Changeset). Existing tones, the
`type` default, omitted-attribute behavior, and `@ghostvue/vue` are
unchanged. Code that exhaustively switches over `GhostToastTone` sees two new
members, as with the matching `GhostInlineAlertTone` change. Removing a tone,
or adding one not listed here, requires compatibility review.

### Review questions {#toast-status-tone-questions}

Both questions were settled as proposed on 2026-12-24. Each lists the approved
option first, with the alternative considered.

#### A tone for the default viewport content {#toast-status-tone-question-route}

- **Approved:** no new API. Status tones are chosen in the `toast` or
  `default` slot, keyed by toast id in app state.
- **Alternative:** a themed `GhostToastViewport` prop such as
  `toneFor?: (record) => GhostToastTone | undefined`, so the default content
  can show status tones without a slot. Observable consequence: one more
  themed prop, still no headless change, and apps without slots get status
  tones. It can be added later without breaking anything.

#### Warn about contradictory tone and type {#toast-status-tone-question-warning}

- **Approved:** no warning. `tone="success"` on a `type: 'error'` record is
  allowed and persists; the docs advise against it.
- **Alternative:** a development warning when `success` is set on an error
  record. Observable consequence: noisier console for apps that deliberately
  restyle an error, and a behavior rule attached to a visual prop, which the
  InlineAlert precedent avoids.

## Timing, placement and dismissal (approved) {#toast-behavior-amendment}

> **Approved by @zprue743 on 2026-12-25.** Status types, timed actions,
> placement, target and swipe are implemented. The other parts are not yet. All five parts merged in
> [PR #1104](https://github.com/zprue743/ghostvue/pull/1104) are accepted as
> written, with decisions [T8–T12](#toast-behavior-decisions). Where a part replaces
> earlier approved text, that text describes what ships until the part is built.

| Part                                     | What an app can do that it cannot do today                        | New public API                                                                  |
| ---------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| [Status types](#toast-status-types)      | Show a green or amber toast from `toast()` without writing a slot | `'success'` and `'warning'` in `GhostToastType`                                 |
| [Timed actions](#toast-timed-actions)    | Show an Undo that goes away                                       | None. `duration` is no longer ignored on action toasts                          |
| [Placement and target](#toast-placement) | Pick a corner, and mount toasts inside a nested theme             | `placement` on the themed viewport, `portalTo` on both                          |
| [Swipe to dismiss](#toast-swipe)         | Dismiss by swiping on a touch screen                              | `swipeToDismiss` on the provider, the `'swipe'` pause reason, two styling hooks |
| [Exit motion](#toast-exit)               | See a toast leave instead of vanish                               | `data-state` on the toast root                                                  |

Five more ideas from the same request need no API. They are listed with the pattern
to use in [Not added](#toast-not-added).

### Status types {#toast-status-types}

```ts
toast({ type: 'success', title: 'Changes saved' })
```

- `GhostToastType` becomes `'default' | 'success' | 'warning' | 'error'`. The root
  gets `data-type="success"` or `"warning"`, as it gets `"error"` today.
- The themed toast picks its tone from the type: `success`, `warning`, `danger` for
  `'error'`, and `neutral` otherwise. The `tone` prop still wins.
- The new types change nothing else. Such a toast times out like a default one and
  is announced politely. Only `'error'` persists by itself, and only
  `urgency: 'urgent'` interrupts.
- The words still carry the meaning. Neither type adds an icon, a role or hidden
  text.
- Every tone and variant looks the same in each scope the theme styles:
  `data-themed`, `.ghost-theme` and `.ghost-themed-scope`. Today the solid `accent`
  and `danger` gradients work only with `data-themed`, which the build fixes.

This replaces two points of the
[Status tone amendment](#toast-status-tone-amendment), approved one day earlier:
that `GhostToastType` stays as it is, and that no record picks `success` or
`warning` by itself. That amendment left out a themed `toneFor` prop because it
could be added later. A type does the same job without a function, and reaches
headless apps as well. The slot pattern documented there keeps working.

### Timed actions {#toast-timed-actions}

Implemented.

```ts
toast({
  title: 'Message archived',
  action: { label: 'Undo', onClick: restore },
  duration: 10_000,
})
```

- A toast with an action persists by default, as today. It times out only if a
  `duration` is passed to `toast()` or `update()` together with the action, or after
  it. `null` and `0` still persist, and an invalid value warns and persists.
- **An action never inherits a time.** The provider's `duration` and a `duration`
  given to `useGhostToast()` do not apply to it. A call that sets an
  action without a `duration` makes the toast persist, whatever was set before. So
  adding Retry to a toast that was about to leave keeps it on screen. Clearing the
  action with `action: undefined` brings back the last `duration` the toast was
  given, or else the provider's, as today.
- `type: 'error'` always persists, with or without an action. A `duration` on it is
  still ignored with `GHOST007`. Action toasts no longer log that warning.
- Hover, focus and a hidden page pause the countdown as they do for other toasts.
- A user can miss a toast that leaves by itself. The docs ask for at least the
  default 8 seconds, and for another way to do the same thing, such as a Trash folder
  beside Undo.

This replaces the approved rule that an action toast always persists: step 1 of
[duration resolution](#imperative-options-ghosttoastoptions), the `duration` and
`action` rows there, the provider's `duration` row, and the sentence on action toasts
under [Assistive technology expectations](#assistive-technology-expectations). It
relaxes an accessibility guarantee, but only for an app that asks for it on that
toast.

### Placement and target {#toast-placement}

Implemented.

Themed `GhostToastViewport`:

| Prop        | Type                                                                              | Default        |
| ----------- | --------------------------------------------------------------------------------- | -------------- |
| `placement` | `'top-start' \| 'top' \| 'top-end' \| 'bottom-start' \| 'bottom' \| 'bottom-end'` | `'bottom-end'` |

- `start` and `end` follow the text direction. `top` and `bottom` are centered. The
  region gets `data-placement`, omitted for the default.
- The stack order never changes: oldest first, new toasts at the end, in every
  corner. Reading, Tab and visual order stay the same.
- At the top, a toast enters from above instead of from below.
- A new `placement` moves the stack at once. Toasts keep their elements, focus and
  remaining time, and nothing is announced.
- With `:portal="false"` the layout around the viewport places it, as today, and
  `placement` has no effect.

Headless and themed `GhostToastViewport`:

| Prop       | Type                | Default  |
| ---------- | ------------------- | -------- |
| `portalTo` | `GhostPortalTarget` | `'body'` |

- `portalTo` moves the visible region, for example into a nested
  `data-ghost-theme` element so that toasts take its colors. With `:portal="false"`
  it has no effect. A selector that matches nothing leaves the region inline and
  warns with `GHOST123`, as in other parts.
- **The two announcers stay in `<body>`** while `portal` is on, because they have no
  look to inherit. A change of target can therefore not announce a message twice, and
  messages are heard even if the target's part of the page is inert. With
  `:portal="false"` they render in place, as today.
- When the target changes, the toasts move with their elements and remaining time.
  If focus was in a toast, it is on the same control after the move, and closing the
  toast still returns focus to where it was before the user entered the region. If
  the app removes the target element, the region goes with it, as for every portaled
  part. Timers keep running, and a new `portalTo` shows the toasts that are left.
- **Modals.** A modal makes the rest of the page inert. Toasts inside a target stay
  usable only if the modal mounts in the same target, or if the target is a child of
  `<body>` that carries `data-ghost-live`. Otherwise they are visible but inert
  until the modal closes. The docs say so next to the prop.

### Swipe to dismiss {#toast-swipe}

Implemented.

`GhostToastProvider` gains `swipeToDismiss?: boolean`, default `false`.

- **Gesture.** With touch or a pen, a mostly horizontal movement of 8 pixels starts a
  swipe, to either side. Releasing at least 48 pixels from the start dismisses the
  toast through the same path as Close: it leaves once and `onDismiss` runs once.
- **Cancel.** Releasing closer than that, a second finger or a canceled pointer
  returns the toast to its place. Escape does what it does without a swipe.
- **Buttons.** A swipe may start on a button. It then does not press it. A tap
  still does. A movement whose `pointerdown` was `defaultPrevented`, or that starts
  in a form field, never becomes a swipe.
- **Scrolling.** While the prop is on, the headless root sets
  `touch-action: pan-y pinch-zoom`. Otherwise the browser takes the movement for
  scrolling and cancels it. Vertical scrolling and pinch zoom keep working over a
  toast. The mouse is excluded, so text can be selected.
- **Timing.** The countdown pauses during the swipe, with the new pause reason
  `'swipe'`, and goes on with the time that was left if the swipe is canceled.
- **Styling.** During a swipe the root has `data-swiping` and
  `--ghost-toast-swipe-x`, a signed pixel length. The theme moves the toast by it.
  After a cancel the theme slides it back, or moves it at once under reduced motion. A headless app that turns the prop on styles the movement itself.
- **Never the only way.** Close and Escape do the same. The docs tell apps that
  render their own content to keep a dismiss button.

It is off by default because it changes how touch works on content that apps already
render. Turning it on by default later would be a separate decision.

### Exit motion {#toast-exit}

Implemented.

The state changes first and the picture follows, as for
[other surfaces](/specs/presence#lifecycle-stages-and-timing-guarantees). This
replaces "enter-only" in decision T7.

1. **Dismissal is complete at once.** The record leaves `toasts`, `onDismiss` runs
   once, focus returns if it was inside, and the next waiting toast is shown,
   announced and timed. `limit` does not count a leaving toast.
2. **The viewport keeps the element until its own motion ends,** with
   `data-state="closed"` and `inert`. An open toast has
   `data-state="open"`. A leaving toast cannot be pressed, focused, swiped or read,
   and it does not pause anything. It keeps its last record, and the props that the `toast` slot gave
   to its root. A tone read from a map there survives the cleanup in `onDismiss`.
   Content inside the toast that reads app state itself stays live.
3. **Its place closes afterwards.** A leaving toast keeps its place in the stack.
   When it is removed, the others take up the space at once, as today. They do not
   slide.
4. **An id can be used again at once.** `toast()` with the id of a leaving toast
   removes the old element and shows a new toast at the end of the stack, with its own
   announcement and full time. The two are never on screen together.
5. **Theme motion.** The toast fades and moves back by `--ghost-motion-translate`,
   toward the edge it came from, over `--ghost-motion-exit-duration`. A swiped toast
   fades where it was released. Under reduced motion toasts have no entry animation,
   and they get no exit either: they are removed in the same frame.
6. **Where it applies.** To the default content, and to a `toast` slot that renders
   one root element with `data-ghost-toast`. That includes the themed `GhostToast` and
   an app component around either one. Any other `toast` slot leaves at once and logs
   nothing. A `default` slot renders its own list from `toasts`, so its items also
   leave at once. Unmounting the viewport or the provider removes everything without
   an exit.

Focus return needs care in the build. `GhostToast` does it today while it unmounts,
which would now be too late.

### Not added {#toast-not-added}

| Idea                             | Use instead                                                                                                                                                                                                                                            |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `toast.success()` and similar    | `toast({ type: 'success', title })`. A second spelling would have to be kept in step with the first                                                                                                                                                    |
| `toast.promise()`, loading state | One id: create with `duration: null`, then `update()` it when the work settles. An update to a toast that is gone does nothing, and a generated id is never reused, so late results cannot reach another toast                                         |
| Icon and metadata on a record    | Your own toast component in the `toast` slot, with the extra data passed as a prop from a map keyed by id: `<AppToast :toast="toast" :icon="icons.get(toast.id)" />`. Passed as a prop, it stays during the exit after `onDismiss` has cleaned the map |
| Countdown bar                    | The `toast` slot. A record has `duration`, `remainingMs` and `pauseReasons`, which is enough for a CSS animation                                                                                                                                       |
| Collapsed stack that expands     | `limit`. `:limit="1"` shows one toast at a time and keeps the others waiting with their full time. A collapsed stack covers messages and actions that a keyboard user must first uncover                                                               |

The build adds the first three rows to the docs, and an example for the countdown:

```vue
<!-- A new key for each pause, resume or new duration. The delay sets how far it is. -->
<div
  v-if="toast.duration !== null && toast.remainingMs !== null"
  :key="`${toast.duration}:${toast.remainingMs}`"
  class="countdown"
  aria-hidden="true"
  :style="{
    animationDuration: `${toast.duration}ms`,
    animationDelay: `${toast.remainingMs - toast.duration}ms`,
    animationPlayState: toast.pauseReasons.length ? 'paused' : 'running',
  }"
/>
```

```ts
const id = toast({ title: 'Uploading report', duration: null })
try {
  await upload()
  update(id, {
    type: 'success',
    title: 'Report uploaded',
    duration: 8000,
    announceUpdate: true,
  })
} catch {
  update(id, {
    type: 'error',
    title: 'Upload failed',
    announceUpdate: true,
  })
}
```

### Tests {#toast-behavior-tests}

Unit tests use fake timers. Browser tests use a controlled clock, a real viewport and
a 10-second exit that the test ends itself, so none of them sleeps.

| Must hold                                        | Broken if                                                                              | Test                                                                                                                                                                                               |
| ------------------------------------------------ | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Only `'error'` persists by its type              | A success toast stays, or an error leaves                                              | Each type with no `duration`, a positive one, `null` and an invalid one                                                                                                                            |
| Status colors reach the default content          | A `'success'` toast is neutral without a slot                                          | Every type, tone and variant in each styled scope and both modes. An explicit `tone` wins. Contrast as in the status tone cases                                                                    |
| An action never inherits a time                  | `useGhostToast({ duration: 5000 })` makes an existing Retry toast vanish               | An action with provider, instance and call durations, an action added to a toast that is counting down, and an action cleared again                                                                |
| A timed action waits for the user                | It leaves while Undo has focus                                                         | Tab to Undo, advance past the duration, press Enter: the action ran once                                                                                                                           |
| Moving the region repeats nothing                | A new `portalTo` announces again, restarts a timer, or drops focus on `<body>`         | Change and remove the target with a focused toast and a running one. Count announcer writes and nodes. Then press Close: focus is on the control used before entering the region                   |
| Placement keeps the order                        | A top stack is reversed with CSS, so Tab moves against what is seen                    | All six values in LTR and RTL. Compare box positions with Tab order                                                                                                                                |
| A swipe is deliberate                            | Scrolling the page, tapping Undo or a short drag dismisses                             | Touch paths below and above 48 pixels, vertical, from a button, with a second finger, and canceled, in a browser with touch and real `touch-action`. The remaining time is the same after a cancel |
| One dismissal, one event                         | A toast that times out while it is swiped, or is closed twice, calls `onDismiss` twice | Timeout, Close, Escape, swipe, `dismiss()` and `dismissAll()` with three visible toasts                                                                                                            |
| A leaving toast is only a picture                | Its Undo can still be pressed, or its hover pauses the neighbor                        | Click and Tab at a leaving toast. The promoted toast's time runs from its promotion                                                                                                                |
| Its removal changes nothing else                 | Focus moves when the exit ends, although the user has moved on                         | Close a focused toast, Tab away, then end the exit                                                                                                                                                 |
| A leaving toast keeps its look                   | A green toast turns neutral when `onDismiss` deletes its map entry                     | The documented tone pattern and an app component with a prop from a map, each dismissed. Themed root, headless root and wrapped root each run an exit                                              |
| The countdown example is right                   | After a pause the elapsed time counts twice                                            | Pause at 3 of 8 seconds and resume. The bar's width matches `remainingMs` each time                                                                                                                |
| A new toast is safe from the old one with its id | The old exit removes the new toast, or two elements share a key                        | Dismiss and re-create an id mid-exit, then end every animation. One toast stays, announced once                                                                                                    |
| Reduced motion has no exit                       | A toast lingers, or a swipe slides back                                                | Dismiss, swipe and cancel with reduced motion emulated                                                                                                                                             |

axe runs with a toast open, leaving and gone, and with a dialog open. NVDA and
VoiceOver checks of the announcements stay manual and are not done yet.

### Compatibility {#toast-behavior-compatibility}

- Minor Changesets for both packages.
- Code that switches over every `GhostToastType` or `GhostToastPauseReason` sees new
  members.
- An action toast that passes a `duration` today persists and logs `GHOST007`. It
  will time out. The Changeset names this.
- Themed toasts stay in the document for about 120 ms after dismissal. A test that
  expects them to be gone at once must wait, and content inside a `toast` slot that reads a map cleaned in `onDismiss` renders once
  more without its entry. `toasts`, `onDismiss` and the
  announcements keep their timing.
- `aria-label`, roles, the queue, `limit`, Escape, focus return and server rendering
  do not change.

### Decisions {#toast-behavior-decisions}

| ID  | Approved                                              | Alternative                                                                                                                         |
| --- | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| T8  | `success` and `warning` are types                     | A themed `tone` option on `toast()`. Headless and themed `useGhostToast` would then differ                                          |
| T9  | A `duration` works on actions, never on errors        | Also on errors. An app that sets one duration for everything would lose its error messages, which today persist                     |
| T10 | `placement` and `portalTo`, announcers stay in `body` | Leave corners to CSS. Possible today, but the entry direction and RTL are then the app's work, and a nested theme stays unreachable |
| T11 | Swipe is opt-in, touch and pen only                   | On by default, or leave it out. Close already covers dismissal                                                                      |
| T12 | Themed toasts fade out, the rest of the stack jumps   | Also slide the rest into place. That needs measured positions and more code in every bundle                                         |
