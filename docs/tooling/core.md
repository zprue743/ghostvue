# Rules on a server

`@ghostvue/core` holds the rules behind GhostVue components as plain
functions. It has no Vue in it, so an API route, a worker or a script gives the
same answer as the screen.

```bash
pnpm add @ghostvue/core
```

An app that uses `@ghostvue/vue` already has it: the Vue package is built on it
and exports the same functions. Install it by name only where you do not use
Vue, and keep both packages on the same version.

Each part has its own entry point, so a server loads only what it imports.
There is no `@ghostvue/core` root import.

| Entry point            | What it does                                           | Component                                           |
| ---------------------- | ------------------------------------------------------ | --------------------------------------------------- |
| `@ghostvue/core/board` | Groups cards into columns and checks a move            | [GhostBoard](../components/board.md)                |
| `@ghostvue/core/diff`  | Compares two texts line by line                        | [GhostDiff](../components/diff.md)                  |
| `@ghostvue/core/query` | Checks a filter, and tells whether a record matches it | [GhostQueryBuilder](../components/query-builder.md) |

The functions take plain data and return plain data. They keep no state and do
not read the clock, the time zone or the language of the machine.

## Filter records with a query {#query}

A browser sends the expression that `GhostQueryBuilder` applied. Check it
against your own field list first, because a request can contain anything:

```ts
import {
  defineQueryFields,
  matchQueryExpression,
  validateQueryExpression,
} from '@ghostvue/core/query'

export const issueFields = defineQueryFields([
  { id: 'title', label: 'Title', type: 'text' },
  { id: 'estimate', label: 'Estimate', type: 'number', min: 0 },
  { id: 'dueDate', label: 'Due date', type: 'date' },
] as const)

export async function searchIssues(request: Request): Promise<Response> {
  const result = validateQueryExpression(await request.json(), issueFields)
  if (result.status !== 'valid') {
    return Response.json(result, { status: 400 })
  }
  const issues = await loadIssues()
  return Response.json(
    issues.filter((issue) => matchQueryExpression(result.expression, issue)),
  )
}
```

- `valid` gives an expression that is safe to run.
- `needs-repair` lists each problem with the id of its condition, for example a
  field that no longer exists.
- `malformed` means that the input is not a filter at all.

Put the field list in a file that both the server and the screen import, so
they cannot disagree. [Match records](../components/query-builder.md#matching)
explains how each comparison treats missing and wrong-typed values. For a
database, see
[Translate for a server](../components/query-builder.md#server-translation).

A filter with a relative date, such as "this week", needs to know which day it
is. Pass `resolvePeriod` with
[`resolveQueryPeriod`](../components/query-builder.md#periods) and the user's date.

The entry point also exports the functions that the builder uses to edit a
draft, such as `updateQueryNode`. A script can use them to change a stored
filter, for example to remove a condition on a deleted field.

## Compare two texts {#diff}

`computeLineDiff` gives the lines and counts that `GhostDiff` shows. Use it to
list changed files with their counts, or to write a diff into an email or a log,
without rendering a component:

```ts
import { computeLineDiff, toLineDiffRows } from '@ghostvue/core/diff'

const diff = computeLineDiff(file.before, file.after)
const summary = `${file.path} +${String(diff.added)} -${String(diff.removed)}`

const signs = { added: '+', removed: '-', unchanged: ' ' }
const text = toLineDiffRows(diff.lines).map((row) =>
  row.kind === 'gap'
    ? `(${String(row.count)} unchanged lines)`
    : `${signs[row.line.change]} ${row.line.text}`,
)
```

`toLineDiffRows` keeps three unchanged lines around each change, like the
component. Pass another number, or `Infinity` for every line, as its second
argument. [How lines are compared](../components/diff.md#comparison) applies here
too: `lineEndingChanges` counts the lines that differ only in their line ending.

## Check a board move {#board}

`GhostBoard` sends one `BoardMoveRequest` per move. By the time it reaches your
server, someone else may have moved a card, so check it against the records you
have now:

```ts
import {
  indexBoard,
  isUnchangedBoardMove,
  isValidBoardPlacement,
  type BoardMoveOutcome,
  type BoardMoveRequest,
} from '@ghostvue/core/board'

export async function moveCard(
  request: BoardMoveRequest,
): Promise<BoardMoveOutcome> {
  const { cardId, toColumnId, placement } = request
  const board = indexBoard(await loadColumns(), await loadCards())
  if (!board.entryById.has(cardId)) {
    return { status: 'rejected', message: 'This card no longer exists.' }
  }
  if (!isValidBoardPlacement(board, cardId, toColumnId, placement)) {
    return { status: 'rejected', message: 'The column has changed. Try again.' }
  }
  if (!isUnchangedBoardMove(board, cardId, toColumnId, placement)) {
    await saveMove(request)
  }
  return { status: 'accepted' }
}
```

- `isValidBoardPlacement` accepts the end of a column, or a place before a card
  that is in that column now. It says nothing about who may move the card, so
  check that yourself.
- `indexBoard` groups the cards in array order, like the component, and lists
  duplicate ids and unknown columns in `problems`. Pass the cards that the
  person saw if the board shows a filtered list.
- `boardPosition` gives the place of a card, for example "2 of 5".
