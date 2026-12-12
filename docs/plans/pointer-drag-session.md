# Shared pointer drag session for Gantt and Scheduler (specification)

**Status:** proposed 2026-12-12, revised after an independent review
(every recommended change applied), awaiting maintainer approval. This note specifies one private module,
`packages/vue/src/pointer-drag-session.ts`, that replaces
`packages/vue/src/gantt-pointer-session.ts` and
`packages/vue/src/scheduler-pointer-session.ts`. It changes no package code,
public API or component specification; the extraction is a separate
implementation change made against this note once it is approved.

**Related:** [planning move and resize exploration](/plans/planning-move-resize#recommendation)
(the recommendation this note follows),
[Gantt gestures](/specs/gantt#gantt-gestures),
[Scheduler dragging](/specs/scheduler#scheduler-dragging),
[Board shared pointer session](/specs/board#board-drag-session)
([#840](https://github.com/zprue743/ghostvue/pull/840)),
[architecture rules](../contributing/architecture-rules.md).

## 1. Decision and scope {#scope}

The exploration's [recommendation](/plans/planning-move-resize#recommendation)
is taken as written:

- **Generalize** the two sessions into one, with narrowings **N1** (the host
  supplies the auto-scroll zone through `readZone()`; the session never
  measures layout) and **N2** (following page or ancestor scroll is not part
  of the session).
- **Separate specification.** This note does not depend on the board's
  [pointer drag amendment](/specs/board#board-pointer-drag-amendment) being
  approved. If it is approved, the board builds on this session; if it is
  declined, the extraction still stands.
- **Gantt's release-time re-check** of the record is a Gantt controller bug,
  not session mechanics. It was fixed separately in
  [#843](https://github.com/zprue743/ghostvue/pull/843) (merged, `fba8602`)
  and is not part of this extraction.

This is a planning note rather than amendments to the Gantt and Scheduler
composition sections because the module has one contract and two (later
three) callers. Writing it once keeps the hosts from carrying two copies of
the same text that could drift, which is the problem the extraction removes
from the code. The board amendment already expects the session to have its
own specification. The implementation change updates the two composition
sections to link here (see [section 8](#implementation)).

Out of scope, and kept by each host (exploration section 7): focus recovery,
focus on activation, record reconciliation (which changes cancel, and the
re-check at release), announcements, unit mapping and snapping, clamping,
target selection and press filtering, preview rendering, touch CSS, and each
host's own non-passive `touchmove` and `contextmenu` handlers on its targets.

## 2. Module and lifecycle {#lifecycle}

One function starts a session from a browser `pointerdown` the host has
already accepted as a drag press:

```ts
export function startPointerDragSession(
  options: PointerDragSessionOptions,
): PointerDragSession
```

A session moves through three phases: **pending** from the press,
**active** after activation, and **done** after any exit. It never runs on
the server, because it starts only from a browser event. The module is
private: it is not exported from `@ghostvue/vue` or listed in any manifest,
as neither current session is.

## 3. Options and results {#api}

```ts
/** Which pointer movement the session tracks. */
export type PointerDragAxis = 'x' | 'y' | 'both'

/** A box in client coordinates; edges outside the axis are ignored. */
export interface PointerDragZone {
  readonly left: number
  readonly right: number
  readonly top: number
  readonly bottom: number
}

/** Raw values only: no unit conversion, snapping or direction handling. */
export interface PointerDragPoint {
  /** Latest pointer position seen on a tracked axis. */
  readonly clientX: number
  readonly clientY: number
  /** Container scrollLeft / scrollTop minus its value at activation. */
  readonly scrollX: number
  readonly scrollY: number
}

export type PointerDragResult =
  | { readonly type: 'release'; readonly point: PointerDragPoint }
  | { readonly type: 'click' }
  | { readonly type: 'cancel' }

export interface PointerDragSessionOptions {
  readonly event: PointerEvent
  readonly container: HTMLElement
  readonly axis: PointerDragAxis
  readonly canActivate: () => boolean
  readonly readZone: () => PointerDragZone | null
  readonly onActivate: () => void
  readonly onMove: (point: PointerDragPoint) => void
  readonly onFinish: (result: PointerDragResult) => void
}

export interface PointerDragSession {
  dispose: () => void
}
```

| Member        | Contract                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `event`       | The accepted `pointerdown`. Its `pointerId`, `pointerType`, `clientX` and `clientY` fix the tracked pointer, touch versus pointer rules, and the press point.                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `container`   | The host's own scroll surface: Gantt's treegrid, Scheduler's timeline grid, the board's region. It is the capture target, the only element auto-scroll changes, and the source of scroll deltas. The host chooses an element that a keyed reorder never re-parents, so capture survives a reorder.                                                                                                                                                                                                                                                                                                                 |
| `axis`        | `x`: horizontal movement and `scrollLeft` only (Gantt). `y`: vertical movement and `scrollTop` only (Scheduler). `both`: both, with a Euclidean threshold (board). On a single axis, the other axis's members of `PointerDragPoint` stay at the press value (`clientY` or `clientX`) and `0`, and movement on it never activates, reports or auto-scrolls.                                                                                                                                                                                                                                                         |
| `canActivate` | Called once at activation, before capture or any listener changes. The host measures what it needs here (Gantt's day width, Scheduler's hour size, and the zone for N1). `false` ends the session with `cancel`, as both sessions do today for a width or size that is not positive.                                                                                                                                                                                                                                                                                                                               |
| `readZone`    | Called once per animation frame while active, before the auto-scroll step ([section 6](#auto-scroll)). Returns the visible box the 32 px zone is measured from, or `null` for no step that frame. The session keeps no zone between frames.                                                                                                                                                                                                                                                                                                                                                                        |
| `onActivate`  | The drag became active, after capture was requested. The host focuses its item and shows the initial preview.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `onMove`      | While active: once synchronously at activation if the point differs from the press point, then at most once per animation frame, and only when a tracked member of the point differs from the last report (the first comparison is with the press point and zero scroll). Pointer moves, container scroll and auto-scroll all report through it.                                                                                                                                                                                                                                                                   |
| `onFinish`    | Called exactly once when the session ends on its own. `release`: released after activation, with the point at the `pointerup` position and the scroll at that moment. `click`: released while pending (less than the threshold, or a touch released before the hold). `cancel`: any interruption in [section 5](#cancellation). It is never called after `dispose()`.                                                                                                                                                                                                                                              |
| `dispose()`   | Ends the session silently in any phase: listeners removed, timer and frame canceled, capture released, no `onFinish`. Hosts call it on unmount and when they cancel for their own reasons (a record change, the board's `pointerDrag` turning off). It may be called from inside `canActivate`, `onActivate`, `onMove` or `readZone` (Scheduler does so today when the range leaves a dragged event no target). After it, no callback runs and no frame is requested: the session checks that it is still active after each host callback returns. A second call, or a call after the session ended, does nothing. |

The host converts the point into its unit. Gantt computes
`snapDayOffset(point.clientX - event.clientX + point.scrollX, dayWidth, direction)`,
which moves the call, and RTL negation with it, out of the session into
`use-gantt-controller.ts`. The controller reads the direction once at the
press, as today, and uses it for both `snapDayOffset` and the sticky-cell
side of the zone. Scheduler computes
`point.clientY - event.clientY + point.scrollY`, which equals today's
`distance`.

## 4. Activation {#activation}

| Rule                 | Value and behavior                                                                                                                                                                                                                                                                                                                                              |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pointer threshold    | **4 CSS px** (mouse and pen), as in both sessions on `master` (`GANTT_POINTER_THRESHOLD` and `SCHEDULER_POINTER_THRESHOLD`). `x`: `abs(dx) >= 4`. `y`: `abs(dy) >= 4`. `both`: `hypot(dx, dy) >= 4`, so a 3 px by 3 px move (4.24 px) activates on `both` and on neither single axis.                                                                           |
| Lost button          | A pending mouse or pen move with the primary button not held (`(buttons & 1) === 0`) ends with `cancel`, so a release lost outside the window never starts a drag.                                                                                                                                                                                              |
| Touch hold           | **500 ms** from the press, with movement under **8 CSS px** measured by `hypot` on both axes for every `axis`. 8 px or more before the hold ends with `cancel`, so the browser scrolls. A touch released before the hold is a `click`.                                                                                                                          |
| Capture              | On activation the session calls `container.setPointerCapture(pointerId)`, ignoring a throw (the pointer is already gone; its `pointerup` or `pointercancel` ends the session).                                                                                                                                                                                  |
| Touch scroll block   | For a touch session, a non-passive window `touchmove` listener calls `preventDefault()` on cancelable events while active, so neither the page nor the container scrolls under the finger. Before activation scrolling is never blocked; hosts keep `touch-action: pan-x pan-y` on targets. This is in addition to the hosts' own target listeners, which stay. |
| Order at activation  | Clear the hold timer, `canActivate()`, record the scroll origin, add the active listeners, take capture, `onActivate()`, report, request a frame. This is today's order with the two measurements moved into `canActivate()`. Each step after a host callback runs only if the session is still active, because the host may call `dispose()` from inside it.   |
| Per-frame coalescing | Pointer moves while active only request an animation frame. At most one frame is pending; each frame runs the auto-scroll step and one report.                                                                                                                                                                                                                  |

## 5. Cancellation {#cancellation}

Each of these ends the session with `cancel` (or silently for `dispose`),
removes every listener, stops auto-scroll and releases capture:

| Interruption                                                                      | Phases                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Notes                                                                                                                                                                                                                                         |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Escape` (window `keydown`, capture phase)                                        | Active only                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Default-prevented only while active, so an enclosing dialog stays open. A pending press does not listen for it; the key reaches its usual handler.                                                                                            |
| `pointercancel` for the tracked pointer                                           | Pending and active                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                               |
| `lostpointercapture` for the tracked pointer whose target is the container itself | Active only                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | A touch press is implicitly captured by the pressed element. When the container takes capture, that element's loss bubbles to the container and is ignored. Only the container's own loss for the tracked pointer cancels (Scheduler's rule). |
| Window `blur`                                                                     | Pending and active                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                               |
| Page becomes hidden (`visibilitychange` to `hidden`)                              | Pending and active                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |                                                                                                                                                                                                                                               |
| A second touch (`pointerdown` from another touch pointer, window, capture)        | Pending and active                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Any session, including a mouse drag, ends when another touch point goes down.                                                                                                                                                                 |
| `dispose()`                                                                       | Ends the session silently in any phase: listeners removed, timer and frame canceled, capture released, no `onFinish`. Hosts call it on unmount and when they cancel for their own reasons (a record change, the board's `pointerDrag` turning off). It may be called from inside `canActivate`, `onActivate`, `onMove` or `readZone` (Scheduler does so today when the range leaves a dragged event no target). After it, no callback runs and no frame is requested: the session checks that it is still active after each host callback returns. A second call, or a call after the session ended, does nothing. |

The pending phase also ends with `cancel` on touch movement past the slop, a
lost primary button, and `canActivate()` returning `false`
([section 4](#activation)).

**Teardown** on every exit path: mark the session done, clear the hold timer,
cancel the pending frame, remove all listeners, then release capture if the
container holds it. Listeners go first so that releasing capture is not
reported as an interruption. `onFinish` runs after teardown.

**Listener lifetime.** From the press: window `pointermove`, `pointerup`,
`pointercancel`, `blur`, capturing `pointerdown`, and document
`visibilitychange`. Activation adds: capturing window `keydown`, container
`lostpointercapture`, passive container `scroll`, and for touch the
non-passive window `touchmove`. No listener exists before a press or after
the end.

## 6. Edge auto-scroll {#auto-scroll}

- **Zone.** Less than **32 CSS px** (`d < 32`) from an edge of the box `readZone()` returned
  for that frame. On `x` the left and right edges, on `y` the top and bottom
  edges, on `both` all four, each axis independently, so both axes scroll
  near a corner. When the pointer is within 32 px of both edges of an axis,
  the nearer edge wins and the right or bottom edge wins a tie, in either
  direction, as today.
- **Step.** `ceil(16 × min(32, 32 − d) / 32)` CSS px per frame toward the
  edge, where `d` is the distance inside the edge: 0 at exactly 32 px, 1 px
  just inside the zone's inner boundary, **up to 16 px** at the edge, and
  16 px past it.
- **Loop.** A frame applies the step to `scrollLeft` or `scrollTop`, then
  reports. Another frame is requested only if an axis actually moved, so
  scrolling stops at the container's scroll limit, when the pointer leaves
  the zone, and on any exit.
- **Never the page.** The session writes only the container's own scroll
  offsets. It never scrolls the page or an ancestor and never hands off to
  page scrolling.
- **N1, the host supplies the zone.** The session never measures layout.
  `readZone()` is called on each frame. Gantt and Scheduler measure in
  `canActivate()` and return that box on every call, so they keep reading
  the zone once at activation: Gantt's treegrid padding box minus the sticky
  task-list cells (computed style per header cell, in the current direction),
  Scheduler's grid padding box. The board returns its region's padding box
  clipped to the viewport, measured on each call.
- **Scroll by other means.** The container's passive `scroll` listener
  requests a frame, so the reported scroll delta and the host's preview
  follow a wheel, a trackpad or the application scrolling the container
  during a drag, and the release reports what was shown.
- **N2, page scroll is not followed.** The session adds no window or
  ancestor `scroll` listener and has no option for one. A host that must
  follow page or ancestor scroll (the board) adds its own listener and
  re-resolves from the last reported point; the session re-evaluates
  auto-scroll on the next pointer move or container scroll. If the board
  later needs a session hook for this, it is added through this note under
  the board amendment's implementation gate step 1, and measured against the
  `GhostScheduler` fixture.

## 7. Coverage of the board's needs {#board}

The board's [Shared pointer session](/specs/board#board-drag-session)
section, landed in [#840](https://github.com/zprue743/ghostvue/pull/840),
lists what the board relies on from the session. Each item maps to this
contract. The only code Gantt and Scheduler carry for the board is the
`both` branch of the threshold and the step (the exploration's ±0.2 kB
estimate per host).

| The board relies on                                | Covered by                                                          |
| -------------------------------------------------- | ------------------------------------------------------------------- |
| A press on both axes with a Euclidean threshold    | `axis: 'both'`, `hypot(dx, dy) >= 4` ([section 4](#activation))     |
| The 500 ms, 8 px touch hold                        | Touch hold ([section 4](#activation))                               |
| Pointer capture on the region                      | `container` is the capture target                                   |
| Per-frame coalescing                               | `onMove` at most once per frame                                     |
| Raw pointer positions and region scroll deltas     | `PointerDragPoint` on both axes, no unit conversion                 |
| The cancellation list                              | [Section 5](#cancellation), including the region's own capture loss |
| The 32 px, up to 16 px per frame step on both axes | [Section 6](#auto-scroll) with `axis: 'both'`                       |
| Region scroll followed by the session              | The container `scroll` listener                                     |
| Zone through `readZone()` each frame (N1)          | `readZone()` is called once per frame and never cached              |

The board keeps, outside the session: which cards and presses are targets,
target resolution, the preview offset, indicators, the move notice, the
record rules and re-check at release, the click after a drag, measuring its
zone, and following page and ancestor scroll with its own listener (N2).

## 8. Implementation change {#implementation}

One pull request adds `pointer-drag-session.ts` and its test suite, moves
Gantt (`axis: 'x'`) and Scheduler (`axis: 'y'`) onto it, deletes the two old
session files, and updates the Gantt and Scheduler composition sections to
link to this note. It also corrects the sentence in both specs' Mobile and
touch sections that says gesture listeners are registered on activation
([section 9](#verification)). It does not edit the board specification.

The module keeps the five values as named module constants (threshold 4,
hold 500, slop 8, zone 32, maximum step 16), replacing the ten `GANTT_*`
and `SCHEDULER_*` exports; nothing outside the two session files imports
those today. The comments that name the old files,
`use-gantt-controller.ts` line 66 and `use-scheduler-controller.ts` line 74
on `f231518`, are updated to name the new module. The board specification
and the exploration keep naming the old files as history; no script
validates those paths.

**Behavior Gantt picks up.** Scheduler's behavior is unchanged. Gantt gains
Scheduler's two refinements, which are recorded in the pull request:

1. **Following scroll by other means.** During an active gesture, scrolling
   the treegrid by a wheel, a trackpad or the application updates the
   preview without a pointer move, and the release uses the followed scroll.
   Today Gantt picks such scroll up only at the next pointer move, its own
   auto-scroll frame, or release. This matches the Gantt spec's day
   snapping rule, whose delta already "includes chart scroll since
   activation".
2. **Only the container's own capture loss cancels.** A
   `lostpointercapture` that bubbles from the pressed bar or edge (a touch
   press's implicit capture moving to the treegrid) no longer cancels; the
   treegrid's own loss still does. This is a rule change that may not be
   observable: the browser touch test "hold moves the body and resizes each
   edge" passes on `master` with real touch input although Gantt cancels on
   any bubbled loss today. The implementation pull request states whether it
   reproduced such a cancellation on `master` in a browser.

Gantt also reports its preview per pixel to its controller instead of per
whole day, so the controller calls `setPreview` only when the snapped offset
changes, keeping today's preview cost. The controller reads the direction
once at the press, as today.

**Tests the implementation must add.**

- `packages/vue/src/pointer-drag-session.test.ts`, run for each of `x`, `y`
  and `both`: the threshold per axis and by distance (including 3 px by
  3 px), off-axis movement ignored on a single axis, the lost button, touch
  hold at 500 ms and slop at 8 px, `click` before activation, `canActivate`
  returning `false` (cancel, no capture), capture on the container and its
  release on every exit, one `onMove` per frame for several moves, scroll
  deltas, the `scroll` listener, the step at the zone boundary, at the edge
  and past it, the stop at a scroll limit, both axes near a corner,
  `readZone()` called once per frame and `null` meaning no step, no change to
  window scroll, each interruption in each phase it applies to, `Escape`
  default-prevented only while active, the pressed element's bubbled capture
  loss ignored, `dispose()` silent and idempotent, `dispose()` called from
  inside `canActivate`, `onActivate`, `onMove` and `readZone` leaving no
  later callback and no pending frame, `onFinish` called once, the touch
  `touchmove` block (touch sessions only, only while active, only cancelable
  events), the scroll origin taken at activation so scroll between press and
  activation is excluded, a throwing `setPointerCapture` ignored, on `x` a
  vertical container scroll producing no `onMove` (and the reverse on `y`),
  and every listener added being removed on each exit path.
- `packages/vue/src/GhostGantt.test.ts`: "follows chart scrolling by other
  means during a gesture, and stops listening after it", matching
  Scheduler's "follows timeline scrolling by other means during a drag, and
  stops listening after it", in LTR and RTL; a lost-capture case matching
  the one in Scheduler's "cancels on Escape, prevented only while a drag is
  active, and on every interruption", where the bar's bubbled
  `lostpointercapture` keeps the preview and the treegrid's own cancels; and
  "removes its listeners when the chart unmounts mid-gesture" extended to
  assert that the treegrid's `scroll` and `lostpointercapture` listeners are
  removed; and a case where pointer moves within one day do not change the
  preview, which backs "keeping today's preview cost" above.
- The existing Gantt and Scheduler unit and browser suites pass without
  change, apart from the Gantt cases above. No test is skipped or weakened.

**Public API and release.** No public API changes: both sessions and the new
module are private, and no type, prop, event, manifest or docs table
changes. Scheduler needs no Changeset. Because Gantt's first difference above
is visible to its users, the implementation adds a patch Changeset for
`@ghostvue/vue` that describes it. The Changeset names the second difference
only if the pull request reproduced a cancellation on `master`. With no
recorded difference, no Changeset would be needed.

**Bundle size.** Measured with `pnpm size` on `master` at `f231518`:
`GhostScheduler` 50.57 kB of 52.80 kB (96%, 2.23 kB of headroom),
`GhostGantt` 40.49 kB of 44.50 kB, `GhostBoard` 30.11 kB of 33.10 kB, and
the full `@ghostvue/vue` entry 202.11 kB of 222.40 kB. The implementation
reports the same fixtures; the exploration estimated about −0.6 kB for the
full entry and about ±0.2 kB for each host. `GhostBoard` does not change
until it drags. Any budget change needs review.

## 9. Verification against the code {#verification}

Every rule above was checked against `gantt-pointer-session.ts` and
`scheduler-pointer-session.ts` on `master` at `f231518` (323 and 326 lines)
and against the exploration. The only package change since `290ebe5`, where
the exploration's follow-ups were filed, is
[#843](https://github.com/zprue743/ghostvue/pull/843), which touched
`use-gantt-controller.ts` and its tests but neither session file. Differences from the exploration and the
board section, none of which changes its recommendation:

- The two files also differ in how the unit is measured
  (`measureDayWidth` and `measureHourSize`, and Scheduler passing the size to
  `onActivate`), in Gantt's `direction` option (used for RTL snapping and the
  sticky-cell side of the zone), and in how often they report (whole-day
  changes against pixel changes). The exploration groups these under zone
  measurement and unit output; this note moves all of them to the hosts.
- `Escape` is handled only while active in both sessions; during the pending
  phase it is not a cancellation. The exploration's list reads as if it
  applied to both phases.
- Both sessions also cancel a pending press on touch movement past the slop,
  a lost primary button, and an unmeasurable unit. These are not in the
  exploration's cancellation row and are listed in
  [section 5](#cancellation).
- The full-entry budget is now 222.40 kB (the exploration recorded
  200.70 kB at `38b298f`); the size is 202.11 kB at `f231518`. `GhostGantt`
  is 40.49 kB after #843; `GhostScheduler` and `GhostBoard` are unchanged.
- The Gantt spec's [Mobile and touch](/specs/gantt#mobile-and-touch) and the
  Scheduler spec's [Mobile and touch](/specs/scheduler#mobile-and-touch)
  both say gesture listeners are registered on activation; both sessions
  register the pending set at the press and the rest at activation. This
  note does not change that text; the implementation pull request corrects
  both sentences ([section 8](#implementation)).

## 10. Approval {#approval}

Not approved. Approval follows the repository's practice for specifications:
an independent review whose recommended changes are all applied, then a
maintainer's approval recorded in the status line above with a link to the
pull request. Until then, the extraction is not started.
