# GhostQueryBuilder

`GhostQueryBuilder` edits a saved, grouped filter such as
`Title contains "crash" AND (Assignee is missing OR Reporter equals "ana")`.
The application defines the fields, runs the applied expression locally or on
a server, shows the results and stores saved filters. The builder edits a
draft, validates it on Apply and emits a frozen, JSON-serializable expression.

Build the screen around it with themed parts from `@ghostvue/themes`:
`GhostSelect`, `GhostInput`, `GhostNumberInput`, `GhostDatePicker` and
`GhostCombobox` as value editors, `GhostButton` for the toolbar, and
`GhostCard`, `GhostTable` and `GhostBadge` for the results. The builder itself
is the headless component from `@ghostvue/vue`. On a page themed with
`@ghostvue/themes`, import the opt-in
[theme recipe](#theme-recipe) `@ghostvue/themes/recipes/query-builder.css` for
its groups, condition rows and states, as the themed examples do. Teams that
bring their own design system can start from
[Advanced: headless composition](#advanced-headless-composition).

Every field type has a built-in [value editor](#value-editors), and the
[`value` slot](#custom-editors) replaces it where an app needs its own. See
the [approved specification](/specs/query-builder) for the full contract.

## Filter an issue report {#issue-report}

<GhostExample id="query-builder/themed-issue-report" />

The report imports `GhostQueryBuilder` from `@ghostvue/vue` and every visible
control from `@ghostvue/themes`. Its `value` slot renders a themed
`GhostSelect` for the Status, Priority and Customer reported fields, a
`GhostInput` for Title, a `GhostNumberInput` for Estimate and a
`GhostDatePicker` for Due date, each bound to the slot's `controlProps`.
Inside `.ghost-themed-scope`, the controls the builder renders itself pick up
their recipes too: the Field and Operator triggers render as themed select
triggers, Add condition, Add group and Remove as neutral themed buttons, and
the radios and NOT checkbox as themed choices.

Change a condition and the toolbar shows "Unapplied changes", while the table
keeps the results of revision 1. **Apply filter** replaces the results,
**Save filter** stores the applied filter (it reads **Save applied filter**
while the draft differs), and **Reset** returns the draft to what is applied.
Clear the Title value and apply: the builder keeps the previous results,
shows "Enter a value." next to the input and moves focus there.

Each themed example imports the [theme recipe](#theme-recipe) for the
builder's layout and states, so its own CSS only arranges the page. It also
paints the Field and Operator lists, which are portaled to `<body>` and so sit
outside an example's theme scope. An app that puts its theme host on `<html>`
or `<body>` does not need that rule.

```ts
const fields = defineQueryFields([
  { id: 'title', label: 'Title', type: 'text' },
  { id: 'assignee', label: 'Assignee', type: 'text' },
] as const)
```

`defineQueryFields` keeps the literal ids and types, so the `apply` payload
and the `value` slot narrow by field. A field's `id` is what saved
expressions store; its `label` may change.

## Value editors {#value-editors}

The Operator list of a condition offers only the operators of its field's
type (or the field's own `operators` subset), and the Value control matches
the operator. Operators without a value ("is missing", "is present", "is
empty text", "is not empty text") show no Value control.

| Field type | Operators                                                                    | Value editor                                                                       |
| ---------- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `choice`   | is, is not                                                                   | [GhostSelect](/components/select) with the field's active options                  |
| `choice`   | is any of, is none of                                                        | GhostSelect with `multiple`                                                        |
| `choice`   | includes any of, all of, none of, when the field [lists them](#record-lists) | GhostSelect with `multiple`                                                        |
| `boolean`  | is                                                                           | [GhostRadioGroup](/components/radio-group) with Yes and No                         |
| `date`     | is on, is before, is after                                                   | [GhostDatePicker](/components/date-picker) bounded by the field's `min`/`max`      |
| `date`     | is within, when the field [lists it](#periods)                               | GhostSelect with the field's periods                                               |
| `date`     | is between                                                                   | Two date pickers labelled From and To                                              |
| `text`     | equals, does not equal, contains, does not contain, starts with              | [GhostInput](/components/input)                                                    |
| `number`   | comparisons                                                                  | [GhostNumberInput](/components/number-input) with the field's `min`, `max`, `step` |
| `number`   | is between                                                                   | Two number inputs labelled From and To                                             |

- **Missing, empty, zero and false stay distinct.** Clearing an input removes
  the value, so the condition reports "Enter a value." and never stores `""`
  or `0` in its place. `0` and "No" (`false`) are ordinary values, and a
  yes/no condition has no selection until the user picks one. Use "is
  missing" for an absent value and "is empty text" for `""`.
- **Ranges.** "is between" stores `{ min, max }` or `{ start, end }`,
  inclusive. While only one end is set, Apply is blocked with "Enter both
  numbers." or "Enter both dates.", focus moves to the missing To control,
  and the last applied expression stays in place. A start after the end
  reports "The start must be on or before the end."
- **Typed dates.** A date picker commits typed text on Enter or when focus
  leaves it. Text it cannot commit yet (half typed or not a date) blocks
  Apply as pending, with the picker's message when it shows one.
- **Retired options.** A restored value that names a retired or unknown
  option stays selected with its issue. Retired options are never offered
  for new values; in a multiple select the stored option stays listed until
  the user deselects it.
- **Options the app loads later.** With `partialOptions: true` a choice field
  accepts ids that are not in its `options` yet. See
  [Load choices as people search](#loaded-choices).
- **Operator changes** keep the editor and its value. A value that does not
  fit the new operator (one date after switching to "is between") is kept and
  reported on Apply until the user replaces it. A change to or from "is within"
  clears it, because a date is not a [period](#periods).
- **Values the editor cannot show**, such as a restored date that is not a
  real date or text saved on a number field, are kept and printed next to
  the editor (the `value-text` part, which also describes the control) with
  their issue, until the first edit replaces them.
- **Native form reset.** Resetting the enclosing `<form>` does not change
  the draft: the editors show the draft again. Use the builder's `reset()`
  to return the draft to its baseline.

The Yes and No labels come from the `messages.value` formatter, and the From
and To labels from `messages.rangeStart` and `messages.rangeEnd`.

### Relative dates {#periods}

A filter such as "due this week" should mean this week whenever someone opens
it. Add `during` to the `operators` of a date field. It reads "is within", and
its value is a period instead of a date:

```ts
const fields = defineQueryFields([
  {
    id: 'due',
    label: 'Due',
    type: 'date',
    operators: ['during', 'on', 'between', 'isMissing'],
    periods: ['today', 'thisWeek', 'nextWeek', 'thisMonth'],
  },
])
```

A field has `during` only when its `operators` list names it, so existing
schemas do not change. `periods` picks and orders the choices; without it the
select offers all of them. The field's `min` and `max` do not limit periods.

The expression stores the period's name, for example
`{ operator: 'during', value: 'thisWeek' }`. Whoever runs the filter turns it
into dates with `resolveQueryPeriod`:

```ts
const today = '2026-12-25' // the current date in the user's time zone
const resolvePeriod = (period: GhostQueryPeriod) =>
  resolveQueryPeriod(period, { today })

const visible = issues.filter((issue) =>
  matchQueryExpression(applied, issue, { resolvePeriod }),
)
```

- **You decide what today is.** It depends on a time zone that the builder and
  your server cannot guess. Use one value for the whole run, so that every
  record is compared with the same day.
- **The filter does not run again by itself.** When the day changes, run it
  again with the new date.
- **Weeks start on Monday.** Pass `weekStartsOn`, from `0` (Sunday) to `6`, to
  change that. It is not read from a locale, so a browser and a server agree.
- **Records with a time.** Turn them into a calendar date in `getValue`, in the
  same time zone as `today`.
- **"Overdue" is not a period**, because it has no first day. Offer it as a
  yes/no field that you compute in `getValue`.

These are the dates for Friday 2026-12-25, both ends included:

| Period        | Text             | First day  | Last day   |
| ------------- | ---------------- | ---------- | ---------- |
| `today`       | today            | 2026-12-25 | 2026-12-25 |
| `yesterday`   | yesterday        | 2026-12-24 | 2026-12-24 |
| `tomorrow`    | tomorrow         | 2026-12-26 | 2026-12-26 |
| `last7Days`   | the last 7 days  | 2026-12-19 | 2026-12-25 |
| `last30Days`  | the last 30 days | 2026-11-26 | 2026-12-25 |
| `next7Days`   | the next 7 days  | 2026-12-25 | 2026-12-31 |
| `next30Days`  | the next 30 days | 2026-12-25 | 2027-01-23 |
| `lastWeek`    | last week        | 2026-12-14 | 2026-12-20 |
| `thisWeek`    | this week        | 2026-12-21 | 2026-12-27 |
| `nextWeek`    | next week        | 2026-12-28 | 2027-01-03 |
| `lastMonth`   | last month       | 2026-11-01 | 2026-11-30 |
| `thisMonth`   | this month       | 2026-12-01 | 2026-12-31 |
| `nextMonth`   | next month       | 2027-01-01 | 2027-01-31 |
| `lastQuarter` | last quarter     | 2026-07-01 | 2026-09-30 |
| `thisQuarter` | this quarter     | 2026-10-01 | 2026-12-31 |
| `lastYear`    | last year        | 2025-01-01 | 2025-12-31 |
| `thisYear`    | this year        | 2026-01-01 | 2026-12-31 |

`resolveQueryPeriod` throws a `RangeError` for an unknown period, a `today` that
is not a `YYYY-MM-DD` calendar date, or a `weekStartsOn` outside `0` to `6`. To
translate the texts, handle the period names in
[`messages.value`](#messages). It receives them for date fields.

### Lists on a record {#record-lists}

A record can hold a list, such as the labels of an issue. The other choice
operators compare one value and match nothing on a list. Give such a field the
list operators instead:

```ts
const fields = defineQueryFields([
  {
    id: 'labels',
    label: 'Labels',
    type: 'choice',
    options: [
      { value: 'bug', label: 'Bug' },
      { value: 'ui', label: 'UI' },
      { value: 'api', label: 'API' },
    ],
    operators: ['includesAny', 'includesAll', 'includesNone', 'isMissing'],
  },
])
```

Like `during`, they exist only on a field whose `operators` name them. Their
value is a list of options, picked in a multiple select. These are the results
for a condition on Bug and API:

| Operator       | Text             | `['bug', 'ui']` | `['ui']` | `[]` | missing |
| -------------- | ---------------- | --------------- | -------- | ---- | ------- |
| `includesAny`  | includes any of  | yes             | no       | no   | no      |
| `includesAll`  | includes all of  | no              | no       | no   | no      |
| `includesNone` | includes none of | no              | yes      | yes  | no      |

- **An empty list is present.** It matches "includes none of" and "is present".
  A missing list matches only "is missing". Return `[]` from `getValue` if a
  record without the property should count as having no labels.
- **Anything else matches nothing:** a single string, or a list that holds
  something other than strings.
- **Use one kind of operator per field.** Leave out `is`, `isNot`, `isAnyOf` and
  `isNoneOf`, which never match a list.

## Draft versus applied {#draft-applied}

| Action                 | Draft                    | Applied and `revision`  |
| ---------------------- | ------------------------ | ----------------------- |
| Edit a control         | Updated                  | Unchanged               |
| Apply, no issue        | Normalized               | Fresh copy, `+1`        |
| Apply, blocking issues | Unchanged, issues shown  | Unchanged, nothing sent |
| `reset()`              | Applied, else baseline   | Unchanged               |
| `clear()`              | Empty root, same root id | Unchanged               |
| `restore(saved)`       | Saved filter             | Unchanged               |

Issues caused by the user's own edits, such as a new condition without a
value, appear after the first failed Apply and then update live. Issues the
user did not cause (a retired field in a restored filter, or a field the app
just retired) appear at once. Save the `applied` expression, not the draft,
so a saved filter always passed validation and matches the results on
screen. Do not save or re-run `applied` while `appliedIssues` is non-empty:
the schema changed under it.

## Save and restore {#restore}

<GhostExample id="query-builder/themed-saved-filters" />

Pick a saved filter and press **Open filter**: the example calls
`restore(saved, { apply: true })` and the ticket list updates. "Reply due this
week" is saved with a [period](#periods) instead of dates, and "Not labelled
Bug" is a rule on a [list](#record-lists). Open "Q3 critical queue" to see a
filter that needs [repair](#repair). The **Actions** menu of each condition
[duplicates and moves](#duplicate-move) it.

Save is a separate action from Apply. Store the `applied` expression, never
the draft, so a saved filter always passed validation and matches the
results on screen:

```ts
const saved = JSON.stringify(builder.value?.applied)
// Later, after a reload:
const result = builder.value?.restore(JSON.parse(saved), { apply: true })
```

- Disable Save while `applied` is `null` or `appliedIssues` is non-empty.
- While `dirty` is `true`, label the button "Save applied filter" so the
  user knows the edits are not part of it, and offer Apply first.
- `restore` replaces the draft and discards unapplied edits. Ask before
  calling it while `dirty` is `true`.
- `restore(…, { apply: true })` emits `apply` with a new revision, so the
  app runs the same search it runs for Apply. Node ids, grouping, NOT and
  values come back unchanged, so the same records match.

`restore` parses untrusted input with `validateQueryExpression`. Malformed
input returns `{ ok: false, reason }` and changes nothing; tell the user the
saved filter cannot be opened. `restore(…, { apply: true })` never moves
focus. Pass a saved filter as `defaultExpression` to start from it, and
`applyDefault` to make it the initial applied expression at revision `1`
without an `apply` event. With `applyDefault`, start the first search
yourself, for example in `onMounted` from the template ref's `applied` and
`revision`, as the triage example does.

### Keep the filter in the URL {#url}

<GhostExample id="query-builder/shared-filter" />

Apply the filter, then copy the page's address into **Open a link someone sent
you**, or cut some characters off its end first. The link holds "this week" as a
[period](#periods), so it means the reader's week, and people by id, whose names
[load later](#loaded-choices).

The applied expression is JSON, so a link can carry it. A link can also be
edited or cut off, so read it like any saved filter:

```ts
function onApply({ expression }: GhostQueryApplyEvent<typeof fields>) {
  const url = new URL(location.href)
  url.searchParams.set('filter', JSON.stringify(expression))
  history.replaceState(history.state, '', url)
}

function readFilter(): unknown {
  const text = new URL(location.href).searchParams.get('filter')
  try {
    return text === null ? undefined : JSON.parse(text)
  } catch {
    return undefined
  }
}
```

Pass `readFilter()` as `defaultExpression` with `apply-default`, or to
`restore` when the user goes back. Both check it first. With server rendering, call
it in `onMounted` and pass the result to `restore`, as the example does, because the
server and the first client render have to agree.

Say what happened to a link that did not open as it was sent. `restore` returns
`{ ok: false }` for a damaged one and leaves the filter alone. For one that names a
retired field it returns `applied: false`: the draft holds the link's filter, and
the results still belong to the old one until the user [repairs](#repair) it and
applies.

Links have a length
limit in some servers and mail programs. For large filters, save the filter and
put its id in the link.

### Show the applied filter as chips {#chips}

The builder has no chip row, but the expression has all it needs for one. Show a
chip for each rule or group in `applied.root.children`. To remove one, restore a
copy without it:

```ts
function removeChip(id: string) {
  const applied = builder.value?.applied
  if (!applied) return
  const children = applied.root.children.filter((child) => child.id !== id)
  // An empty group cannot be negated.
  const not = applied.root.not && children.length > 0
  builder.value?.restore(
    { ...applied, root: { ...applied.root, not, children } },
    { apply: true },
  )
}
```

The [example above](#url) shows them in a [`GhostTagGroup`](/components/tag), which
keeps focus on the next chip when one is removed. Keep the group on the page when it
is empty, so focus has a place to go after the last one.

`restore` replaces the draft, so edits that were not applied are lost. Disable the
remove buttons or ask first while `dirty` is `true`. When NOT is on for the root
group or it matches any condition (OR), say so next to the chips, because a row
of chips reads as "all of these".

### Suggest a filter from a sentence {#suggested-filters}

<GhostExample id="query-builder/suggested-filter" />

An app with its own language model can turn a sentence into a filter. Treat the answer
as untrusted input, and as a suggestion:

1. Check it with `validateQueryExpression(answer, fields)`. Only the status `valid` is
   ready to show. For `needs-repair`, look in `result.draft` for a field that `fields`
   does not have and name it, so the user knows what the list cannot filter by.
2. Preview it in a second builder with `readonly`. Give that builder a `key` for each
   answer, because `defaultExpression` is read once.
3. Change nothing until the user takes it. "Use this filter" passes it to
   `restore(expression, { apply: true })`.

Count the requests and ignore an answer to an older sentence. Send the model the ids,
operators and options of your fields, not the records.

## Duplicate and move conditions {#duplicate-move}

The `itemActions` slot adds the app's own controls to every condition and nested
group, before the Remove button. Without it nothing is added. The
[saved filters example](#restore) puts a
[`GhostDropdownMenu`](/components/dropdown-menu) there:

```vue
<template #itemActions="item">
  <GhostDropdownMenu>
    <GhostDropdownMenuTrigger
      :disabled="item.disabled"
      :aria-label="
        item.summary
          ? `Actions for ${item.name}: ${item.summary}`
          : `Actions for ${item.name}`
      "
    >
      Actions
    </GhostDropdownMenuTrigger>
    <GhostDropdownMenuContent>
      <GhostDropdownMenuItem @select="item.duplicate()">
        Duplicate
      </GhostDropdownMenuItem>
      <GhostDropdownMenuItem
        :disabled="!item.canMoveUp"
        @select="item.move(-1)"
      >
        Move up
      </GhostDropdownMenuItem>
      <GhostDropdownMenuItem
        :disabled="!item.canMoveDown"
        @select="item.move(1)"
      >
        Move down
      </GhostDropdownMenuItem>
      <GhostDropdownMenuItem
        v-for="group in item.groups"
        :key="group.id"
        @select="item.moveTo(group.id)"
      >
        Move to {{ group.name }}
      </GhostDropdownMenuItem>
    </GhostDropdownMenuContent>
  </GhostDropdownMenu>
</template>
```

- **Name each control for its item.** `name` is "Condition 2" and `summary` is
  "Priority is High", so a screen reader user can tell the menus apart. `summary` is
  empty while a condition has no field.
- **Duplicate** puts a copy right after the original, a group with everything in it.
  Text that an editor has not committed yet is not copied.
- **`move(-1)` and `move(1)`** go one place up or down in the same group. That never
  changes which records match.
- **`moveTo(id)`** goes to the end of another group, which can change the results.
  `groups` lists only allowed targets: not the group itself, not a group inside it, and
  none that would nest deeper than `maxDepth`. Editor text that is not committed is
  dropped.
- Both change the draft only. The results stay until Apply.
- A group that lost its last item stays, and Apply asks for a condition in it.
- The slot also gets `kind`, `id` and `disabled`. It is not rendered while `readonly`.

There is no drag and drop. The same buttons work with a keyboard, touch and a mouse.

## Repair a saved filter {#repair}

A filter can name a field the app has since retired or removed. `restore`
then returns `{ ok: true, applied: false, issues }`:

- The condition keeps its position. Its Field control shows the field's
  label (or the raw id of an unknown field) with "Severity is no longer
  available. Choose another field or remove this condition.", and its
  operator and value are shown as text.
- The issues show at once, because the user did not cause them, and "Saved
  filter opened. 1 condition needs attention." is announced.
- Nothing is applied. Keep the previous results and say that they belong to
  the previous filter, as the saved filters example does with a themed
  `GhostInlineAlert`. On a first load with
  nothing applied, show "Repair this filter to see results" rather than
  unfiltered rows.
- The user picks another field or removes the condition, then applies. The
  repaired filter no longer names the retired field, so saving it replaces
  the old one cleanly.

Keep retired fields in the schema with `retired: true` so their labels stay
readable in saved filters. An incompatible stored operator or a retired
choice option follows the same pattern, with the issue on the operator or
value control.

## Match records {#matching}

`matchQueryExpression(expression, record, options?)` returns whether one
record matches an expression. It is pure and synchronous, and it is the
reference that a server translation should agree with. Filter a list with it
in the browser:

```ts
import { matchQueryExpression } from '@ghostvue/vue'

const visible = computed(() =>
  issues.value.filter((issue) =>
    matchQueryExpression(builder.applied.value, issue),
  ),
)
```

It follows these rules:

- `null` matches every record, so you can pass `applied` before the first
  Apply. An empty root matches every record, whatever its combinator.
- A group with `and` matches when every child matches; with `or`, when any
  child matches. `not: true` matches exactly the records the same group
  without NOT does not match.
- A value comparison, including "is not", "is none of", "does not equal" and
  "does not contain", never matches a missing (`undefined` or `null`) value.
  Use "is missing" inside an OR group, or NOT on a group, to include missing
  values on purpose.
- A value of the wrong type for the operator matches no value comparison
  either, including the negative ones. Choice operators need a string, the
  [list operators](#record-lists) an array of strings, "is" on a yes/no field a boolean, number operators a
  finite number, and date operators a valid `'YYYY-MM-DD'` string. A
  date-time string such as `'2026-12-10T08:00:00Z'` or a `Date` object is
  wrong-typed: convert it in `getValue`.
- Ranges include both ends. Dates compare as calendar dates.
- Text compares case-insensitively by default (`toLowerCase()` on both
  sides, no trimming).

Three options adapt it to your data:

- `getValue(record, fieldId)` reads a field's value. By default the matcher
  reads the record's own property named by the field id, so a field called
  `constructor` never reads the prototype. Return `undefined` or `null` for a
  missing value.
- `compareText(recordText, ruleText, operator)` decides `equals`, `contains`
  and `startsWith` on two present strings, for example for a
  locale-aware or case-sensitive comparison. "Does not equal" and "does not
  contain" are always its complement, so they stay consistent.
- `resolvePeriod(period)` returns the first and last date of a
  [relative date](#periods). It is required when the expression has a `during`
  rule: the matcher throws a `TypeError` when it reaches one without it.
  Matching nothing would hide the mistake, and turn into every record under
  NOT.

```ts
// Records keep their values in a Map, and text compares exactly after
// Unicode normalization.
matchQueryExpression(applied, row, {
  getValue: (row, fieldId) => row.values.get(fieldId),
  compareText: (recordText, ruleText, operator) => {
    const a = recordText.normalize('NFKC')
    const b = ruleText.normalize('NFKC')
    if (operator === 'equals') return a === b
    return operator === 'contains' ? a.includes(b) : a.startsWith(b)
  },
})
```

The matcher trusts its input: pass `applied`, an `apply` payload or the
expression of a `valid` result from `validateQueryExpression`. Run anything
else, such as a filter read from a URL, through `validateQueryExpression`
first. It does not sort, fetch or page; an app with server data translates
the expression instead, or runs the same function on the server.
[`@ghostvue/core/query`](../tooling/core.md#query) exports it without Vue.

### Missing versus empty {#missing-empty}

Missing, empty text, `0` and `false` are different values, in the editors,
in the applied expression and after a save and restore:

| Condition            | Matches        | Does not match                |
| -------------------- | -------------- | ----------------------------- |
| `assignee isMissing` | absent, `null` | `""`, `"ana"`                 |
| `assignee isEmpty`   | `""`           | absent, `null`, `"ana"`       |
| `estimate equals 0`  | `0`            | absent, `null`, `""`, `false` |
| `archived is false`  | `false`        | absent, `null`, `0`, `""`     |

In the triage data, GV-102 has an empty assignee and GV-104 has none, so
"Assignee is empty text" matches only GV-102.

### Translate for a server {#server-translation}

Walk the expression the same way
[`matchQueryExpression`](#matching) does and emit your query language. The
matcher is the reference: for the same records, the server should return
what it returns, which makes it a convenient oracle in your tests. A sketch for SQL with bound parameters:

```ts
function toSql(group: Group, params: unknown[]): string {
  const parts = group.children.map((child) =>
    child.kind === 'group' ? toSql(child, params) : ruleToSql(child, params),
  )
  // An empty root matches every row.
  const joined = parts.length
    ? parts.join(group.combinator === 'and' ? ' AND ' : ' OR ')
    : 'TRUE'
  return group.not ? `NOT (${joined})` : `(${joined})`
}

// ruleToSql looks up columns in your own field-to-column map, never in the
// input, and returns TRUE or FALSE, never NULL: for example
// `COALESCE(status <> $1, FALSE)`.
```

SQL compares `NULL` as unknown, and `NOT` of unknown is still unknown, so a
bare `status <> $1` inside a negated group would drop rows with a missing
status. Wrapping each rule in `COALESCE(…, FALSE)` keeps both rules above: a
comparison never matches a missing value, and NOT on a group is the exact
complement.

Translate a [`during`](#periods) rule like "is between". Resolve its period on
the server, with the user's date and not the server's:

```ts
const { start, end } = resolveQueryPeriod(rule.value, { today })
// Bind both: COALESCE(due BETWEEN $1 AND $2, FALSE)
params.push(start, end)
```

The [list operators](#record-lists) depend on how you store the list. With a
PostgreSQL array column and `$1` bound to the chosen values:

| Operator       | SQL                                   |
| -------------- | ------------------------------------- |
| `includesAny`  | `COALESCE(labels && $1, FALSE)`       |
| `includesAll`  | `COALESCE(labels @> $1, FALSE)`       |
| `includesNone` | `COALESCE(NOT (labels && $1), FALSE)` |

"Includes none of" matches an empty list but not a missing one. If you keep the
labels in a table of their own, a record without rows looks the same in both
cases, so decide which one it is and make `getValue` agree.

A helper typed for any schema, with `GhostQueryExpression`, knows only the
default operators. TypeScript rejects an expression that can hold `during` or a
list operator until the helper takes `GhostQueryExpression<typeof fields>`.

Translate every operator explicitly and reject unknown ones. Validate the
input on the server with `validateQueryExpression(input, fields)` before
translating it: only a `valid` result is safe to run. On a server without Vue,
import it from [`@ghostvue/core/query`](../tooling/core.md#query).

## Show the latest results {#latest-results}

The builder is synchronous; your search is not. Two Apply actions can
resolve out of order, so tie each response to the revision that started it
and write only the newest one. `useGhostDataTableServerRequest` is a guard
for any increasing id:

```ts
const request = useGhostDataTableServerRequest()
const results = shallowRef<{ revision: number; ids: string[] } | null>(null)

async function onApply({
  expression,
  revision,
}: GhostQueryApplyEvent<typeof fields>) {
  request.begin(revision) // synchronously, before any await
  const ids = await searchIssues(expression)
  if (!request.isLatest(revision)) return // a newer Apply superseded it
  results.value = { revision, ids }
}
```

In the [triage example](#issue-triage) the demo search answers slower for
longer filters.
Apply `Open AND (High priority OR Overdue)`, remove "Priority is High" and
apply again at once: the shorter search answers first and shows GV-102,
and the slower, older answer is discarded when it arrives. Gate the loading
indicator and any error with `isLatest` as well, so an old response cannot
clear the loading state of a newer one. Draft edits never change the
revision, so results stay tied to the applied expression while the user
edits.

## Custom value editors {#custom-editors}

<GhostExample id="query-builder/themed-custom-editor" />

The Assignee and Reviewer fields set `editor: 'person'`, and the `value` slot
renders a themed `GhostCombobox` that searches the team directory. The
expression stores the person's id; a `messages.value` formatter shows the
name in Remove buttons and announcements. Text typed into the lookup that is
not the chosen person blocks Apply as pending until the user picks someone or
leaves the input. Title keeps the built-in editor through `slot.DefaultEditor`.

The `value` slot replaces the editor of every condition whose field is usable
and whose operator takes a value. Check `slot.fieldId` or `slot.fieldType`:
that narrows `field`, `value` and `setValue` together, so proposing a number
for a text field fails to compile. Render `slot.DefaultEditor` for the other
fields.

- Bind `slot.controlProps` to the editor's control. It carries the `id` that
  a failed Apply focuses, the label reference and, while an issue is shown,
  `aria-invalid` and the issue's description.
- `setValue` proposes a draft value and never applies. Pass `undefined` to
  remove the value; never store `""` or `0` to mean "empty".
- Call `setPending(message)` while the editor holds text it has not committed,
  and `setPending(null)` when it commits or clears. While pending, Apply
  reports `value-pending` with your message.
- The builder still validates every proposed value, so a custom editor cannot
  apply an incompatible value.

### Load choices as people search {#loaded-choices}

<GhostExample id="query-builder/people-filter" />

A choice field normally lists every option, so an unknown value is an error.
Set `partialOptions: true` when there are too many to load, such as people or
projects. `options` then holds only the choices known so far, and may be empty:

```ts
const fields = computed(() =>
  defineQueryFields([
    {
      id: 'assignee',
      label: 'Assignee',
      type: 'choice',
      partialOptions: true,
      options: knownPeople.value,
      operators: ['isAnyOf', 'isNoneOf', 'isMissing'],
    },
  ]),
)
```

The builder sends no requests. Your app searches, usually with a
[GhostCombobox](/components/combobox) in the `value` slot, and does four things:

- **Add each picked option to `options`.** Until then the Remove button and
  read-only text show the stored id. Adding options never changes the draft or
  the applied filter, and sends no event.
- **Load the names after a restore.** The filter applies by id at once. Press
  **Open saved filter** in the example: the results change first, and the two
  names follow.
- **Report text that is not a choice yet** with `setPending`, so Apply cannot
  use the previous people without notice.
- **Show slow and failed searches, and ignore late answers.** A search for "m"
  can answer after the one for "mar". The example numbers its searches and keeps
  only the latest answer. The combobox's own `requestId` starts again when the
  condition changes to another field and back, so it is not enough here.

Any non-empty string is valid, so the builder cannot tell a deleted person from
one that has not loaded. The server that runs the filter must check the ids. An
option marked `retired` is still reported. Changing a condition to another field
clears a value that the new field does not list, so a priority called `high`
never becomes a person called `high`. In TypeScript the value is a `string`
instead of a union of the listed values.

## Keyboard and focus {#keyboard}

The builder is a structured form, not a composite widget. Every control is its
own Tab stop and keeps its primitive's keys: the Field, Operator and choice
Value controls are [GhostSelect](/components/select) comboboxes, Match and
the yes/no value are [GhostRadioGroup](/components/radio-group)s (arrow
keys), NOT is a [GhostCheckbox](/components/checkbox) (Space), the text
value is a [GhostInput](/components/input), the number value is a
[GhostNumberInput](/components/number-input) (Arrow Up and Down step), and
the date value is a [GhostDatePicker](/components/date-picker) (Enter
commits typed text; its calendar button opens a dialog). The builder binds no
Enter, Delete or Escape of its own. Wrap it in a `<form>` whose submit
handler calls `apply()`, so Enter in a text or number value applies through
native implicit submission.

- **Add condition** and **Add group** append and focus the new condition's
  Field control.
- **Remove** moves focus, when it was inside the removed item, to the remove
  button of the item now at that position, else the previous item's, else
  the group's Add condition button.
- **[Duplicate](#duplicate-move)** moves focus to the Field control of the copy.
- **[Move](#duplicate-move)** keeps focus on the button that was used, so it can be
  pressed again. When that button is gone or disabled, or was a menu item, focus goes
  to the first control in the item's `item-actions`, else to its Remove button.
- A failed Apply focuses the first invalid control in document order: the
  missing To control of a half range, or the checked (else first) radio of a
  yes/no value. Pass `apply({ focus: false })` to leave focus alone.
- When `restore`, `reset` or `clear` removes the node that held focus, focus
  moves to the root's Add condition button.
- Changing a field keeps focus on the Field control.

## Accessibility {#accessibility}

Name the builder with `aria-label` or `aria-labelledby`, for example the id
of a visible "Issue filter" heading; a development warning
([GHOST043](../warnings.md#ghost043)) reports a missing name. Nested groups
are named by their visible heading ("Group 2: Any condition (OR)"), and each
condition is a group named "Condition 2" whose controls are labelled by
visible "Field", "Operator" and "Value" labels (the `label` part). A range
value is a group named "Value" holding "From" and "To" controls. Conditions are list items, so screen readers
report how many a group holds; the AND/OR connectors are hidden from
assistive technology because the group name states the combinator. A shown
issue is rendered next to its control, which gets `aria-invalid` and an
`aria-describedby` reference to it. One polite status region announces
additions, copies, moves, removals, Apply results and restore results.

## Disabled and read-only {#states}

`disabled` disables every control; `restore`, `reset`, `clear` and `apply`
still work. `readonly` renders each condition as static text (field,
operator and value) and each group with its combinator and NOT, with no form
controls and no Tab stops of its own. `disabled` wins over `readonly`.

## Localization {#messages}

Pass `messages` to override any component-owned string. Overrides are read
when text is produced, so a locale change updates names and the next
announcement. Formatters receive positions and labels and handle plurals,
for example `ruleName: (index) => \`Bedingung ${index}\``. The `issue`
formatter receives each issue with its field and node, for localized issue
text.

A condition's Remove button shows `messages.removeRuleLabel` ("Remove") and
takes its accessible name, such as "Remove condition 2: Priority is High",
from `messages.removeRule`. Start the name with the visible text so
speech-input users can activate the button by what they see.

With the [`itemActions` slot](#duplicate-move), also translate
`announceDuplicated`, `announceMoved` and `rootName` ("Top level"), the name of the
root group in the list of targets and in announcements.

## Advanced: headless composition {#advanced-headless-composition}

This section is for teams that bring their own design system and style every
part themselves. These examples import only from `@ghostvue/vue`, use the
built-in value editors and bring their own CSS over the
[styling hooks](#styling).

### Build and apply a filter {#basic}

<GhostExample id="query-builder/text-filter" />

Edit a condition, then select **Apply filter**. Edits change only the draft,
so the applied expression and its `revision` stay as they were until Apply
succeeds. Clear the Title value and apply: the builder keeps the previous
expression, shows "Enter a value." next to the input, moves focus there and
announces how many conditions need attention. **Reset** returns the draft to
the applied expression.

### Triage issues end to end {#issue-triage}

<GhostExample id="query-builder/issue-triage" />

The example is a complete app around the builder, with public imports only.
It defines the fields, runs each applied filter through a demo search, shows
the matching issues and keeps saved filters in memory. It starts with
`Open AND (High priority OR Overdue)` applied, which matches GV-101 and
GV-102. Try these steps with the keyboard:

1. Tab to the NOT checkbox of Group 2 and press Space. The group heading
   becomes "Group 2: NOT any condition (OR)", but the results and their
   revision stay, because only the draft changed. Save now reads **Save
   applied filter**: it stores what is applied, not the draft.
2. Press **Apply filter**. The draft becomes revision 2 and the results show
   GV-104 and GV-105.
3. Press **Save filter**, open "Urgent open issues", then open the filter you
   saved. The builder shows the negated group again and the results are
   GV-104 and GV-105 again.
4. Open "Last quarter triage". Its Severity condition names a retired field,
   so Apply is blocked and the previous results stay on screen. Press
   **Remove condition 2: Severity is critical**, then **Apply filter**: the
   repaired filter applies and shows GV-101 and GV-102.
5. Add a condition on Due date with "is between", enter only the From date
   and apply. Focus moves to To and the results do not change.
6. Add a condition on Assignee. Its value is a [custom
   editor](#custom-editors): a person picker that blocks Apply while it
   holds a name it does not know.

The demo search filters the sample issues with
[`matchQueryExpression`](#matching).

### Headless custom editor {#headless-custom-editor}

<GhostExample id="query-builder/custom-editor" />

The same contract as the [themed person lookup](#custom-editors), with a
native input and a `datalist`. The triage example uses this person picker
for its Assignee field, next to the built-in choice, yes/no, number and date
editors.

## Theme recipe {#theme-recipe}

Apps that use `@ghostvue/themes` import the query builder recipe once, next
to their palette and the shared base (or `default.css`), and put the builder
inside a theme scope: `.ghost-theme` on the app, or a `.ghost-themed-scope`
wrapper as in the themed examples.

```ts
// main.ts
import '@ghostvue/themes/default.css'
import '@ghostvue/themes/recipes/query-builder.css'
```

The recipe styles the builder's own parts. The Field and Operator triggers,
the value editors and the Add condition, Add group and Remove buttons are
themed by their own recipes, which `default.css` already includes. The
query builder recipe only turns Add condition and Add group into neutral
outline buttons and Remove into a ghost button, through the button recipe's
`--ghost-button-*` input properties, so they never outweigh your own Apply and
your value for those properties wins. With a
palette plus `base.css` instead, import the recipes of the controls you use
too, such as `button.css`, `select.css`, `input.css`, `radio-group.css` and
`checkbox.css`.

The recipe is opt-in: neither `default.css` nor any import from
`@ghostvue/themes` loads it, so a builder you already style keeps its look
until you add the import. Outside a theme scope it does nothing. It targets
the root's `ghost-query-builder` class and the [styling hooks](#styling).

In 0.9.0 and earlier, import it after
`@ghostvue/themes/default.css`. Later versions take [any order](../themes/default.md#opt-in-recipe-order).

- **Look.** Colors come from semantic tokens, so light and dark modes and
  every palette apply. Gaps and frame padding follow the density
  (`data-ghost-density`).
- **Layout.** Each group puts its header, conditions and messages on full
  rows, with Add condition and Add group sharing the last one. When a list of
  conditions is at least 39rem wide, Field, Operator, Value and Remove share a
  row in columns. In a narrower one, Field and Operator share a row, and Value
  and Remove the next. A value that needs more room, such as a date on a small
  phone, takes a row of its own. Nested groups are framed and indented along a
  rail, and the
  indent shrinks on narrow screens, so the page does not scroll sideways at
  phone widths. Logical properties mirror the layout for `dir="rtl"`.
- **Labels.** In columns, only the first condition of a group shows "Field",
  "Operator" and "Value", like column heads, and so does the first one after a
  nested group. The other labels are hidden from sight but still name their
  controls. A condition with an issue, or with a From and a To, always shows
  its labels. So does the first condition with a value, when the ones above it
  have none ("is missing"). See [Labels on every row](#labels-on-every-row).
- **States.** No state relies on color alone, including under forced
  colors. A negated group has a double rule at its inline start, a condition
  or group with an issue a thick double danger bar with its issue next to the
  control, and a condition on a retired field a dashed bar. The AND and OR
  tags between siblings are outlined, dashed in an OR group. A read-only
  builder shows each condition as one line of text. Disabled and read-only
  builders dash their group frames and keep full text contrast; the
  controls show their own disabled state.
- **Overrides.** Every rule is in the `ghostvue-theme` layer with zero
  specificity, so any rule of yours wins, even a single class selector.

### Labels on every row {#labels-on-every-row}

To show the labels of all conditions in a wide builder too, add one rule:

```css
.ghost-query-builder [data-part='rule'] [data-part='label'] {
  clip-path: none;
  position: static;
}
```

Use it as well if you scan your app with axe and its best-practice rule
`label-title-only` reports a date value. The rule counts only labels that are
visible themselves, not the label at the top of the column.

## Styling hooks {#styling}

Apps without `@ghostvue/themes`, or that want their own look, style the
builder through these hooks, as the
[headless examples](#advanced-headless-composition) do.

The Add condition, Add group and Remove buttons are neutral buttons and the
Field, Operator and choice Value triggers are select triggers with the
classes of their standalone themed components, so a theme scope styles them
without consumer CSS. Their popups are portaled to `<body>`, so the theme
host must be on `<html>` or `<body>` for the recipes to reach them.

Style the builder's `data-part` values: `root`, `group`, `group-header`,
`group-name`, `combinator`, `not`, `children`, `connector`, `rule`, `field`,
`operator`, `value`, `value-text`, `label`, `item-actions`, `remove`, `add-rule`, `add-group`, `issue`,
`empty` and
`status`. Groups carry `data-combinator`, `data-negated` and `data-depth`;
rules carry `data-depth` and `data-retired`; both carry `data-invalid` while
an issue is shown. The root carries `data-disabled` and `data-readonly`.
The nested primitives keep their own parts (a select's `trigger` and `value`,
a radio group's `root`), so scope selectors with child combinators, as the
examples do. For example, `[data-part='value']` alone also matches the
selected text inside every Field and Operator select. A rule's `field`,
`operator`, `value`, `item-actions` and `remove` cells are direct children of `rule`, so a
child combinator reaches only the rule's own cell:

```css
.issue-filter [data-part='rule'] > [data-part='value'] {
  min-inline-size: 12rem;
}
```

The Field, Operator and choice Value popups are portaled to `<body>` and
carry the `ghost-query-builder-listbox` class; date calendars carry
`ghost-query-builder-calendar`. Apart from those direct children of `rule`,
wrapper nesting between parts is not a contract.

<!-- @generated docs-api:styling/ghost-query-builder begin -->

<!-- Source: styling in packages/vue/manifests/ghost-query-builder.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component           | Hook                           | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------------- | ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostQueryBuilder` | `data-part="root"`             | The element with role="group" named by the consumer's aria-label or aria-labelledby. Consumer class, style and attributes land here.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `GhostQueryBuilder` | `data-part="group"`            | Every group, the root group included. Nested groups have role="group" named by their group-name heading.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `GhostQueryBuilder` | `data-part="group-header"`     | Header of a group: its name, the Match radio group, the NOT checkbox, the app's own actions and Remove group.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `GhostQueryBuilder` | `data-part="group-name"`       | Visible heading that names a nested group, such as "Group 2: Any condition (OR)".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `GhostQueryBuilder` | `data-part="combinator"`       | The Match label and its All/Any GhostRadioGroup; in read-only mode, the root's combinator text.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `GhostQueryBuilder` | `data-part="not"`              | The label wrapping the NOT GhostCheckbox; in read-only mode, the root's NOT text.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `GhostQueryBuilder` | `data-part="children"`         | The &lt;ul&gt; of a group's conditions and nested groups. Each item is an &lt;li&gt;.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `GhostQueryBuilder` | `data-part="connector"`        | Visible AND/OR text between the items of a group, aria-hidden because the group name states it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `GhostQueryBuilder` | `data-part="rule"`             | A condition: role="group" named "Condition N", holding the field, operator and value parts, the app's own actions and its remove button. Those cells are direct children of rule, so select them with a child combinator, such as [data-part='rule'] &gt; [data-part='value'].                                                                                                                                                                                                                                                                                                                                                                                   |
| `GhostQueryBuilder` | `data-part="field"`            | Wrapper of a condition's Field GhostSelect, its label and its issue; static text in read-only mode. Its popup, and the Operator popup, are portaled to &lt;body&gt; and carry the class ghost-query-builder-listbox. The nested GhostSelect renders its own trigger and value parts, so select this cell as [data-part='rule'] &gt; [data-part='field'].                                                                                                                                                                                                                                                                                                         |
| `GhostQueryBuilder` | `data-part="operator"`         | Wrapper of a condition's Operator GhostSelect, or the operator as static text for an unavailable field or in read-only mode. The nested GhostSelect renders its own trigger and value parts, so select this cell as [data-part='rule'] &gt; [data-part='operator'].                                                                                                                                                                                                                                                                                                                                                                                              |
| `GhostQueryBuilder` | `data-part="value"`            | Wrapper of a condition's value editor (the `value` slot or the built-in editor), its label and its issue; static text in read-only mode or for an unavailable field. A range editor holds a role="group" named by the Value label with "From" and "To" labels and controls. Date popups are portaled to &lt;body&gt; and carry the class ghost-query-builder-calendar; choice popups carry ghost-query-builder-listbox. The Field, Operator and choice Value GhostSelects each render their own value part inside the condition, so [data-part='value'] alone also matches their selected text; select this cell as [data-part='rule'] &gt; [data-part='value']. |
| `GhostQueryBuilder` | `data-part="value-text"`       | Text of a retained value the built-in editor cannot show in its control, such as a restored unparseable date or a value kept across an operator change. It is part of the control's description and disappears once an edit replaces the value.                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `GhostQueryBuilder` | `data-part="label"`            | Visible Field, Operator and Value label of a condition's control, and the From and To labels of a range editor, referenced by the control's aria-labelledby.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `GhostQueryBuilder` | `data-part="item-actions"`     | Wrapper of the `itemActions` slot, before the remove button of a condition or nested group. Rendered only when the slot is used, and never while read-only.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `GhostQueryBuilder` | `data-part="remove"`           | Native button that removes a condition or a nested group. Its name includes the position and a summary. Carries the ghost-button class with data-tone="neutral", so a theme scope styles it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `GhostQueryBuilder` | `data-part="add-rule"`         | Native button that appends a condition to a group and focuses its Field control. Carries the ghost-button class with data-tone="neutral".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `GhostQueryBuilder` | `data-part="add-group"`        | Native button that appends a group with one condition. Absent at maxDepth. Carries the ghost-button class with data-tone="neutral".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `GhostQueryBuilder` | `data-part="issue"`            | Text of a shown issue, rendered next to its control and referenced by that control's aria-describedby.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `GhostQueryBuilder` | `data-part="empty"`            | Default content inside an empty root group (messages.emptyRoot), replaced by the `empty` slot.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `GhostQueryBuilder` | `data-part="status"`           | Visually hidden polite status region that announces additions, copies, moves, removals, Apply results and restore results. It starts empty.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `GhostQueryBuilder` | `data-combinator`: `and`, `or` | On groups: the group's combinator.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `GhostQueryBuilder` | `data-negated` (presence)      | Present on groups with NOT turned on.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `GhostQueryBuilder` | `data-depth`: `1`, `2`, `3`    | On groups and rules: nesting level, counting the root group as 1. Restored filters can be deeper than maxDepth.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `GhostQueryBuilder` | `data-invalid` (presence)      | Present on rules and groups that have a shown issue.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `GhostQueryBuilder` | `data-retired` (presence)      | Present on a rule whose stored field is unknown, retired, duplicated or set up incorrectly.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `GhostQueryBuilder` | `data-disabled` (presence)     | Present on the root while disabled.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `GhostQueryBuilder` | `data-readonly` (presence)     | Present on the root while read-only (and not disabled).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

<!-- @generated docs-api:styling/ghost-query-builder end -->

## Custom markup {#use-ghost-query-builder}

`useGhostQueryBuilder` holds all behavior: the draft and applied state, tree
edits, Apply, restore, reset and clear. Call it to render your own markup.
`duplicateNode(nodeId)` returns the id of the copy, or `null` when nothing was
inserted. `moveNode(nodeId, groupId, index?)` returns whether the item moved; `index`
counts without the moved item, and the default is the end of the group.
Names, issue relationships, focus movement and announcements are then yours
to provide, as described in [Accessibility](#accessibility) and
[Keyboard and focus](#keyboard).

## API

<!-- @generated docs-api:vue/ghost-query-builder begin -->

<!-- Source: packages/vue/manifests/ghost-query-builder.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop                | Type                                    | Default  | Description                                                                                                                                                       |
| ------------------- | --------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `applyDefault`      | `boolean`                               | `false`  | When the default expression has no blocking issue, it is also the initial applied expression at revision `1`. No `apply` event is emitted.                        |
| `createId`          | `((kind: 'group' \| 'rule') => string)` | —        | Mints ids for nodes the user adds. Never called during setup, so a random or counter id is SSR-safe. A returned duplicate is a development error and is replaced. |
| `defaultExpression` | `unknown`                               | —        | Initial draft, read once at setup through `validateQueryExpression`. Malformed input starts an empty draft and warns in development.                              |
| `disabled`          | `boolean`                               | `false`  | Disables every control. Programmatic `restore`, `reset`, `clear` and `apply` still work.                                                                          |
| `fields`            | `readonly GhostQueryField[]`            | Required | Consumer-owned schema. Reactive: a change revalidates the draft and never changes the applied expression.                                                         |
| `maxDepth`          | `number`                                | `3`      | Nesting levels the user can create, counting the root as 1.                                                                                                       |
| `messages`          | `Partial<GhostQueryBuilderMessages>`    | —        | Reactive overrides for every component-owned string. Omitted entries use the English defaults.                                                                    |
| `readonly`          | `boolean`                               | `false`  | Renders the draft as static text with no form controls and no add or remove actions. `disabled` takes precedence.                                                 |

| Event   | Payload                        | Description                                                                                                                                                                                                                                     |
| ------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apply` | `GhostQueryApplyEvent<Fields>` | After every successful Apply, including a programmatic one, a restore with `apply: true` and an Apply of an unchanged draft. The expression is a fresh, frozen, deep copy; `revision` increases by one each time. A failed Apply emits nothing. |

| Slot          | Slot props                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Description                                                                                                                                                                                  |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `actions`     | `applied: { readonly version: 1; readonly root: { readonly kind: 'group'; readonly id: string; readonly combinator: 'and' \| 'or'; readonly not: boolean; readonly children: readonly (any \| GhostQueryDeepReadonly<GhostQueryRuleForField<Fields[number]>>)[]; }; } \| null`, `appliedIssues: readonly GhostQueryIssue[]`, `apply: (options?: { focus?: boolean; }) => GhostQueryApplyResult<Fields>`, `clear: () => void`, `dirty: boolean`, `issues: readonly GhostQueryIssue[]`, `reset: () => void`, `revision: number`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Renders after the root group, typically Apply, Reset and the app's Save button.                                                                                                              |
| `empty`       | —                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Renders inside an empty root group, before its Add condition button.                                                                                                                         |
| `itemActions` | `canMoveDown: boolean`, `canMoveUp: boolean`, `disabled: boolean`, `duplicate: () => void`, `groups: readonly { id: string; name: string; }[]`, `id: string`, `kind: 'group' \| 'rule'`, `move: (by: -1 \| 1) => void`, `moveTo: (groupId: string) => void`, `name: string`, `summary: string`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Renders for every condition and nested group, before its Remove button: the app's own duplicate and move controls. Not rendered while read-only. Bindings: `GhostQueryItemActionsSlotProps`. |
| `value`       | `controlProps: GhostQueryValueControlProps`, `DefaultEditor: Component`, `field: Extract<Fields[number], { id: Fields[number]['id']; }>`, `fieldId: Fields[number]['id']`, `fieldType: Extract<Fields[number], { id: Fields[number]['id']; }>['type']`, `operator: string`, `rule: { readonly kind: 'rule'; readonly id: string; readonly field: string \| null; readonly operator: string \| null; readonly value?: string \| number \| boolean \| readonly string[] \| { readonly start: string; readonly end: string; } \| { readonly min: number; readonly max: number; } \| { readonly start: string \| null; readonly end: string \| null; } \| { readonly min: number \| null; readonly max: number \| null; } \| { readonly kind: 'stored'; readonly raw: unknown; }; }`, `setPending: (message: null \| string) => void`, `setValue: (value: GhostQueryDraftValueForField<Extract<Fields[number], { id: Fields[number]['id']; }>> \| undefined) => void`, `value: GhostQueryDeepReadonly<GhostQueryDraftValueReadFor<Fields, Fields[number]['id']>> \| undefined` | Replaces the value editor of every rule that has a usable field and an operator that takes a value.                                                                                          |

<!-- @generated docs-api:vue/ghost-query-builder end -->

### Template ref {#template-ref}

The template ref exposes `apply(options?)`, `restore(input, options?)`,
`reset()` and `clear()`, and the read-only state `draft`, `applied`,
`revision`, `dirty`, `issues` and `appliedIssues`
(`GhostQueryBuilderExposed<Fields>`). The `actions` slot binds the same
members except `restore` and `draft` (`GhostQueryActionsSlotProps<Fields>`).
The `value` slot binds `GhostQueryValueSlotProps<Fields>`: `fieldId`,
`fieldType`, `field`, `rule`, `operator`, `value`, `setValue`, `setPending`,
`controlProps` and `DefaultEditor`. The `itemActions` slot binds
`GhostQueryItemActionsSlotProps`.

### Issue codes {#issue-codes}

| Code                    | Attached to | Meaning                                               |
| ----------------------- | ----------- | ----------------------------------------------------- |
| `field-required`        | field       | No field chosen yet.                                  |
| `field-unknown`         | field       | The stored field id is not in the schema.             |
| `field-retired`         | field       | The field is retired.                                 |
| `field-duplicate`       | field       | The schema defines the field id more than once.       |
| `field-misconfigured`   | field       | The field is set up incorrectly.                      |
| `operator-incompatible` | operator    | The operator does not work with the field.            |
| `value-required`        | value       | No value entered.                                     |
| `value-incomplete`      | value       | One end of a range is missing.                        |
| `value-pending`         | value       | An editor holds text it has not committed.            |
| `value-invalid`         | value       | The value does not fit the field and operator.        |
| `value-out-of-range`    | value       | The value is outside the field's `min` and `max`.     |
| `range-order`           | value       | The start of a range is after its end.                |
| `option-retired`        | value       | A chosen option is retired.                           |
| `value-rejected`        | value       | The field's `validate` returned a message.            |
| `group-empty`           | group       | A nested group, or a negated root, has no conditions. |
