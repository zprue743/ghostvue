# GhostBoard

`GhostBoard` is a headless issue board. It renders the columns and cards your
app supplies and lets people move a card with a named **Move to…** action that
works the same with a keyboard, a pointer, or touch. The board never decides
an order: it asks your app to make a move, and your app answers with an
outcome after it has saved and applied it, or with a reason it was not made.

Import `GhostBoard` from `@ghostvue/vue`. It is headless, so it ships
structure, ARIA and the move flow but no layout. On a page themed with
`@ghostvue/themes`, import the opt-in recipe
`@ghostvue/themes/recipes/board.css` to get the column layout, the card frame
and its states, as the first example does; otherwise bring your own CSS
through the [styling hooks](#advanced-styling). The full contract is the
[GhostBoard specification](/specs/board).

<GhostExample id="board/triage" />

Press **Move to…** on a card, choose a column and a position, and press
**Move**. Moving **Fix login** before **Refactor auth** slides it up To do with
the motion tokens. **Teammate ranks Fix login 4th** applies another update
while that animation runs: the card turns toward its new place from wherever
it is on screen, keeps focus on its button, and the page announces the new
position. A card moved to another column appears there at once. Moving
**Crash on save** to Done is rejected, and the reason stays in the dialog.

## Why the board requests and the app orders {#requests}

Your app owns the records, their order, permissions and persistence. The
board reads `columns` and `cards` by reference and never sorts, clones or
mutates them. Columns render in `columns` order, and each column's cards in
`cards` array order, filtered by `columnId`. A card's position is 1-based among
the cards supplied for its column.

A move is described in stable IDs, never indexes:

```ts
interface BoardMoveRequest {
  cardId: string
  fromColumnId: string
  toColumnId: string
  placement: { kind: 'before'; cardId: string } | { kind: 'end' }
}
```

The same terms cover a reorder within a column, a move before a card in
another column, and a move into an empty column. `before` never names the
moving card.

## Wire `requestMove` to a save {#request-move}

Binding `requestMove` makes the board movable. Without it no card offers Move
to…, and `movable: false` turns it off for one card. The board calls
`requestMove` once per confirmed, changed choice and never for Cancel,
`Escape`, an incomplete choice or the card's current position.

```ts
async function requestMove(
  request: BoardMoveRequest,
): Promise<BoardMoveOutcome> {
  const result = await api.moveIssue(request)
  if (!result.ok) return { status: 'rejected', message: result.reason }
  issues.value = applyMove(issues.value, request)
  return { status: 'accepted' }
}
```

On the server, check the request against the current records with
[`@ghostvue/core/board`](../tooling/core.md#board). It uses the same rules as the
dialog.

**Apply the move before you answer.** Update your records before, or in the
same tick as, returning `{ status: 'accepted' }`. The board waits for the next
DOM update, reads where the card is now, focuses its Move to… button there,
and announces "Fix login moved to Done, 1 of 1." If you refetch after saving,
resolve only after the refetched records are applied. Development builds warn
when an accepted card has not moved.

A synchronous return is handled like a settled promise. A throw, a rejected
promise or a value that is not an outcome is treated as a rejection with
`messages.moveFailed`.

While a request is outstanding the Move button shows "Moving to Done…" and
the secondary button reads **Close**. Closing does not cancel the request: the
card shows the pending text, and Move to… on it reopens the pending dialog.
Requests for different cards are independent and may settle in any order.

<GhostExample id="board/move-to" />

## Rejections {#rejections}

Return `{ status: 'rejected', message }` with a complete, localized sentence.
If the dialog is still open, it stays open with the choice kept and the reason
in an alert that is announced once. The user can revise and press Move
again, or cancel. If the user had already closed the dialog, the reason is
announced and stays on the card (`moveError` in the `card` slot,
`data-move-error` on the card) until the next request for it.

## Optimistic updates and fresh records {#optimistic}

Optimistic display is app state. You can move the card in your records when
the request is made and restore it on rejection; the board renders whatever
`cards` holds. Fresh records can arrive at any time, including changes from
other people. The board renders them immediately, keeps focus on the same
card by ID, and never treats them as an outcome.

While the dialog is open, records keep its options live. If the card named by
a **Before** placement leaves the chosen column, the Position field is
re-created empty with "Update docs is no longer in To do. Choose a new
position." and Move does nothing until a new position is chosen.

## Filtered views {#filtered-views}

The board knows only the cards it is given. A placement names a supplied card
or the end of the supplied cards. When you show a filtered subset, decide what
**End of column** and **Before** mean in your full order (for example, after
the last shown card) and tell your users.

## Suggested placement and move notices {#suggestions}

`suggestPlacement({ card, toColumn })` picks the initial position each time a
column is chosen, for example before a neighbor your app remembered. An
invalid suggestion falls back silently to the card's current position in its
own column and to the end of any other column.

`describeMove(request, card)` returns guidance for the current choice, such
as a work-in-progress or capacity warning, shown above the buttons with its
`tone`. It re-runs reactively when the choice or the state it reads changes,
is announced when its message appears or changes, and never blocks the move.
Keep it synchronous and free of side effects.

### Plan a sprint {#sprint-planning}

The board knows columns and cards, not sprints. In this example the page owns
Sprint 12's membership and order, each person's available hours, milestone
targets, and the Backlog neighbor each issue had when it left.

<GhostExample id="board/sprint-planning" />

Move **Add CSV export** to Sprint 12. Position starts at **End of column**,
and you can choose **Before Refactor auth** instead. Before you confirm,
`describeMove` warns that Maya would have 14 of 12 hours (2 hours over) and
that the Reporting beta milestone targets June 12 while Sprint 12 ends June 19. Move still works, and Cancel leaves the board and the workload table as
they were. After the move, the card shows both dates to review; the page does
not claim the issue will miss its milestone. **Update docs** has no assignee,
so it is listed in the **Unassigned work** row while it is in the sprint.

**Return to backlog…** in a card's **More** menu calls
`openMove(card.id, { toColumnId: 'backlog' })`. `suggestPlacement` returns
`before` the issue that followed it in Backlog, so the dialog opens on
**Before Fix login**. If Fix login has already left Backlog, the board falls
back to **End of column**. If it leaves while the dialog is open, Backlog
stays selected and Position asks for a new choice.

## Limit a column and move cards faster {#limits}

A card limit, a shortcut and moving several cards at once are your app's own
rules and controls. The board already has what they need.

<GhostExample id="board/limits" />

**One rule for every path.** In progress takes two cards. `limitReason` answers
whether cards fit, and everything asks it. The `columnHeading` slot shows
"2 of 2 cards". `describeMove` warns while the user is still choosing or dragging,
and `requestMove` rejects the move with the same reason, because the column can
fill up while the dialog is open. A reorder adds no card, so a full column still
allows it.

**A shortcut.** Move **Fix login** with `Alt`+`Shift` and an arrow key. The board
takes no keys of its own, so the page listens on a wrapper and reads
`data-card-id` from the card that the key was pressed in. It then changes its own
records. The board keeps focus on the same card by ID, also in another column.
This move did not go through `requestMove`, so the page announces it with
`announce()`. If you save before you change your records, ignore the shortcut while
your own save for that card is running. Tell people about the keys, and keep
**Move to…** on the card for everyone who does not use them.

**Several cards.** The checkboxes in the `card` slot and the menu belong to the
page. It moves all selected cards in one change, or none of them when they do not
fit, and announces the result once. The cards stay selected, so the menu button
stays enabled and keeps focus.

## Add cards from a column footer {#quick-add}

The `columnFooter` slot renders after the cards of every expanded column, also an
empty one. Put a quick-add form, a load-more button or the column's own actions
there. The board creates nothing: your form adds the record to `cards` with
the column's ID, or shows its own error.

<GhostExample id="board/quick-add" />

Type a title in **New card in To do** and press `Enter`. The page appends a card
with a new, stable ID to a new array, empties the field and keeps focus in it, so
the next card can be typed at once. It then calls
`announce("Write tests added to To do, 3 of 3.")`. To move focus to the new card
instead, call `focusCard(id)` after `nextTick`. In progress takes two cards, so
adding to it while it is full shows the reason under the field and changes no
records.

`Alt`+`Shift` with an arrow key moves the focused card, as in the
[limits example](#limits). The board keeps focus on the card by ID, also on a
card added a moment ago. A move into a full column, by the shortcut or by
**Move to…**, is refused with the same reason: the card stays where it was and
keeps focus.

The footer is outside the card list, so a screen reader's list count stays the
card count, and outside every card, so pressing it never starts a drag. A card
dropped over a footer goes to the end of that column. The board gives the
footer no name and no keys; its controls come after the column's last card in
the `Tab` order. Without the slot, the board renders no footer element.

## Collapse and reorder columns {#columns}

<GhostExample id="board/columns" />

**Collapse.** Pass `v-model:collapsed-columns` with an array of column IDs, also an
empty one, and every column gets a toggle after its heading. A collapsed column
keeps its heading and count; its cards, its empty content and its footer are not
rendered. Use `default-collapsed-columns` when your app does not need the state.

```vue
<GhostBoard v-model:collapsed-columns="collapsed" … />
```

A collapsed column still takes cards. **Move to…** lists it with all its positions,
and a card dropped on it goes to its end. In the example, move **Fix login** to
Done: the page announces "Fix login moved to Done, 2 of 2.", and focus goes to
**Cards in Done**, because the card itself is hidden. The same happens when an
update moves a focused card into a collapsed column, or when your app collapses the
column that has focus. A rejection that arrives for a hidden card is announced, and
its reason is on the card once the column is expanded.

Nothing expands by itself, so `focusCard` and `openMove` return `false` for a hidden
card. **Go to Add CSV export** expands the column first:

```ts
collapsed.value = collapsed.value.filter((id) => id !== card.columnId)
await nextTick()
board.value?.focusCard(card.id)
```

State inside a card's content is lost when its column collapses, so keep drafts in
your records. If you remember collapsed columns in the browser, set them after
mounting, or keep them in a cookie, so that the server renders the same columns.

**Reorder.** The order of the columns is your `columns` array. The example puts two
buttons in the `columnFooter` slot. Each one changes the array and calls
`announce("In progress is now column 2 of 4.")`, and the board keeps focus on the
pressed button while its column moves. Use `aria-disabled` instead of `disabled` for
the first and last column, because a disabled button loses focus. Keep the buttons
out of the `columnHeading` slot, where their text would become part of the column's
name. A collapsed column has no footer, so expand it to move it.

**Restore.** Both are plain data. Save the two arrays to bring back someone's view,
and drop saved IDs that no longer name a column from the order. **Reset columns**
sets both back.

## Show teams as lanes {#lanes}

Lanes split one board into rows, such as one for each team or priority. Every lane
shows every column, and a card can move to another lane. **Your app must save
`toLaneId` too.** With lanes, every request has it, and a `requestMove` that saves
only the column loses the change of team.

<GhostExample id="board/lanes" />

```vue
<GhostBoard
  aria-label="Work by team"
  :columns="columns"
  :cards="issues"
  :lanes="teams"
  :card-lane="(issue) => issue.teamId"
  :request-move="requestMove"
/>
```

`lanes` is your array of `{ id, title }`, in the order you want. `cardLane` returns the
lane of a card from your own record, so the same board can switch from teams to
priorities without new cards.

```ts
async function requestMove(request: BoardMoveRequest) {
  await api.moveIssue(request.cardId, {
    status: request.toColumnId,
    team: request.toLaneId,
    placement: request.placement,
  })
  // …
}
```

- **Move.** The dialog starts with **Lane**, then Column and Position. In the example,
  move **Fix login** to Team B: the page announces "Fix login moved to To do in Team B,
  2 of 2." A drop does the same in the lane under the pointer. Then move **Update docs**
  to Team B: the team has three cards by then, so the dialog warns, and the move is
  refused with the reason.
- **Order.** Positions and counts are those of the column in its lane. `end` means after the
  last card of that column in that lane, so insert the card there and not at the
  end of the whole column.
- **Text.** `currentPosition`, `moved` and `movedElsewhere` get the lane as `position.lane`, and
  `pending`, `columnToggleContext` and `anchorLeft` as their last argument. If you replaced
  one of them, add the lane to it.
- **Your own rules.** `describeMove` finds `toLaneId` in the request, `suggestPlacement` gets
  `toLane`, and the column slots get `lane`. `openMove(id, { toColumnId, toLaneId })` opens
  the dialog on a lane; without `toLaneId` it is the card's own.
- **Cards without a lane** are not shown, and development builds warn. Add a lane such as
  "No team" for them. To hide a lane, leave it out of `lanes`.
- **Collapsed columns** collapse in every lane at once. Each lane has its own toggle.
- **Swap the teams** changes the order of the array and calls `announce`. The board has
  no control for it.

The heading of a lane is at `heading-level`, and the headings of its columns are one level
deeper. Use one board with lanes instead of two boards beside each other: cards cannot be
dragged from one board to another.

## Link a schedule to the board {#schedule-round-trip}

A board card and a scheduled task are often the same piece of work seen from
two places. Neither `GhostBoard` nor [`GhostGantt`](./gantt.md) knows about
the other: in this example the page owns the link from each task ID to its
card ID, both views' filters, and where to go back to.

<GhostExample id="board/schedule-round-trip" />

The schedule starts on **This sprint**. Select **Fix login** with `Space` and
press **Show on board**. The board has two cards called Fix login, and the
task's ID differs from its card's, so the page resolves the link by card ID
only. **Teammate renames Maya's Fix login card** shows that a new title does
not break it.

The board opens on **Assigned to me**, which hides Maya's card. The board only
renders the cards it is given, so the page explains why the card is missing
and offers **Show card anyway**. Revealing adds that one card back to `cards`
at its place in the full order, so it appears in its real column and position
with a **Shown outside filter** label, and `focusCard` moves focus to its
Move to… button and scrolls it into view. The filter, the other cards, the
open details and the selection stay as they were. **End reveal**, choosing
another filter, or leaving the board ends the reveal, and the next visit
starts without one.

**Back to schedule** restores the schedule's filter and calls
`focusTask(id)` on the chart. **Teammate reorders the schedule** moves Fix
login while you are on the board; focus still returns to Fix login, at its new
position.

## Show one set of issues in several views {#several-views}

The example below goes one step further: the same issues in a chart, on a board
and in a schedule, with Back and Forward between them. GhostVue has no
component or composable for this. The page is about 100 lines of its own, and
the rules in them are what matters.

<GhostExample id="board/one-issue-several-views" />

Focus a bar of the chart and press `Enter`, then press **Show in schedule** on
the card. Press **Back** twice to return the same way.

1. **The address holds the view, the filter and the issue's ID.** The selection
   and the scroll position go into the history entry instead: they are for the
   way back, and not for a person who gets the link.
2. **Issues are found by ID.** Two issues here are called Fix login, and
   **Rename and move the issue** changes the title and the place of the open
   one. Back still returns to it.
3. **Restore in this order:** the filter, the issues, the view, the selection,
   then focus, after one `nextTick()`. `focusPoint`, `focusCard` and
   `focusTask` each take the ID, scroll to it, and return `false` when it is
   not there.
4. **Ignore late answers.** All issues take longer to load here than your own.
   Choose **All issues** and then **My issues** at once: the first answer comes
   last, and the page drops it.
5. **Focus always has a place to go:** the issue; the button that shows it, when
   the filter hides it; or the heading of the view, when the issue is gone. The
   heading refers to the message with `aria-describedby`, so that the two are
   read together.
6. **Name the filter that hides an issue,** and offer to show it. Do not change
   the filter on your own.
7. **Say the same for a removed and a restricted issue.** A different message
   would tell that the restricted one exists.
8. **An open issue comes before the old scroll position.** The position is only
   restored when focus goes to the heading.

### Use the browser's history {#browser-history}

The example keeps a history in memory, so that it does not change the address of
this page. Its `history` prop takes another one. This one uses the browser's:

<<< @/../apps/playground/src/issue-history.ts

A router such as Vue Router changes the address itself, and only after the call
has returned. Load the issues in a watcher of its route there. The rules stay
the same.

## Open Move to… from an app menu {#open-move}

`openMove(id, initial?)` on the template ref opens Move to… as the card's
button does, so a menu item or shortcut can start a move. The triage example's
**Return to Triage…** item calls
`openMove(card.id, { toColumnId: 'triage' })`. The user still confirms, and
closing returns focus to the card's Move to… button.

| Method               | Description                                                                                                         |
| -------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `focusCard(id)`      | Focuses the card's Move to… button, or the card when it has none, and scrolls it into view. `false` when not shown. |
| `openMove(id, init)` | Opens Move to… with an optional destination. `false` when the card is not shown or movable, or a dialog is open.    |
| `announce(text)`     | Sends a polite message through the board's status element, or the dialog's while it is open.                        |

## Drag cards {#drag}

People can drag movable cards with a mouse, pen or touch, beside
**Move to…**. Dragging is on by default (`pointerDrag` is `true`). The
board moves nothing on screen itself: the [theme recipe](#theme-recipe)
styles the drag, and a board without it needs the
[drag hook CSS](#drag-hooks), or a drag works but shows nothing. Set
`:pointer-drag="false"` to keep a board without dragging.

```vue
<GhostBoard
  aria-label="Triage board"
  :columns="columns"
  :cards="issues"
  :request-move="requestMove"
  :pointer-drag="false"
/>
```

A drop ends in the same `requestMove` call as **Move to…**, with a
`BoardMoveRequest` built from the records current at release, and the
outcome is handled the same way. There is no confirmation step: the card
shows "Moving to Done…" until your app answers. If the drop target had a
`describeMove` notice, the notice is shown in the card's `move-status`
while dragging and announced once after the request. Release outside the
board, over the card's current position, or after `Escape` requests nothing.

- **What drags.** The whole surface of a movable card, except its Move to…
  button and any link, button, form control, `summary`, editable or
  focusable element in your `card` slot; a press there keeps its own
  behavior. A mouse or pen drag starts after 4 px of movement, a touch drag
  after a 500 ms hold (moving 8 px first scrolls instead). Movable cards get
  inline `touch-action: pan-x pan-y`, `user-select: none` and
  `-webkit-touch-callout: none`, so card text is not selectable and a long
  press opens no menu.
- **Focus.** Activation focuses the dragged card's Move to… button, and an
  accepted drop keeps focus on it in its new column.
- **Clicks.** The click that ends a drag never reaches your slot content, so
  a click handler or link on the card does not run. A press without
  movement is an ordinary click.
- **Live records.** If your records move, remove or lock the dragged card
  during a drag, the drag is canceled and announced, as for an open dialog.

**Keep a part of the card out of the drag.** Stop the press in your slot
content, and make its text selectable again if you want people to select it:

```vue
<template #card="{ card }">
  <span class="issue-key" @pointerdown.stop>{{ card.key }}</span>
</template>

<style>
.issue-key {
  user-select: text;
}
</style>
```

### Style the drag hooks {#drag-hooks}

The [theme recipe](#theme-recipe) styles every drag hook. Without it, the
board moves nothing on screen itself. While a drag is active the root
and the dragged card get `data-dragging`, and the card gets
`--ghost-board-drag-x` and `--ghost-board-drag-y`, the offset in CSS pixels
that keeps the point you pressed under the pointer. Move the card with the
`translate` property, which leaves the board's own reorder `transform` free.
The drop target is marked on existing parts: the column gets
`data-drop-target`, then either the card the dragged one would go before gets
`data-drop-before`, or the column gets `data-drop-end`. While a target has a
notice, the dragged card and the column get `data-drop-notice` with its tone.

Draw indicators with pseudo-elements that take no layout space, so showing
one never moves the cards it is measured against. The minimal rules:

```css
.my-board [data-part='column'],
.my-board [data-part='card'] {
  position: relative;
}

.my-board [data-part='card'][data-dragging] {
  translate: var(--ghost-board-drag-x) var(--ghost-board-drag-y);
  z-index: 1;
}

.my-board [data-part='column'][data-drop-target] {
  outline: 2px dashed Highlight;
}

.my-board [data-drop-before]::before,
.my-board [data-part='column'][data-drop-end]::after {
  border-block-start: 2px solid Highlight;
  content: '';
  inset-inline: 0;
  pointer-events: none;
  position: absolute;
}

.my-board [data-drop-before]::before {
  inset-block-start: -0.25rem;
}

.my-board [data-part='column'][data-drop-end]::after {
  inset-block-end: 0.25rem;
}
```

The [examples](#request-move) on this page style the hooks with their own
CSS in the same way, including a color for each `data-drop-notice` tone.

### Give the region a block size {#drag-block-size}

Near an edge of the region a drag scrolls it toward that edge, on both
axes. The region scrolls only where it overflows: in the default layout,
and with the theme recipe, it grows with the page and scrolls only
sideways, and a drag never scrolls the page. A touch user
then cannot reach a card below the fold by dragging; **Move to…** still
can. Give the region a block size so both axes work:

```css
.my-board [data-part='region'] {
  max-block-size: min(70vh, 40rem);
  overflow: auto;
}
```

## Keyboard {#keyboard}

The board adds no keys of its own, and there is no keyboard drag mode:
**Move to…** is the keyboard path. During a pointer drag, `Escape` cancels
it. Every control is in the normal `Tab`
order: the scroll region, then for each column, its
[toggle](#columns) if it has one, each card's own content
followed by its Move to… button, then the controls in the column's
[footer](#quick-add). A collapsed column has only its toggle.

| Context                | Key                                           | Behavior                                                                  |
| ---------------------- | --------------------------------------------- | ------------------------------------------------------------------------- |
| Scroll region          | Arrow keys, `PageUp`/`PageDown`, `Home`/`End` | Native scrolling.                                                         |
| Column toggle          | `Enter`, `Space`                              | Hides or shows the column's cards. Focus stays on the toggle.             |
| Move to… button        | `Enter`, `Space`                              | Opens the dialog with focus on Column, or on Lane with [lanes](#lanes).   |
| Dialog                 | `Tab` / `Shift+Tab`                           | Moves within the dialog.                                                  |
| Dialog                 | `Escape`                                      | An open list closes first; then Cancel, or Close while a move is pending. |
| Lane, Column, Position | Select keys and type-ahead                    | As in [`GhostSelect`](./select.md). Position type-ahead uses card titles. |
| Move, Cancel, Close    | `Enter`, `Space`                              | Activate.                                                                 |

## Accessibility {#accessibility}

- Move to… works the same for every input: a single tap or click, the same
  dialog, no drag, hold or precise gesture. With `pointer-drag`, dragging is a
  faster extra path for pointer and touch users; it announces only its
  outcome (and a move notice after a drop), and Move to… stays the keyboard
  and screen reader path.
- Name the board with `aria-label` or `aria-labelledby`; it goes to the scroll
  region, which is focusable so keyboard users can scroll it. Columns are
  sections named by their headings, and cards are list items, so screen
  readers can move by heading and read positions from the list.
- Each Move to… button reads "Move to… Fix login" and is described by the
  card's pending text or late rejection.
- Each column toggle reads "Cards in To do" and has `aria-expanded`. Pressing it
  announces nothing else.
- With [lanes](#lanes), each lane is a section named by its heading. A column in it is
  named by both headings, such as "To do 2 cards Team A", and its toggle reads "Cards in
  To do in Team A".
- Outcomes are announced, requests are not. While the dialog is open,
  announcements go through a status element inside it, because a modal
  dialog hides the page from some screen readers.
- On large boards, add your own links that jump between columns and call
  `focusCard`, because columns are reached in linear `Tab` order.
- Give the scroll region `position: relative` in your CSS. The visually
  hidden text inside cards is absolutely positioned, and the region must
  contain it so the page never scrolls sideways.

## Styling {#styling}

### Theme recipe {#theme-recipe}

Apps that use `@ghostvue/themes` import the board recipe once, next to their
palette and the shared base (or `default.css`), and put the board inside a
theme scope: `.ghost-theme` on the app, or a `.ghost-themed-scope` wrapper as
in the triage example.

```ts
// main.ts
import '@ghostvue/themes/default.css'
import '@ghostvue/themes/recipes/board.css'
```

The board recipe styles the board and adds the board's own touches to the
Move to… dialog. The Move to… button and the dialog's fields, selects, alerts
and buttons are themed by their own recipes, which `default.css` already
includes. With a palette plus `base.css` instead, import those recipes too:

```ts
// main.ts
import '@ghostvue/themes/calm.css'
import '@ghostvue/themes/base.css'
import '@ghostvue/themes/recipes/button.css'
import '@ghostvue/themes/recipes/dialog.css'
import '@ghostvue/themes/recipes/field.css'
import '@ghostvue/themes/recipes/select.css'
import '@ghostvue/themes/recipes/inline-alert.css'
import '@ghostvue/themes/recipes/board.css'
```

The recipe is opt-in: neither `default.css` nor any import from
`@ghostvue/themes` loads it, so a board you already style keeps its look until
you add the import. Outside a theme scope it does nothing.

In 0.9.0 and earlier, import it after
`@ghostvue/themes/default.css`. Later versions take [any order](../themes/default.md#opt-in-recipe-order).

- **Look.** Colors come from semantic tokens, so light and dark modes and every
  palette apply. Column gaps, padding and card spacing follow the density
  (`data-ghost-density`).
- **Layout.** Columns sit in one row that scrolls inside the region, so the
  page never scrolls sideways, even at phone widths. Set
  `--ghost-board-column-min-width` on the board or any ancestor to change the
  minimum column width (16rem by default); the recipe only reads it. Columns
  stretch to the tallest one and their headings are sticky inside the region,
  so every heading stays in view when you give the region a `max-block-size`.
- **Collapsed columns.** The toggle is a neutral outline button beside the
  heading and stays in view with it. A collapsed column is as narrow as its
  heading, with the count and the toggle below the title. Only its heading stays
  in view. It shows a drop on its frame.
- **Lanes.** Lanes are stacked with a line between them, and the columns of all lanes stay
  in line, also when some are collapsed. When the board is narrower than 30rem, columns stack
  inside their lane instead of scrolling sideways.
- **Cards.** The recipe draws the card frame: its surface, border and focus
  ring. A pending card gets a bar at its inline start, a card whose move
  failed gets a double danger bar and surface, and a card that cannot move
  gets a dashed frame, so no state relies on color alone, including under
  forced colors. What you render in the `card` slot stays yours; render plain
  content or themed components inside the frame. Each card's Move to… is a
  neutral outline button, so a full board never outweighs your page's
  primary action; it is set through the same button input properties as
  Cancel below, so your own value for them wins.
- **Dialog.** Cancel is an outline button, the move error a danger alert and
  an `info` move notice an info alert. The recipe sets these through input
  properties the button and inline alert recipes read
  (`--ghost-button-background`, `--ghost-button-border-color`,
  `--ghost-button-foreground`, `--ghost-button-fill`, `--ghost-button-shadow`,
  `--ghost-inline-alert-background`, `--ghost-inline-alert-border-color` and
  `--ghost-inline-alert-foreground`), so the order of your imports does not
  matter. The dialog is themed when the theme host is on `<html>` or
  `<body>`, or when `portalTo` points inside the theme scope.
- **Motion.** The recipe does not animate moves; `moveTransition` stays
  yours, as in [Motion](#motion).
- **Dragging.** The dragged card follows the pointer with
  `translate: var(--ghost-board-drag-x) var(--ghost-board-drag-y)`, raised
  above the column headings with a deeper shadow, and the board shows a
  grabbing cursor and selects no text while a drag is active. The target
  column gets an inset outline, and a line in the gap above the
  `data-drop-before` card or below the last card marks where the card will
  go; an empty target column turns its "No cards" frame solid. The outline
  and the line take no layout space, so they never move a card. A
  `data-drop-notice` tone colors the column's outline and line (a warning
  also turns the outline solid) and shows the dragged card's notice as an
  info or warning alert, over a failed move's danger color. Under forced
  colors the indicators use the highlight color. Nothing animates.
- **Overrides.** Every rule is in the `ghostvue-theme` layer with zero
  specificity, so any rule of yours wins, even a single class selector.

### Styling hooks {#advanced-styling}

Apps without `@ghostvue/themes`, or that want their own look, style the board
through these hooks. The board sets no layout styles: lay out columns with
CSS on the `region` and `column` parts, as the `board/move-to` example does
with plain semantic tokens.

- **Parts:** `root`, `region`, `lane`, `lane-heading`, `column`, `column-heading`, `column-count`,
  `cards`, `card`, `card-content`, `move-button`, `move-status`,
  `column-empty`, `column-footer`, `status`.
- **State on cards:** `data-card-id`, `data-pending`, `data-move-error`,
  `data-movable`. **On columns:** `data-column-id`, `data-empty`.
  **With lanes:** `data-lanes` on the root and `data-lane-id` on each lane. The columns are then
  children of a `lane` and not of the `region`.
- **Pointer drag:** `data-dragging` on the root and the dragged card,
  `--ghost-board-drag-x` and `--ghost-board-drag-y` on the dragged card,
  `data-drop-target` and `data-drop-end` on a column, `data-drop-before` on a
  card, and `data-drop-notice` on the dragged card and the target column. See
  [Style the drag hooks](#drag-hooks).
- **Reused parts:** the dialog, fields, alerts and buttons keep their own
  `data-part`, so the board marks them with `data-board-part`: `dialog`,
  `lane-field`, `column-field`, `position-field`, `move-notice` (with `data-tone`),
  `move-error`, `move-confirm` and `move-cancel`. The select lists carry
  `data-board-list="lane"`, `"column"` or `"position"`.

<!-- @generated docs-api:styling/ghost-board begin -->

<!-- Source: styling in packages/vue/manifests/ghost-board.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component    | Hook                                                                                                                                    | Description                                                                                                                                                                                                                                                                                                                                      |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GhostBoard` | `data-part="root"`                                                                                                                      | Outer element. Consumer class and style land here.                                                                                                                                                                                                                                                                                               |
| `GhostBoard` | `data-part="region"`                                                                                                                    | The named role="region" scroll surface (tabindex="0"). Every other fallthrough attribute, including aria-label or aria-labelledby, lands here. Lay out columns with CSS on this part. With pointerDrag, it holds pointer capture and auto-scrolls on both axes during a drag; give it a block size so vertical auto-scroll can reach every card. |
| `GhostBoard` | `data-part="lane"`                                                                                                                      | With lanes only: a &lt;section&gt; in the region for each lane, named by its heading. It holds every column. The region then holds the lanes, not the columns, so lay out columns with CSS on this part.                                                                                                                                         |
| `GhostBoard` | `data-part="lane-heading"`                                                                                                              | The lane heading at headingLevel; column headings are one level deeper, 6 at most. Holds the laneHeading slot.                                                                                                                                                                                                                                   |
| `GhostBoard` | `data-part="column"`                                                                                                                    | A column &lt;section&gt; named by its heading (tabindex="-1" for focus recovery only).                                                                                                                                                                                                                                                           |
| `GhostBoard` | `data-part="column-heading"`                                                                                                            | The column heading (h3 by default; headingLevel). Holds the columnHeading slot.                                                                                                                                                                                                                                                                  |
| `GhostBoard` | `data-part="column-count"`                                                                                                              | Default count text inside the heading.                                                                                                                                                                                                                                                                                                           |
| `GhostBoard` | `data-part="cards"`                                                                                                                     | The &lt;ol&gt; of a column with cards. An empty column renders no list.                                                                                                                                                                                                                                                                          |
| `GhostBoard` | `data-part="card"`                                                                                                                      | A card &lt;li&gt; (tabindex="-1" for programmatic focus only). With pointerDrag, a movable card is also the drag target (except its links, buttons, form controls and other focusable content) and carries behavioral touch-action, user-select and -webkit-touch-callout inline styles.                                                         |
| `GhostBoard` | `data-part="card-content"`                                                                                                              | Wrapper of the card slot.                                                                                                                                                                                                                                                                                                                        |
| `GhostBoard` | `data-part="move-button"`                                                                                                               | Native Move to… button after the card content. Its name is the visible label plus the card title. Carries the ghost-button class with data-tone="neutral" and data-size="sm", so a theme scope styles it.                                                                                                                                        |
| `GhostBoard` | `data-part="move-status"`                                                                                                               | Pending text or a late rejection reason on the card; during a drag of the card, the move notice for its drop target. Describes the Move to… button.                                                                                                                                                                                              |
| `GhostBoard` | `data-part="column-empty"`                                                                                                              | Content of a column with no cards (columnEmpty slot).                                                                                                                                                                                                                                                                                            |
| `GhostBoard` | `data-part="column-toggle"`                                                                                                             | Native button after the heading that hides or shows the cards of its column, named by columnToggle and the column title, with aria-expanded. Only with collapsedColumns or defaultCollapsedColumns. Carries the ghost-button class with data-tone="neutral" and data-size="sm", so a theme scope styles it.                                      |
| `GhostBoard` | `data-part="column-footer"`                                                                                                             | The last child of every expanded column, after the cards list or the column-empty content, holding the columnFooter slot. Outside the list, so the list count stays the card count. Not rendered without the slot.                                                                                                                               |
| `GhostBoard` | `data-part="status"`                                                                                                                    | Visually hidden polite status element; one in the root and one inside the dialog.                                                                                                                                                                                                                                                                |
| `GhostBoard` | `data-ghost-board` (presence)                                                                                                           | Present on the root.                                                                                                                                                                                                                                                                                                                             |
| `GhostBoard` | `data-lanes` (presence)                                                                                                                 | Present on the root while the board has lanes.                                                                                                                                                                                                                                                                                                   |
| `GhostBoard` | `data-lane-id` (presence)                                                                                                               | On lanes: the lane ID.                                                                                                                                                                                                                                                                                                                           |
| `GhostBoard` | `data-card-id` (presence)                                                                                                               | On cards: the card ID.                                                                                                                                                                                                                                                                                                                           |
| `GhostBoard` | `data-column-id` (presence)                                                                                                             | On columns: the column ID.                                                                                                                                                                                                                                                                                                                       |
| `GhostBoard` | `data-empty` (presence)                                                                                                                 | Present on a column with no cards.                                                                                                                                                                                                                                                                                                               |
| `GhostBoard` | `data-collapsed` (presence)                                                                                                             | Present on a collapsed column, in every lane. It renders only its heading and toggle.                                                                                                                                                                                                                                                            |
| `GhostBoard` | `data-movable` (presence)                                                                                                               | Present on cards that offer Move to….                                                                                                                                                                                                                                                                                                            |
| `GhostBoard` | `data-pending` (presence)                                                                                                               | Present on a card while a request for it is outstanding.                                                                                                                                                                                                                                                                                         |
| `GhostBoard` | `data-move-error` (presence)                                                                                                            | Present on a card with a rejection that arrived after its dialog closed.                                                                                                                                                                                                                                                                         |
| `GhostBoard` | `data-dragging` (presence)                                                                                                              | Present on the root and on the dragged card while a pointer or touch drag is active.                                                                                                                                                                                                                                                             |
| `GhostBoard` | `data-drop-target` (presence)                                                                                                           | On the column of the current changed drop target during a drag. Exactly one column at a time, none without a target.                                                                                                                                                                                                                             |
| `GhostBoard` | `data-drop-before` (presence)                                                                                                           | On the card the dragged card would be placed before. Draw the insertion line with a pseudo-element that takes no layout space.                                                                                                                                                                                                                   |
| `GhostBoard` | `data-drop-end` (presence)                                                                                                              | On the target column when the drop target is its end, including an empty column.                                                                                                                                                                                                                                                                 |
| `GhostBoard` | `data-drop-notice`: `info`, `warning`                                                                                                   | On the dragged card and the target column during a drag: the tone of the describeMove notice for the current target. Takes precedence over data-move-error for styling move-status while present.                                                                                                                                                |
| `GhostBoard` | `data-board-part`: `dialog`, `lane-field`, `column-field`, `position-field`, `move-notice`, `move-error`, `move-confirm`, `move-cancel` | On the roots of the reused dialog, field, alert and button parts, which keep their own data-part.                                                                                                                                                                                                                                                |
| `GhostBoard` | `data-board-dialog` (presence)                                                                                                          | On the dialog content: an ID that ties the teleported dialog to its board.                                                                                                                                                                                                                                                                       |
| `GhostBoard` | `data-board-list`: `lane`, `column`, `position`                                                                                         | On the Lane, Column and Position select lists, which are teleported with portalTo.                                                                                                                                                                                                                                                               |
| `GhostBoard` | `data-tone`: `info`, `warning`                                                                                                          | On the move notice: the tone describeMove returned.                                                                                                                                                                                                                                                                                              |
| `GhostBoard` | `data-current` (presence)                                                                                                               | On the Position option that matches where the card already is.                                                                                                                                                                                                                                                                                   |
| `GhostBoard` | `--ghost-board-column-min-width`                                                                                                        | Set by your stylesheet: the minimum width of a column, as a CSS length. Read by the board recipe; 16rem when unset.                                                                                                                                                                                                                              |
| `GhostBoard` | `--ghost-board-drag-x`                                                                                                                  | Set on the dragged card while a drag is active: the horizontal offset, in CSS pixels, that keeps the pressed point of the card under the pointer, whatever scrolled since. The board sets no transform; use translate: var(--ghost-board-drag-x) var(--ghost-board-drag-y).                                                                      |
| `GhostBoard` | `--ghost-board-drag-y`                                                                                                                  | Set on the dragged card while a drag is active: the vertical offset, in CSS pixels, that keeps the pressed point of the card under the pointer.                                                                                                                                                                                                  |

The components on this page also set `[aria-busy]`, `[aria-expanded]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-board end -->

### Theming the built-in dialog {#theming}

The Move to… button and the dialog's parts carry the classes of their
standalone themed components, so the theme recipes style them inside a theme
scope: Move to… is a small neutral button, Cancel a neutral one, and the
Lane, Column and Position triggers are select triggers. The dialog and lists
teleport out of the board, so the recipes apply when the theme host is on
`<html>` or `<body>`, or when `portalTo` points at an element inside the
theme scope, as in the triage example.

### Motion {#motion}

`moveTransition="triage-move"` adds `triage-move-move` to cards that change
position within a column and slides them from where they were on screen. A
second update during the slide starts from the card's current position. Cards
that change column are not animated, and a card ID is never rendered twice.
Honor reduced motion in your CSS:

```css
.triage-move-move {
  transition: transform var(--ghost-motion-duration-slow)
    var(--ghost-motion-easing-standard);
}

@media (prefers-reduced-motion: reduce) {
  .triage-move-move {
    transition: none;
  }
}
```

## API

Inside a [config provider](./config-provider.md), an unset `portalTo` follows the provider, and its teleported
surfaces carry the provider's `dir`.

<!-- @generated docs-api:vue/ghost-board begin -->

<!-- Source: packages/vue/manifests/ghost-board.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop                      | Type                                                                                 | Default  | Description                                                                                                                                                                                                                                                                                                                               |
| ------------------------- | ------------------------------------------------------------------------------------ | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cardLane`                | `((card: TCard) => string \| undefined)`                                             | —        | The ID of a card's lane. Synchronous and free of side effects. Required with `lanes`. A card without a known lane is not rendered.                                                                                                                                                                                                        |
| `cards`                   | `readonly TCard[]`                                                                   | Required | App-owned cards. Order within a column is array order. Never sorted, filtered, cloned or mutated.                                                                                                                                                                                                                                         |
| `collapsedColumns`        | `readonly string[]`                                                                  | —        | The columns whose cards are hidden (`v-model:collapsedColumns`). Order has no meaning, and an ID that names no column is ignored and kept. Any array, also an empty one, gives every column a toggle.                                                                                                                                     |
| `columns`                 | `readonly BoardColumn[]`                                                             | Required | App-owned columns. Column order is array order. Never sorted, cloned or mutated.                                                                                                                                                                                                                                                          |
| `defaultCollapsedColumns` | `readonly string[]`                                                                  | —        | The columns collapsed first when `collapsedColumns` is omitted. Any array, also an empty one, gives every column a toggle.                                                                                                                                                                                                                |
| `describeMove`            | `((request: BoardMoveRequest, card: TCard) => BoardMoveNotice \| undefined)`         | —        | Guidance shown for the current complete, changed choice before confirmation. Synchronous and free of side effects; re-evaluated reactively.                                                                                                                                                                                               |
| `headingLevel`            | `BoardHeadingLevel` `2 \| 3 \| 4 \| 5 \| 6`                                          | `3`      | Level of each column heading.                                                                                                                                                                                                                                                                                                             |
| `lanes`                   | `readonly BoardLane[]`                                                               | —        | App-owned lanes, such as teams. Lane order is array order. Any array, also an empty one, turns lanes on: each lane shows every column with the cards that `cardLane` puts in it, moves can change the lane, and each request carries `fromLaneId` and `toLaneId`, which the application must save.                                        |
| `messages`                | `Partial<BoardMessages>`                                                             | —        | Overrides for labels, descriptions and announcements.                                                                                                                                                                                                                                                                                     |
| `moveTransition`          | `string`                                                                             | —        | Class prefix for animating reorders within a column: `<prefix>-move` is applied while a card slides from its previous on-screen position.                                                                                                                                                                                                 |
| `pointerDrag`             | `boolean`                                                                            | `true`   | Lets people drag movable cards with a pointer or touch, beside Move to…. The drag hooks (`data-dragging`, `data-drop-*`, `--ghost-board-drag-x/-y`) show nothing without CSS: the `@ghostvue/themes/recipes/board.css` recipe or your own rules style them. `false` removes every drag target, behavioral inline style and drag listener. |
| `portalTo`                | `GhostPortalTarget`                                                                  | —        | Teleport target for the dialog and its select lists, so they can render inside a theme scope. When not set, the nearest `GhostConfigProvider` decides, then `'body'`.                                                                                                                                                                     |
| `requestMove`             | `((request: BoardMoveRequest) => BoardMoveOutcome \| PromiseLike<BoardMoveOutcome>)` | —        | Makes the board movable: called once per confirmed, changed move and answered with an outcome or a promise of one. Without it no card offers Move to….                                                                                                                                                                                    |
| `suggestPlacement`        | `((context: BoardPlacementContext<TCard>) => BoardPlacement \| undefined)`           | —        | Initial placement each time a destination column is chosen. An invalid or missing suggestion falls back to the current position in the card's own column and to the end of any other column.                                                                                                                                              |

| Slot            | Slot props                                                                                     | Description                                                                                                                                                                                                                                                              |
| --------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `card`          | `card: TCard`, `moveError: string \| undefined`, `pending: boolean`, `position: BoardPosition` | Card content. May hold the app's own links and buttons. Bindings: `BoardCardSlotProps<TCard>` (`card`, `position`, `pending`, `moveError`). Default: `card.title`.                                                                                                       |
| `columnEmpty`   | `column: BoardColumn`, `count: number`, `lane: BoardLane`                                      | Content of a column with no cards. Default: `messages.emptyColumn`.                                                                                                                                                                                                      |
| `columnFooter`  | `column: BoardColumn`, `count: number`, `lane: BoardLane`                                      | Content after the cards of every column, including empty ones, such as a quick-add form or a load-more button. Renders outside the card list, so the list count stays the card count. Without the slot there is no element. The app adds records and moves focus itself. |
| `columnHeading` | `column: BoardColumn`, `count: number`, `lane: BoardLane`                                      | Column heading content. Must render text; it names the column. Default: the title and count.                                                                                                                                                                             |
| `empty`         | —                                                                                              | Content of the scroll region when `columns` is empty.                                                                                                                                                                                                                    |
| `laneHeading`   | `count: number`, `lane: BoardLane`                                                             | Content of the lane's heading. Must render text; it names the lane. Default: `lane.title`.                                                                                                                                                                               |

<!-- @generated docs-api:vue/ghost-board end -->

## Not in this release {#not-yet}

- A keyboard drag mode. Move to… is the keyboard path.
- Dragging columns or lanes, adding or renaming them, collapsing lanes, and per-column
  scrolling.
- Built-in card limits, move shortcuts, and a request for several cards. Your app
  can [add them around the board](#limits).
- A themed `GhostBoard` component in `@ghostvue/themes`. Themed apps use the
  opt-in [recipe stylesheet](#theme-recipe) on the headless board instead.
