# One record across several views: is `useGhostWorkspaceView` needed?

**Status:** Decided by @zprue743 on 2026-12-25 as recommended in
[PR #1098](https://github.com/zprue743/ghostvue/pull/1098): do not build the
composable. Document the pattern instead.

## Question

A planner opens a saved filter, follows a point in a chart to the board, opens the
same record in the schedule, and presses Back. The record, filter, selection,
scroll position and focus should survive. A record may have been renamed, removed
or hidden in the meantime. Should GhostVue own that state in a composable?

## What exists

| Need                                | Who has it today                                                                                                                                                                                                |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Go to a record by ID                | `focusCard`, `focusTask` and `focusEvent` take the ID; `focusCell` takes a row and column ID, and `focusPoint` a series and point key. Each scrolls to the item, focuses it and returns `false` when it cannot. |
| Selection and filter state by ID    | The `v-model`s of each view. Query expressions are plain JSON.                                                                                                                                                  |
| Back and Forward, shareable links   | The application's router                                                                                                                                                                                        |
| Which records exist and may be seen | The application                                                                                                                                                                                                 |
| A worked example                    | [Link a schedule to the board](../components/board.md#schedule-round-trip): links by ID, renames, a hidden record, a reorder during the visit, and focus on return                                              |

## Recommendation

**Not needed as an API.** Take away what the router, the application's data and the
components already own, and this is left:

```ts
await nextTick()
if (!view.value?.focusCard(id)) fallback.value?.focus()
```

A composable would have to accept a router adapter, a storage adapter and a focus
adapter for each view, and give the same state back. It would add a second owner
for the URL, which is where Back goes wrong. Its rules for missing or forbidden
records would still be written by the application, because only the application can
tell them apart.

### Rules the pattern documents {#rules}

1. **The URL holds the view, the record ID and the query.** Scroll position and
   selection go into the history entry, not into the link.
2. **Records are linked by ID**, never by title or position.
3. **Restore in this order:** query, data, view, selection, then focus. Focus waits
   for the data and for one `nextTick()`.
4. **Late results are ignored.** A response counts only if its query is still the
   current one.
5. **Focus has a fixed fallback.** The record; or the control that explains why it
   is hidden; or, when it is gone or not allowed, the heading of the view. It never
   falls to the page. `focusEvent` also returns `false` while its editor is open or a
   drag is active; the fallback does not run then. `focusCell` discards an open draft,
   so the page checks for one first.
6. **A hidden record is not revealed silently.** The page says which filter hides
   it and offers to show it.
7. **Missing and not allowed read the same** to the user, so that the message does
   not reveal that a record exists.
8. **Restoring the record beats restoring the scroll position.** The saved position
   is used only when nothing is focused.

### Evidence the documented example must supply

| Invariant                                          | Violating example                                        | Test                                                                            |
| -------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Back restores record, filter, selection and focus. | Back returns to the right view with focus on the page.   | Browser test: saved query, chart point, board, schedule, then Back three times. |
| A rename or reorder does not change the target.    | The link opens a second record with the same title.      | Change title and order while another view is open.                              |
| A removed or forbidden record has a stated result. | The board opens, scrolled to nothing, without a message. | Remove the record during the visit; check the message and the focused element.  |
| An old response never replaces a newer one.        | A slow request for the previous filter fills the board.  | Two requests answered in reverse order.                                         |

## What GhostVue should fix instead

`GhostDataTable` has no way to focus a row by ID (its virtualizer can only scroll to
one), and the `GhostTree` ref can focus only its current item, although each item has its own
ref. These are the two views where the pattern does not work yet. A
`focusRow(id)` and a `focusItem(value)` with the same `boolean` result would close
the gap. Each needs a small amendment to its own specification.

## If the composable is wanted anyway

Build it only when two applications have written the same code around the
components. The first version would hold
`{ view, recordId, query, selection, anchor }` as plain JSON, take the router as an
argument and never write to the URL itself.

## Compatibility

None. No API is added. The existing example stays, and the longer one is
[beside it](../components/board.md#several-views).
