# Planning move and resize: what Gantt, Scheduler and Board should share (exploration)

**Status:** proposed 2026-12-09, awaiting maintainer review. This note records
worked traces from shipped code and a recommendation; it changes no package
code, public API or specification. The board's
[pointer drag amendment](/specs/board#board-pointer-drag-amendment) stays a
separate proposal and is not edited here. Draft follow-up issues (a
specification, then an implementation) are in the pull request that adds this
note; none is filed.

**Follow-up:** the shared session is specified in
[Shared pointer drag session](/plans/pointer-drag-session).

**Related:** [Gantt gestures](/specs/gantt#gantt-gestures),
[Scheduler dragging](/specs/scheduler#scheduler-dragging),
[timed versus date-only moves](/specs/scheduler#scheduler-gantt-comparison),
[Board traces](/specs/board#board-traces),
[Board pointer drag amendment](/specs/board#board-pointer-drag-amendment)
([#834](https://github.com/zprue743/ghostvue/pull/834)),
[architecture rules](../contributing/architecture-rules.md),
[layout primitives exploration](./layout-primitives.md) (format).

## 1. Question

Three planning views let a person change where an item sits. Each item is an
ordinary record with a stable ID, and the application owns every update:

| Host             | Direct manipulation                                                                                    | Single-action equivalent | Shipped in                                                                |
| ---------------- | ------------------------------------------------------------------------------------------------------ | ------------------------ | ------------------------------------------------------------------------- |
| `GhostGantt`     | Drag a bar to move; drag the start or finish edge to resize                                            | **Edit dates** dialog    | [#801](https://github.com/zprue743/ghostvue/pull/801)                     |
| `GhostScheduler` | Drag a timeline event to move                                                                          | **Reschedule** editor    | [#824](https://github.com/zprue743/ghostvue/pull/824)                     |
| `GhostBoard`     | None. Pointer and touch dragging is a proposal ([#834](https://github.com/zprue743/ghostvue/pull/834)) | **Move to…** dialog      | [#790](https://github.com/zprue743/ghostvue/pull/790) (spec), on `master` |

The question is which parts of input tracking, cancellation, edge scrolling
and focus recovery should be one private implementation, which should be
generalized from the two existing copies, and which should stay with each
host. It also asks what should trigger the extraction, and whether the
recommendation in #834 holds once the board is treated as a third host.

Two constraints come from the shipped specs. Each host keeps its own payload
and snapping: Gantt snaps to calendar days, and Scheduler maps elapsed time to
wall-clock snap targets ([Gantt composition](/specs/gantt#composition),
[Scheduler composition](/specs/scheduler#composition)). Shared private
mechanics are extracted only after two host implementations show the same
behavior and code. No keyboard drag mode and no new public API are in scope.

## 2. Evidence

Every trace below cites the shipped code and at least one test by file and
test name. Sizes are gzip bytes from the `bundleFixture` measurement that
`pnpm size` uses, on a production build of `master` at `38b298f`.

| Host      | Mechanics                                       | Controller                                     | Unit tests                                | Browser tests                       |
| --------- | ----------------------------------------------- | ---------------------------------------------- | ----------------------------------------- | ----------------------------------- |
| Gantt     | `packages/vue/src/gantt-pointer-session.ts`     | `packages/vue/src/use-gantt-controller.ts`     | `packages/vue/src/GhostGantt.test.ts`     | `tests/e2e/ghost-gantt.spec.ts`     |
| Scheduler | `packages/vue/src/scheduler-pointer-session.ts` | `packages/vue/src/use-scheduler-controller.ts` | `packages/vue/src/GhostScheduler.test.ts` | `tests/e2e/ghost-scheduler.spec.ts` |
| Board     | none (dialog only)                              | `packages/vue/src/use-board-controller.ts`     | `packages/vue/src/GhostBoard.test.ts`     | `tests/e2e/ghost-board.spec.ts`     |

The two session files are 323 and 326 lines. A line diff shows that they
differ only in:

- the axis they read (`clientX` and `scrollLeft` against `clientY` and
  `scrollTop`) and the edges of the auto-scroll zone;
- the zone measurement: Gantt subtracts the sticky task-list cells, using
  `getComputedStyle` on each header cell, and Scheduler uses the padding box;
- the output: Gantt imports `snapDayOffset` and reports whole days, and
  Scheduler reports raw pixels for its controller to snap;
- a `scroll` listener that only Scheduler adds, so its preview follows
  timeline scrolling by other means during a drag;
- the lost-capture rule: Gantt cancels on any `lostpointercapture` for the
  pointer that reaches the treegrid, and Scheduler only on the grid's own,
  because a touch press is implicitly captured by the pressed element and
  that element's loss bubbles up when the grid takes capture.

Everything else is the same code: the 4 px pointer threshold, the 500 ms and
8 px touch hold, capture on the host's scroll surface, the cancellation
listeners, the non-passive `touchmove` block after activation, per-frame
coalescing, the 32 px edge zone at up to 16 px per frame, and teardown on
every exit path.

## 3. Traces

Each step records the proposed operation, where focus is, and what the
polite status element announces. "None" in the announcement column means the
status element is not written.

### 3.1 Gantt

Fixture: the [Gantt worked fixture](/specs/gantt#gantt-fixture). Design is
June 1–3 and Build June 4–6. Focus starts in the app's details panel.

**Success (pointer move).**

| Step | Action                    | Proposed operation                                                                                         | Focus                           | Announcement                     |
| ---- | ------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------- | -------------------------------- |
| 1    | Press Design's bar body   | None; the gesture is pending                                                                               | Details panel                   | None                             |
| 2    | Move 4 px right           | Gesture active; preview at offset 0                                                                        | Design's row, without scrolling | None                             |
| 3    | Drag two days right       | Preview June 3–5; the Dates cell reads "June 3 to June 5, 3 days"                                          | Design's row                    | None                             |
| 4    | Release                   | One request: `{ taskId: 'design', intent: 'move', proposed: span June 3–5 }`. The bar shows June 1–3 again | Design's row                    | None; a request is not announced |
| 5    | The app supplies June 3–5 | None                                                                                                       | Design's row                    | "Design: June 3 to June 5."      |

Code: `onGesturePointerDown` and `finishGesture` in `use-gantt-controller.ts`;
activation focus is `moveFocusTo(id)`, which skips the reveal scroll while a
gesture is active. Tests: unit "previews a move, focuses the row on
activation, and emits once on release" and "announces acceptance once for the
task with the outstanding request"; browser "pointer drag: move, start and
finish resize, day snapping, one request on release, click only focuses",
which also asserts that the status is empty after release and that the page
does not scroll. Spec: [Successful move (pointer)](/specs/gantt#gantt-traces).

**Cancellation, external changes, edge scroll and touch.**

| Case                                        | Proposed operation                                                                                  | Focus                                                             | Announcement                                        |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | --------------------------------------------------- |
| `Escape` during a drag of Design            | Preview discarded; nothing emitted                                                                  | Design's row                                                      | None                                                |
| The app changes Build to June 5–7 mid-drag  | Gesture canceled; the bar shows June 5–7; the later release emits nothing                           | Build's row                                                       | "Build changed to June 5 to June 7. Move canceled." |
| The app renames Build, or reorders rows     | Gesture continues on ID `build`; release emits one request                                          | Build's row, wherever it now is                                   | None for the change                                 |
| The app removes Design mid-drag             | Gesture canceled; release emits nothing                                                             | Build's row (next visible row); the empty chart if no row is left | "Design is no longer shown."                        |
| The same removal after focus left the chart | Gesture canceled                                                                                    | Unchanged                                                         | "Design is no longer shown."                        |
| Dragging near the inline-end edge           | The treegrid scrolls itself and the preview extends; leaving the zone, `Escape` or release stops it | Design's row                                                      | None                                                |
| Touch swipe before 500 ms                   | None; the chart or page scrolls                                                                     | Unchanged                                                         | None                                                |
| Touch hold 500 ms, then a second touch      | Gesture active, then canceled                                                                       | The row on activation                                             | None                                                |

Code: `cancelGesture` and `reconcileGesture` in `use-gantt-controller.ts`;
interruption listeners and auto-scroll in `gantt-pointer-session.ts`. Tests:
browser "Escape cancels a drag without emitting, and is not handled
otherwise", "external updates during a drag: date change, rename, reorder,
and removal", "edge auto-scroll: the chart scrolls and the preview advances,
the page never scrolls", and the touch test "swipe before the hold scrolls
and emits nothing; hold moves the body and resizes each edge; a second touch
cancels"; unit "cancels and announces when the dates change mid-gesture,
naming the gesture", "keeps the gesture on the same ID across rename,
reorder, and insertion", "cancels, announces, and recovers focus when the
task is removed", "announces removal but leaves focus alone when it already
left the chart" and "recovers focus to the empty chart when the last task is
removed mid-gesture". Spec: [Cancellation and changes during a
gesture](/specs/gantt#gantt-traces).

**Rejection (touch resize).**

| Step | Action                                | Proposed operation                                                                   | Focus                                                | Announcement                                              |
| ---- | ------------------------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------- | --------------------------------------------------------- |
| 1    | Hold Build's finish edge for 500 ms   | Resize active                                                                        | Build's row                                          | None                                                      |
| 2    | Drag two days right                   | Preview June 4–8                                                                     | Build's row                                          | None                                                      |
| 3    | Release                               | One request: `{ taskId: 'build', intent: 'change-finish', proposed: span June 4–8 }` | Build's row                                          | None                                                      |
| 4    | The app sets a new `taskErrors` entry | None. Build shows June 4–6, the message as text, and `data-invalid`                  | Unchanged: the row, or wherever the planner moved it | "Build not moved: the release freeze starts June 7." once |
| 5    | `Enter`, or a second drag             | Edit dates opens with the message, or a new request clears the error on acceptance   | The editor, then the row                             | As for any request                                        |

Code: the outstanding-request watcher in `use-gantt-controller.ts`. Tests:
browser "rejected drop: authoritative dates, visible and announced reason,
Edit dates and a second drag available" and "late rejection of a dragged edit
leaves focus where the planner moved it"; unit "shows and announces a
rejection without moving focus". Spec: [Rejected edit
(touch)](/specs/gantt#gantt-traces).

**Single-action equivalent.** On Build's row, `Enter` opens "Edit dates:
Build". Save closes the editor, returns focus to the row, and then emits the
same `change-finish` payload as step 3. Browser test: "Edit dates: Enter and
F2 open the editor, Escape and Cancel discard, Save proposes once and the app
accepts". Spec: [Milestone shift](/specs/gantt#gantt-traces).

### 3.2 Scheduler

Fixture: the Scheduler [day fixture](/specs/scheduler#scheduler-fixtures).
Workshop is 9:00 to 10:00 AM, Standup 9:30 to 9:45 AM and Design review 11:00
to 11:30 AM, with 15-minute snapping. Focus starts on an app button outside
the scheduler.

**Success (pointer move).**

| Step | Action                    | Proposed operation                                                                                                   | Focus                             | Announcement                                                      |
| ---- | ------------------------- | -------------------------------------------------------------------------------------------------------------------- | --------------------------------- | ----------------------------------------------------------------- |
| 1    | Press Workshop's body     | None; the drag is pending                                                                                            | Outside button                    | None                                                              |
| 2    | Move 4 px down            | Drag active                                                                                                          | Workshop's row, without scrolling | None                                                              |
| 3    | Drag about two hours down | Preview 11:00 AM to 12:00 PM; the Overlaps cell reads "Overlaps Design review"                                       | Workshop's row                    | None                                                              |
| 4    | Release                   | `requestReschedule` once with original 9:00–10:00 and proposed 11:00–12:00. The row shows 9:00 AM and `data-pending` | Workshop's row                    | None                                                              |
| 5    | The app accepts           | None                                                                                                                 | Workshop's row, followed by ID    | "Workshop moved to 11:00 AM to 12:00 PM. Overlaps Design review." |

Code: `onRowPointerDown` and `finishDrag` in `use-scheduler-controller.ts`.
Tests: browser "pointer drag: snapped preview with overlaps, focus on
activation, one request on release, click only focuses"; unit "previews a
snapped move with its overlaps, focuses the row on activation, and requests
once on release". Spec: [Overlap accepted by one application, rejected by
another](/specs/scheduler#scheduler-traces).

**Cancellation, external changes, edge scroll and touch.**

| Case                                                      | Proposed operation                                                          | Focus                                                  | Announcement                                               |
| --------------------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------ | ---------------------------------------------------------- |
| `Escape`, lost capture, window blur or a hidden page      | Preview discarded; no request; auto-scroll stops                            | Workshop's row                                         | None                                                       |
| Another person moves Workshop to 10:00 AM mid-drag        | Drag canceled; the row shows 10:00 AM; the later release calls nothing      | Workshop's row                                         | "Workshop changed to 10:00 AM to 11:00 AM. Move canceled." |
| The app changes the record in its own `pointerup` handler | Release re-checks the record and cancels instead of requesting              | Workshop's row                                         | "Workshop changed to 10:00 AM to 11:00 AM. Move canceled." |
| Rename, or an event inserted first in `events`            | Drag continues on ID `workshop`; release calls once                         | Workshop's row                                         | None for the change                                        |
| The app removes Workshop mid-drag                         | Drag canceled; release calls nothing                                        | Standup's row (next row), if Workshop's row held focus | "Workshop is no longer shown. Move canceled."              |
| Workshop becomes read-only mid-drag                       | Drag canceled                                                               | Workshop's row                                         | `noLongerEditable`                                         |
| A change to the agenda view                               | Drag canceled                                                               | The event in the agenda                                | None                                                       |
| Dragging near the bottom edge                             | The timeline scrolls itself and the preview extends; the page never scrolls | Workshop's row                                         | None                                                       |
| Touch swipe before 500 ms; hold; second touch             | None and scroll; drag active; canceled                                      | Unchanged; the row on activation                       | None                                                       |

Code: `endStaleDrag`, which runs on every update and again in `finishDrag`,
and the update watcher in `use-scheduler-controller.ts`. Tests: browser
"Escape, lost capture, window blur and a hidden page cancel without a request
and stop auto-scroll", "external updates during a drag: time change, title
change, reorder and removal", "edge auto-scroll: the timeline scrolls and the
preview advances, the page never scrolls", and the touch tests "a swipe
before the hold scrolls and calls nothing; a hold moves; a second touch
cancels" and "holding near an edge scrolls the timeline and advances the
preview while the page stays fixed; edge exit, release and cancellation stop
it"; unit "cancels instead of requesting when the app changes the record in
its own pointerup handler", "cancels on removal with one announcement and
recovers focus, also when focus already left", "cancels with
noLongerEditable when the event becomes read-only or requestReschedule is
unbound" and "cancels silently on a change to the agenda, and continues
across a zone change at the same instant". Spec: [Changes during a
move](/specs/scheduler#scheduler-traces).

**Rejection after a drop, with focus elsewhere.**

| Step | Action                                   | Proposed operation                                                                                        | Focus          | Announcement       |
| ---- | ---------------------------------------- | --------------------------------------------------------------------------------------------------------- | -------------- | ------------------ |
| 1    | Drag Workshop two hours down and release | `requestReschedule` once; the row shows 9:00 AM and `data-pending`                                        | Workshop's row | None               |
| 2    | The planner focuses an app button        | None                                                                                                      | App button     | None               |
| 3    | The app rejects                          | None. Workshop shows 9:00 to 10:00 AM, the reason in its `event-status` part, and `data-reschedule-error` | App button     | The reason, once   |
| 4    | Another drag, or Reschedule              | A new request; it clears the reason                                                                       | Workshop's row | As for any request |

Code: `issueRequest` and the outcome handling in
`use-scheduler-controller.ts`. Tests: browser "rejected drop: authoritative
times, visible and announced reason, Reschedule and another drag available,
focus left outside"; unit "shows a rejected drop on the event, keeps
Reschedule and dragging, and never moves focus".

**Single-action equivalent.** The same move through the Reschedule editor
(`Enter` on the row, Start time "11:00 AM", Save) makes a deep-equal request.
When the application rejects it, the editor stays open with the draft, shows
the reason, and keeps focus, so the planner recovers in the editor. Browser
tests: "keyboard-only reschedule: the team calendar accepts an overlapping
move and focus follows the row" and "room booking rejects an overlapping
move: the editor keeps the draft and focus, and Close leaves the request
outstanding".

### 3.3 Board (Move to…)

Fixture: the [Board worked fixture](/specs/board#board-fixture). To do holds
Fix login, Update docs and Refactor auth; In progress holds Upgrade Vue. The
board has no dragging, so it has no edge scroll and no gesture cancellation.

**Success (cross-column move).**

| Step | Action                                      | Proposed operation                                                                                                                 | Focus                                         | Announcement                              |
| ---- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- | ----------------------------------------- |
| 1    | `Enter` on Fix login's Move to… button      | Dialog opens on To do, current position                                                                                            | Column field                                  | None                                      |
| 2    | Choose In progress, then Before Upgrade Vue | Draft only                                                                                                                         | Position field                                | None                                      |
| 3    | Press Move                                  | `requestMove` once: `{ cardId: 'login', fromColumnId: 'todo', toColumnId: 'doing', placement: { kind: 'before', cardId: 'vue' } }` | Move button, reading "Moving to In progress…" | None                                      |
| 4    | The app accepts                             | Dialog closes; In progress renders Fix login, Upgrade Vue                                                                          | Fix login's Move to… button in In progress    | "Fix login moved to In progress, 1 of 2." |

Code: `confirm` and `settle` in `use-board-controller.ts`. Tests: browser
"cross-column move and empty target by pointer" and, for touch, "same-column
and cross-column moves by touch tap"; unit "moves across columns and into an
empty column with the same request terms". Spec: [Cross-column
move](/specs/board#board-traces).

**Cancellation and external changes.**

| Case                                                    | Proposed operation                                                     | Focus                                                             | Announcement                                        |
| ------------------------------------------------------- | ---------------------------------------------------------------------- | ----------------------------------------------------------------- | --------------------------------------------------- |
| Cancel or `Escape`                                      | None                                                                   | Fix login's Move to… button                                       | None                                                |
| The app removes Add CSV export while its dialog is open | Dialog closes; nothing requested                                       | Crash on save's Move to… button (previous card; no card followed) | "Add CSV export is no longer shown. Move canceled." |
| The card moves to another column by another cause       | Dialog stays open; the draft is kept                                   | Unchanged                                                         | `movedElsewhere`                                    |
| The chosen anchor leaves the column before Move         | Position is re-created empty; Move requests nothing until it is chosen | Unchanged, then Position after Move                               | The Position field error announces itself           |
| The card becomes read-only                              | Dialog closes                                                          | The card element                                                  | "Add CSV export can no longer be moved."            |

Tests: unit "closes an unchanged choice, Cancel and Escape without a
request", "closes and recovers when the card is removed or becomes
read-only", "announces movedElsewhere and keeps the draft when the card moves
by another cause"; browser "missing anchor: Position is re-created empty,
announced, and a new position is required" and "recovery after removal: next
card, previous card, column section and scroll region". Spec: [Missing
anchor](/specs/board#board-traces) and [Cancellation and source card
removal](/specs/board#board-traces).

**Rejection.**

| Step | Action                                                | Proposed operation                                                                              | Focus                           | Announcement                                               |
| ---- | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------- | ---------------------------------------------------------- |
| 1    | On Crash on save, choose Done, End, press Move        | `requestMove` once to `done`, `end`                                                             | Move button                     | None                                                       |
| 2    | The app rejects                                       | Dialog returns to Choosing with the reason in its alert; Crash on save is still first in Triage | Move button                     | "Crash on save needs a fix version before it can be done." |
| 3    | Choose In progress and press Move                     | A new request; the alert clears; on acceptance the dialog closes                                | Crash on save's Move to… button | "Crash on save moved to In progress, 2 of 2."              |
| 3a   | After a rejection that arrives with the dialog closed | None; the reason is shown on the card until its next request                                    | Unchanged                       | The reason, once                                           |

Tests: browser "rejected save: reason shown and announced, dialog stays open,
revise and cancel" and "late rejection stays on the card and reopens in the
dialog"; unit "keeps the dialog open on rejection with the reason, then
revises or cancels" and "keeps a late rejection on the card until its next
request". Spec: [Rejected save](/specs/board#board-traces).

## 4. What the traces show

**The same in all three hosts.**

- A request is made at most once, only for a changed proposal, and is never
  announced; only its outcome is.
- The view never shows a proposal as accepted. After release or Move it shows
  the application's records until the application changes them.
- A rejection never moves focus. The reason is announced once, shown on the
  item, and both paths (dialog or editor, and drag where it exists) stay
  available.
- An external change to the item's relevant fields cancels a drag or refreshes
  a dialog and is announced. A title change or reorder keeps the operation on
  the same ID.
- Removal while the item or its editor owns focus announces it and focuses the
  next item, else the previous item, else a container. Focus that has already
  left the view stays where it is.
- A drag focuses the item on activation, and nothing is announced on
  activation, target change or silent cancellation.

**Where they differ.**

| Aspect                          | Gantt                                | Scheduler                                              | Board                                                 |
| ------------------------------- | ------------------------------------ | ------------------------------------------------------ | ----------------------------------------------------- |
| Outcome model                   | Event plus app-supplied `taskErrors` | Callback returning an outcome                          | Callback returning an outcome                         |
| Relevant change that cancels    | Schedule kind or any date            | Start or end instant                                   | Column (dialog keeps its draft)                       |
| Removal message during a drag   | "Design is no longer shown."         | "Workshop is no longer shown. Move canceled."          | "… is no longer shown. Move canceled." (dialog)       |
| Record re-checked at release    | No (see below)                       | Yes, `endStaleDrag` in `finishDrag`                    | Yes, at Move                                          |
| Preview follows other scrolling | Not until the next pointer move      | Yes, through a `scroll` listener                       | n/a                                                   |
| Recovery container              | Empty chart                          | Empty grid; day heading or agenda region in the agenda | Column section; scroll region when the column is gone |

**Gap found by reading the Gantt code.** `finishGesture` in
`use-gantt-controller.ts` checks only that the task still exists and is
editable before it emits, and computes the proposal from the schedule
captured at the press. If an application changes the task's dates in place
(a reactive record) in its own `pointerup` handler, the release runs before
the update watcher, and Gantt can emit a request built from the old dates,
where the Gantt spec says the gesture cancels and the release emits nothing.
Scheduler covers this case with `endStaleDrag` at release and its unit test
"cancels instead of requesting when the app changes the record in its own
pointerup handler". No Gantt test covers it, and it was not reproduced in a
browser for this note. It is a controller rule, not session mechanics, so it
is listed as a Gantt follow-up, separate from any extraction.

## 5. Where target validation, snapping and ordering belong

| Rule                        | Gantt                                                                                    | Scheduler                                                          | Board                                                                                   | Owner                          |
| --------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------- | ------------------------------ |
| Which items take a drag     | Editable span or milestone; an edge only inside `range`; a body only with a valid offset | Editable, non-pending, shown, with a valid drag range              | Movable, `requestMove` bound, no outstanding request (and, if approved, no dialog open) | Each component                 |
| Pointer position to a value | Whole calendar days, `Math.round(delta / dayWidth)`, negated in RTL                      | Elapsed minutes, snapped to wall-clock targets in the display zone | A column and a placement from rendered boxes (proposed)                                 | Each host                      |
| Clamping                    | Offset clamped to `range`, never changing duration                                       | The same rule on an elapsed axis                                   | None; any column and position is a target                                               | Each host, same rule           |
| Unchanged proposal          | Same schedule                                                                            | Same start instant                                                 | Same column and position                                                                | Each host                      |
| Business policy             | Freeze dates, dependencies: app rejection                                                | Room booking, overlaps: app rejection                              | Fix version, permissions: app rejection; capacity: app `describeMove` notice            | Application                    |
| Ordering                    | The app's task order and hierarchy                                                       | Display order by time, computed by the component                   | The app's card order; `before` names a card in the target column                        | App records, component display |

Unit conversion and snapping are host rules, as the Gantt and Scheduler specs
already require. The only rule with the same shape in two hosts is range
clamping, and the
[comparison in the Scheduler spec](/specs/scheduler#scheduler-gantt-comparison)
sets the evidence that would justify a common calculation: the same inputs
and output, the shared scenarios passing with it, and either copy replaceable
by the other with no test change. Neither host has such a function today, so
nothing here moves.

## 6. Position on #834's recommendation

The board amendment
([Shared pointer session](/specs/board#board-drag-session), decisions PD9 and
PD10) proposes to generalize the two sessions into one private module,
`packages/vue/src/pointer-drag-session.ts`, for an axis of `x`, `y` or both,
reporting raw positions and scroll deltas, extracted first with no intended
behavior change, and to auto-scroll the board's region on both axes with the
zone read each frame.

**Agree with generalizing, with two narrowings and one change of sequence.**

Reasons to agree:

1. **Same code.** Section 2 shows that the two files differ only by axis, zone,
   unit output and two refinements. A third copy would repeat about 320 lines.
2. **Same behavior.** The browser suites assert the same mechanics on both
   hosts: the pointer threshold and click, `Escape` and other interruptions,
   confined edge scroll, touch hold and swipe, and a second touch (test names
   in section 3). That meets the two-host condition in the Gantt and
   Scheduler composition sections for listener and lifecycle code, without
   the board.
3. **Units stay with hosts.** A session that reports raw pixels moves no unit
   calculation. Gantt's `snapDayOffset` call moves from its session into its
   controller, as Scheduler already does.
4. **The board's needs are mechanical.** A Euclidean threshold, a two-axis
   step and a four-edge zone are parameters of the same loop, not new
   behavior.

Narrowings:

- **N1. The host supplies the zone, and the session never measures layout.**
  Gantt's zone reads computed style for every sticky header cell; reading it
  on every frame would add style reads to each frame of every Gantt drag. The
  board needs a zone clipped to the viewport each frame. A `readZone()`
  callback, called each frame, lets Gantt and Scheduler return the value they
  measured at activation and lets the board measure. The session then holds
  only the step function.
- **N2. Page-scroll following is the board's own.** The shared session
  follows the container's scroll, as Scheduler does today. The board adds a
  window `scroll` listener itself, or through an option that Gantt and
  Scheduler leave off, so their bundles and listener counts do not grow.

Change of sequence: #834 makes the extraction step 1 of the board's
implementation gate, so it waits for the board amendment's approval. The
two-host condition is already met, and the extraction has value without the
board: one session test suite, and Gantt gains Scheduler's two refinements.
This note recommends a separate specification and implementation for the
extraction, started by the trigger in section 7. If the board amendment is
approved, its step 1 becomes "build on the extracted session"; if it is
declined, the extraction still stands. Editing the amendment is left to its
own review.

One qualification of "no intended behavior change": Gantt picking up
scroll-following and the container-only capture rule is observable. Gantt has
no test for either today, so the extraction must add Gantt cases matching
Scheduler's unit tests "follows timeline scrolling by other means during a
drag, and stops listening after it" and the implicit touch-capture case in
"cancels on Escape, prevented only while a drag is active, and on every
interruption", and record the difference in its pull request. The amendment
already says this; the point here is that the tests are missing, not only the
note.

The rest of the amendment's drag contract is consistent with the traces in
section 3: activation focusing the item (PD7), no keyboard drag mode and no
announcements while dragging (PD8), and edge scrolling confined to the one
region (PD10). This note takes no position on PD1 to PD6, which are board
product decisions.

**Bundle impact.** Since #834 merged, `master` changed only by #836 (diagnostic
code block markers in comments and tests). The re-measured figures equal the
amendment's, so its prototype estimates stand. The two-axis prototype is not
on `master` and was not re-measured.

| Fixture                                    | In #834   | `master` at `38b298f` | Budget    |
| ------------------------------------------ | --------- | --------------------- | --------- |
| `@ghostvue/vue` full entry                 | 186.09 kB | 186.09 kB             | 200.70 kB |
| `GhostBoard`                               | 30.11 kB  | 30.11 kB              | 33.10 kB  |
| `GhostGantt`                               | —         | 40.47 kB              | 44.50 kB  |
| `GhostScheduler`                           | —         | 50.57 kB              | 52.80 kB  |
| Gantt session alone (with `snapDayOffset`) | —         | 1.31 kB               | —         |
| Scheduler session alone                    | —         | 1.12 kB               | —         |
| Both sessions together                     | 1.93 kB   | 1.93 kB               | —         |

`GhostScheduler` is at 96% of its budget, with 2.23 kB of headroom. That is
the main reason for N1 and N2: the shared session must not carry board-only
code into the Scheduler fixture.

## 7. Recommendation {#recommendation}

| Concern             | Decision           | What                                                                                                                                                                                                                  | Bundle impact                                                                                                                       |
| ------------------- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Input tracking      | **Generalize**     | Pending phase, 4 px threshold per axis or by distance for both, 500 ms and 8 px touch hold, capture on the host surface, per-frame coalescing, release, click and cancel results, touch scroll block after activation | Full entry about −0.6 kB; Gantt and Scheduler fixtures about ±0.2 kB (estimated in #834); no change for `GhostBoard` until it drags |
| Input tracking      | **Keep local**     | Which items and parts are targets, press filtering (edges, buttons, interactive descendants), pixel to unit, snapping, clamping, preview rendering                                                                    | None; nothing moves                                                                                                                 |
| Cancellation        | **Generalize**     | `Escape` (prevented only while active), `pointercancel`, the container's own lost capture, blur, hidden page, second touch, dispose on unmount; part of the session above                                             | Included above                                                                                                                      |
| Cancellation        | **Keep local**     | Which record changes cancel, their messages, and re-checking the record at release (a rule every host follows; Gantt needs it added)                                                                                  | None                                                                                                                                |
| Edge scrolling      | **Generalize**     | The 32 px zone, up to 16 px per frame step, the frame loop, the stop at a scroll limit, never the page, on one or both axes                                                                                           | Included above                                                                                                                      |
| Edge scrolling      | **Keep local**     | Zone measurement through `readZone()` (N1); page-scroll following for the board (N2)                                                                                                                                  | None for Gantt and Scheduler                                                                                                        |
| Focus recovery      | **Keep local**     | The three `recoveryTarget` functions (171 B, 278 B and 246 B alone) share "next, else previous, else container" but differ in scope (visible rows, a day, a column) and container                                     | Sharing would move about 20 lines and save well under 0.2 kB in the full entry only; each component still carries it                |
| Focus on activation | **Keep local**     | One call in each host: the row in Gantt and Scheduler, the Move to… button on the board                                                                                                                               | None                                                                                                                                |
| Announcements       | **Keep local**     | Status elements and queues follow each host's outcome model (display order in Gantt, settle order on the board)                                                                                                       | None                                                                                                                                |
| Scenarios           | **Share as tests** | The behavior cases in each spec's composition section stay the common checklist; the session gets one unit suite run per axis                                                                                         | None                                                                                                                                |

**Trigger for extraction.** Extract the session at the first of:

1. the next change to the mechanics in either session file (listeners,
   cancellation, capture or auto-scroll), including bringing Gantt's copy
   level with Scheduler's scroll-following and capture rule, so that the
   change is made once instead of in two copies; or
2. approval of the board pointer drag amendment, which would otherwise need a
   third copy.

Focus recovery, record reconciliation and unit mapping stay with their hosts
until a fourth host needs a function with the same inputs and outputs, by
the evidence rule in the
[Scheduler comparison](/specs/scheduler#scheduler-gantt-comparison).

### Decisions needed

- Approve generalizing the session with N1 and N2.
- Approve a separate extraction specification that does not wait for the
  board amendment.
- Decide whether Gantt's missing release-time re-check (section 4) is fixed
  as a Gantt bug, before or with the extraction.
