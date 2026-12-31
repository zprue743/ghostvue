# GhostDiff

`GhostDiff` shows what changed between two texts. Pass the text before and the
text after, and it marks the added and removed lines, keeps a few unchanged
lines around each change, and replaces the rest with a marker. GhostVue compares
the texts itself, so there is no diff library to install. If your server already
knows what changed, [pass its hunks](#hunks) instead. Import it from
`@ghostvue/themes` for the default styling; the behavior comes from the headless
component in `@ghostvue/vue`. [`GhostDiffSideBySide`](#side-by-side) shows the same
change with the old and the new text next to each other. To show a single text, use
[`GhostCodeBlock`](./code-block.md).

## Show a changed file {#themed-use}

<GhostExample id="diff/file-change" />

`title` names the file in the header and names the table for assistive
technology ("Changes in src/session.ts"). Pass it whenever a page shows more
than one diff. Controls for the whole file, such as **Accept**, go in the
`actions` slot.

```vue
<GhostDiff :before="before" :after="after" title="src/session.ts" />
```

- **A new file** has an empty `before`, so every line is added. **A deleted
  file** has an empty `after`.
- **While a text is loading**, show your own placeholder. An empty string would
  read as a new or deleted file.
- **`context-lines`** sets how many unchanged lines stay around a change (3 by
  default). Bind `Infinity` to show every line, for example from your own "Show
  whole file" button.
- **When nothing changed**, the header says "No changed lines" and there is no
  table. With `Infinity` the text stays, with no line marked, so a document does
  not disappear when its last change is refused.

## Highlight the lines {#highlight}

<GhostExample id="diff/highlighted" />

GhostVue does not bundle a syntax highlighter. The `line` slot replaces the text
of one line and receives `line`, with its `text`, its `change` and its number in
each text. A highlighter needs the whole file to get tokens right, so highlight
`before` and `after` once each and pick the line by number:

- a removed line has an `afterLine` of `null`, so use its `beforeLine`;
- any other line has an `afterLine`.

With Shiki, copy [`useShikiLines`](./code-block.md#line-tokens) and its CSS from
the code block page, and call it once per text:

```vue
<script setup lang="ts">
import { GhostDiff, type GhostDiffLine } from '@ghostvue/themes'

import { useShikiLines } from './use-shiki-lines'

const props = defineProps<{ before: string; after: string }>()

// A lone `\r` ends a line in the diff, but not in Shiki.
const lineFeeds = (text: string) => text.replace(/\r\n?/g, '\n')
const beforeLines = useShikiLines(() => lineFeeds(props.before), 'ts')
const afterLines = useShikiLines(() => lineFeeds(props.after), 'ts')

function tokensOf(line: GhostDiffLine) {
  return line.afterLine === null
    ? beforeLines.value?.[(line.beforeLine ?? 0) - 1]
    : afterLines.value?.[line.afterLine - 1]
}
</script>

<template>
  <GhostDiff :before="before" :after="after">
    <template #line="{ line }"
      ><template v-if="tokensOf(line)"
        ><span
          v-for="(token, position) in tokensOf(line)"
          :key="position"
          :style="token.htmlStyle"
          >{{ token.content }}</span
        ></template
      ><template v-else>{{ line.text }}</template></template
    >
  </GhostDiff>
</template>
```

With another highlighter, render `line.text` while it loads and whenever the
tokens you hold were made from an earlier text. Render the same characters as
`line.text`. If you render highlighter HTML with `v-html`, making sure it is
safe is up to you: the component never calls `v-html`.

Added and removed rows have a pale tint, so check your highlighter's colors
against it in light and dark mode.

## Mark the changed words {#words}

<GhostExample id="diff/changed-words" />

Render `GhostDiffWords` in the `line` slot to mark the words that changed inside
a line. It is an import of its own, so a page that does not use it does not
load it. The themed diff styles its marks.

```vue
<template #line="{ line }">
  <GhostDiffWords :line="line" />
</template>
```

- **Lines are paired by position.** In one change, the first removed line is
  compared with the first added one, and so on. If a line is inserted right above
  a changed one, the pairs shift and usually nothing is marked.
- **A partly different word is marked as a whole.** Upper and lower case count.
- **Nothing is marked** when less than a third of the line stayed the same, for a
  line without a partner, and when a line is longer than 5,000 characters.
- **Plain text only.** It cannot be combined with highlighted tokens: the `line`
  slot holds one or the other.

`line.counterpart` is the text the line is compared with, if you want to mark
changes yourself.

## Show old and new text side by side {#side-by-side}

<GhostExample id="diff/side-by-side" />

`GhostDiffSideBySide` puts the old text on the left and the new text on the right.
It takes the props, slots, messages and template ref of `GhostDiff`, so one button
can switch between the two:

```vue
<component
  :is="sideBySide ? GhostDiffSideBySide : GhostDiff"
  :before="before"
  :after="after"
  title="returns.md"
/>
```

The switch renders another component, also around your `actions`. The example puts
the focus back on its button after each press. Your app remembers the choice.

- **One column is the better default.** A screen reader that goes through the table
  row by row reads an unchanged line twice in the side-by-side view. Going down one
  text column reads one file, with "Removed" or "Added" before a changed line.
- **Lines always wrap**, so `wrap` has no effect.
- **Below 720 pixels it shows one column.** `min-width` sets another limit, in
  pixels of the component's own width. While the focus is inside the table, for
  example in a comment field, the layout stays and changes once the focus has left.
  Other content below lines is rendered again then, so keep drafts in your own state.
- **Pairs go by position**, as for [changed words](#words). When one side of a
  change has more lines, it goes on beside empty cells.
- **Copying takes one side.** A selection holds the lines of the side it started on,
  without numbers, signs, and content below lines. To select the other side, press
  there first.
- **`belowLine`** puts its content under the line's own side, and under the right side
  for an unchanged line. `hunk` comes with the line in the last row of a change: the new
  line, or the old one when the new side is empty there. Data that you keep by
  `hunk.index`, or by side and line number, fits both views.

An app that imports only `GhostDiff` does not load the side-by-side view.

## Review a diff {#review}

The `belowLine` slot places your content in a row of its own below a line. It is
called once for each shown line with that `line`, and with a `hunk` below the
last line of each change. A line gets a row only when the slot renders something,
so put a `v-if` in the slot. A component counts as content even when it renders
nothing.

```vue
<GhostDiff :before="before" :after="after" title="deploy.yml">
  <template #belowLine="{ line, hunk }">
    <MyReviewActions v-if="hunk" :hunk="hunk" />
  </template>
</GhostDiff>
```

`hunk` has the position of the change in the diff as `index`, and the lines it
replaces: `beforeStart`, `beforeCount`, `afterStart` and `afterCount`. While
`before`, `after` and their [starts](#excerpts) stay the same, so do these
numbers, also when `context-lines` changes.

While the code scrolls sideways, the content stays in view. It starts at the left
like the table; on a right-to-left page, set `dir` on your own element. When
`before` or `after` changes, rows can be created again, so keep drafts in your own
state.

### Accept or reject each change {#accept-reject}

<GhostExample id="diff/review-actions" />

Keep `before` and `after` as they are until the review is submitted. Nothing
moves under the reader then, and the focus stays on the pressed button. Store one
decision for each `hunk.index`, and drop them all when one of the texts changes.
`applyReview` in the example builds the resulting text; copy it into your app.

A line that differs only in its line ending is not part of a change. The example
offers the new line endings as one choice for the whole file.

### Comments {#comments}

<GhostExample id="diff/comments" />

Store a thread with its side and line number: `beforeLine` for a removed line,
`afterLine` for any other. A thread on a skipped line is not shown, so the example
shows every line while the file has threads. That also works when no change is left: with `Infinity` the
lines stay. When a text changes, line numbers can move, so move the threads with them.

## Show the line numbers of an excerpt {#excerpts}

<GhostExample id="diff/excerpt" />

When `before` and `after` are parts of larger files, say where each part starts.
`before-start` and `after-start` are the numbers of their first lines, 1 by
default:

```vue
<GhostDiff
  :before="oldPart"
  :after="newPart"
  :before-start="31"
  :after-start="27"
/>
```

They move every number the diff gives out: the ones on screen, `beforeLine` and
`afterLine` in the `line` and `belowLine` slots, and `beforeStart` and
`afterStart` of `hunk`. So a [comment](#comments) is stored with the line number
of the file. `GhostDiffSideBySide` takes both props too.

- **Code that cuts your texts by these numbers** has to subtract the start
  again. In the [highlighter](#highlight), a removed line is
  `beforeLines[line.beforeLine - beforeStart]`, and any other line is
  `afterLines[line.afterLine - afterStart]`.
- **To build the [accepted text](#accept-reject)** of the excerpts, give
  `applyReview` numbers that count from 1:

  ```ts
  const inExcerpt = (hunk: GhostDiffHunk): GhostDiffHunk => ({
    ...hunk,
    beforeStart: hunk.beforeStart - beforeStart + 1,
    afterStart: hunk.afterStart - afterStart + 1,
  })
  ```

  A stored `hunk` has the numbers of the starts it was read with. When a start
  changes, drop your stored decisions, as for a changed text.

- **Markers** count only lines of the two texts. There is none for the lines of
  the file before or after an excerpt, because the diff does not have them.
- **A start below 1, a fraction or `NaN`** counts as 1, with a development
  warning.
- **With [`hunks`](#hunks)** these props do not apply, because each hunk has its
  own starts.

## Show changes from a server {#hunks}

<GhostExample id="diff/server-hunks" />

When a file is large, or your server already knows what changed, pass `hunks`
instead of `before` and `after`. The page then loads only the lines it shows.

```vue
<GhostDiff
  :hunks="change.hunks"
  :after-line-count="change.newLineCount"
  title="prices.csv"
/>
```

A hunk has the changed lines with a few unchanged lines around them, and the
number of its first line in each text:

```ts
interface GhostDiffSourceHunk {
  beforeStart: number // from 1
  afterStart: number // from 1
  lines: { change: 'added' | 'removed' | 'unchanged'; text: string }[]
}
```

- **Every given line is shown**, also when none of them changed. The server decides how
  many unchanged lines go with a change, and `context-lines` has no effect.
- **Markers** for skipped lines follow from the line numbers. After the last hunk
  they need `after-line-count`, the number of lines in the new text. Without it
  nothing is shown there, and a reader cannot tell whether the file goes on.
- **A side without lines** has no first line, for example the old side of an
  insertion without context. Its start is not read, so the numbers that Git and
  diff libraries write there all work.
- **The counts** in the header are those of the given lines. If your server cuts
  off a long diff, say so on the page or in `messages.summary`.
- **To change the diff, pass a new array.** An empty one means that nothing
  changed. While the hunks are loading, show your own placeholder.
- **Line endings** are unknown, so there is no note about them.

[Marked words](#words) and the [`belowLine` slot](#review) work as with two texts,
and `hunk` has the same values for the same change. The browser cannot build the
accepted text without the whole file, so send the decisions to your server. A
[highlighter](#highlight) that sees only a part can color a line wrongly, for
example inside a long comment; your server can send the tokens by line number.

If the numbers of a hunk do not fit the hunks before it, the lines are still
shown, without a marker before them, and a development warning names the hunk.

### Make the hunks {#make-hunks}

With the npm package [`diff`](https://www.npmjs.com/package/diff):

```ts
import { structuredPatch } from 'diff'
import type { GhostDiffSourceHunk } from '@ghostvue/vue'

const changes = { '+': 'added', '-': 'removed', ' ': 'unchanged' } as const

export function hunksOf(before: string, after: string): GhostDiffSourceHunk[] {
  const patch = structuredPatch('', '', before, after, '', '', { context: 3 })
  return patch.hunks.map((hunk) => ({
    beforeStart: hunk.oldStart,
    afterStart: hunk.newStart,
    lines: hunk.lines
      // "\\ No newline at end of file" is a remark, not a line.
      .filter((line) => !line.startsWith('\\'))
      .map((line) => ({
        change: changes[line.charAt(0) as keyof typeof changes],
        text: line.slice(1),
      })),
  }))
}
```

For two equal texts this returns no hunks, whatever `context` you ask for, and Git
prints nothing. To keep a whole document on the page when nothing changed, send one
hunk with every line:

```ts
const unchanged: GhostDiffSourceHunk = {
  beforeStart: 1,
  afterStart: 1,
  lines: textLines.map((text) => ({ change: 'unchanged', text })),
}
```

A patch as text needs a parser first. The same package has `parsePatch`, whose
hunks have this shape too.

## Compare prose {#prose}

<GhostExample id="diff/prose" />

`wrap` wraps long lines instead of scrolling them sideways. Texts are compared
line by line, and a paragraph is often one line, so a one-word edit shows the
whole paragraph as removed and added. [Mark the changed words](#words) to show
what is different.

## How lines are compared {#comparison}

- Whitespace counts. To ignore it, normalize both texts before you pass them.
- Line endings are not shown as changes. When lines that look the same end
  differently (`\n` and `\r\n`, or a final line break only one text has), a note
  under the header says how many, so a changed file never looks unchanged.
- For everyday edits the result is the smallest set of changes. When more than
  1,000 lines differ, it is still correct, but it can mark more lines than
  necessary.

<GhostExample id="diff/line-endings" />

### Large files {#large-files}

Comparing is fast for files of about 10,000 lines, and changing `context-lines`
or `wrap` does not compare again. Every shown line is a table row, so rendering
is what costs time: put a diff with more than about 2,000 shown lines, such as a
new generated file, behind a button. Lock files are a common case. When loading both
texts is the problem, let the server compare them and [pass the hunks](#hunks).

## Show counts in a file list {#counts}

A template ref exposes `added` and `removed`, so a page that renders its diffs
can repeat the counts next to each file name.

```vue
<script setup lang="ts">
import { useTemplateRef } from 'vue'

import { GhostDiff, type GhostDiffExposed } from '@ghostvue/themes'

const diff = useTemplateRef<GhostDiffExposed>('diff')
</script>

<template>
  <a href="#session">src/session.ts (+{{ diff?.added }})</a>
  <GhostDiff
    id="session"
    ref="diff"
    :before="before"
    :after="after"
    title="src/session.ts"
  />
</template>
```

When the page does not render the diffs, for example a list that opens one file
at a time, get the same counts from `computeLineDiff` in
[`@ghostvue/core/diff`](../tooling/core.md#diff). It also runs on a server.

## Accessibility

| Topic             | Behavior                                                                                                                                                                                                                                                                                  |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Structure         | A native table with four columns: old line, new line, change and text. Table commands in a screen reader reach a line's number, its change and its text. The column headers are visually hidden.                                                                                          |
| Change            | `+` and `-` are visible and hidden from assistive technology, which gets "Added" or "Removed" instead. Neither depends on color.                                                                                                                                                          |
| Skipped lines     | A table row with visible text, such as "12 unchanged lines".                                                                                                                                                                                                                              |
| Scrolling         | While a line overflows and nothing inside can be focused, the scrolling area is a tab stop and a region with the table's name, so keyboard users can scroll it with the arrow keys. It is always left to right.                                                                           |
| Updates           | Nothing is announced when the texts change. If your page replaces a diff in place, announce that yourself.                                                                                                                                                                                |
| Forced colors     | The tints are gone; the signs, their texts, a solid edge on changed rows and the line under a marked word remain.                                                                                                                                                                         |
| Marked words      | A `<mark>` with an underline. No text is added for a screen reader: it reads both lines in full.                                                                                                                                                                                          |
| Side by side      | A table with four columns: old line, old text, new line and new text. "Removed" or "Added" comes before the text in the same cell. Lines wrap, so it scrolls only for something wide that you put below a line. The scrolling area is then a tab stop and a region with the table's name. |
| Rows below a line | A table row after its line, with one cell across all columns, or one for each side. Controls in it follow the document order.                                                                                                                                                             |
| Selection         | Only line text and your content below a line can be selected, so copying lines leaves out numbers, signs and markers. For code only, set `user-select: none` on your content. [Side by side](#side-by-side), a selection of several lines holds the lines of one side only.               |

## Advanced: headless composition

<GhostExample id="diff/headless" />

The headless component scrolls long lines, keeps their spaces and writes the
signs and texts without a theme. Style it on the hooks below.

## Styling hooks {#styling}

<!-- @generated docs-api:styling/ghost-diff begin -->

<!-- Source: styling in packages/vue/manifests/ghost-diff.manifest.json, packages/vue/manifests/ghost-diff-side-by-side.manifest.json, packages/vue/manifests/ghost-diff-words.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component             | Hook                                           | Description                                                                                                                                                                                                      |
| --------------------- | ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostDiffSideBySide` | `data-part="root"`                             | Diff container (div, no role) that fills its parent. Consumer class, style and other attributes land here. Carries data-layout, and data-wrap at all times.                                                      |
| `GhostDiffSideBySide` | `data-part="header"`                           | Title, summary and the actions slot. Always rendered. No role.                                                                                                                                                   |
| `GhostDiffSideBySide` | `data-part="title"`                            | Title text or the title slot, when either is given.                                                                                                                                                              |
| `GhostDiffSideBySide` | `data-part="summary"`                          | Counts of added and removed lines in words, or messages.noChanges.                                                                                                                                               |
| `GhostDiffSideBySide` | `data-part="note"`                             | Paragraph under the header when lines shown as unchanged end differently in the two texts.                                                                                                                       |
| `GhostDiffSideBySide` | `data-part="viewport"`                         | Container of the table with dir=ltr. Lines wrap, so it scrolls only for content below a line that is wider than its side; it is then a tab stop and a region with the table's name. Absent when no line changed. |
| `GhostDiffSideBySide` | `data-part="table"`                            | Native table named by messages.label(title), with one row per shown line. Its column headers are visually hidden.                                                                                                |
| `GhostDiffSideBySide` | `data-part="line"`                             | Table row with a line on one side or both. In one column it is one line and has data-change itself.                                                                                                              |
| `GhostDiffSideBySide` | `data-part="gap"`                              | Table row across both sides that stands for a run of skipped unchanged lines, with visible text.                                                                                                                 |
| `GhostDiffSideBySide` | `data-part="before-line"`                      | Cell with the line number in the old text.                                                                                                                                                                       |
| `GhostDiffSideBySide` | `data-part="after-line"`                       | Cell with the line number in the new text.                                                                                                                                                                       |
| `GhostDiffSideBySide` | `data-part="change"`                           | Plus or minus sign before the text of a changed line, hidden from assistive technology; its visually hidden text equivalent follows. In one column it is a cell with both.                                       |
| `GhostDiffSideBySide` | `data-part="content"`                          | Cell with the change and the text of one side.                                                                                                                                                                   |
| `GhostDiffSideBySide` | `data-part="text"`                             | &lt;code&gt; with translate=no that holds the line's text or the line slot. Only one side is selectable once a side was pressed.                                                                                 |
| `GhostDiffSideBySide` | `data-part="empty"`                            | Cell across a side that has no line, or nothing below its line, in this row.                                                                                                                                     |
| `GhostDiffSideBySide` | `data-part="below-row"`                        | Table row under a line, there only while the belowLine slot renders something for one of its lines.                                                                                                              |
| `GhostDiffSideBySide` | `data-part="below"`                            | Cell with the belowLine slot, across the side of its line.                                                                                                                                                       |
| `GhostDiffSideBySide` | `data-change`: `added`, `removed`, `unchanged` | On the number and the content cell of each side; in one column on each line row.                                                                                                                                 |
| `GhostDiffSideBySide` | `data-layout`: `side-by-side`, `one-column`    | On the root: two sides, or one column below minWidth. side-by-side on the server.                                                                                                                                |
| `GhostDiffSideBySide` | `data-overflow`: `none`, `horizontal`          | On the viewport: measured horizontal overflow, none on the server.                                                                                                                                               |
| `GhostDiffSideBySide` | `data-side`: `before`, `after`                 | On the content cell of each side.                                                                                                                                                                                |
| `GhostDiffSideBySide` | `data-wrap` (presence)                         | On the root at all times.                                                                                                                                                                                        |
| `GhostDiffWords`      | `data-part="word"`                             | &lt;mark&gt; around each changed part of the line. The themed diff gives it a stronger tint of the row's color and an underline.                                                                                 |

<!-- @generated docs-api:styling/ghost-diff end -->

## API

<!-- @generated docs-api:themes/ghost-diff begin -->

<!-- Source: packages/themes/manifests/ghost-diff.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostDiff` API, which it forwards.

<!-- @generated docs-api:themes/ghost-diff end -->

### GhostDiff

<!-- @generated docs-api:vue/ghost-diff begin -->

<!-- Source: packages/vue/manifests/ghost-diff.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop             | Type                             | Default | Description                                                                                                                                                                                                                                                                |
| ---------------- | -------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `after`          | `string`                         | —       | The new text. An empty string means every line of `before` is removed (a deleted file). Not used with `hunks`.                                                                                                                                                             |
| `afterLineCount` | `number`                         | —       | Number of lines in the whole new text. Only used with `hunks`: when lines follow the last hunk, a marker says how many. Without it, nothing is shown there.                                                                                                                |
| `afterStart`     | `number`                         | `1`     | Number of the first line of `after`, 1-based, like `beforeStart` for the new text. Not used with `hunks`, which have a start of their own.                                                                                                                                 |
| `before`         | `string`                         | —       | The old text. An empty string means there was no text, so every line of `after` is added (a new file). Not used with `hunks`.                                                                                                                                              |
| `beforeStart`    | `number`                         | `1`     | Number of the first line of `before`, 1-based, for an excerpt of a file. Moves every old line number that is shown or given to a slot. A number below 1, a fraction or `NaN` warns in development and counts as 1. Not used with `hunks`, which have a start of their own. |
| `contextLines`   | `number`                         | `3`     | Unchanged lines kept on each side of a change. A whole number of 0 or more, or `Infinity` to show every line, also when nothing changed. Any other value warns in development and `3` is used.                                                                             |
| `hunks`          | `readonly GhostDiffSourceHunk[]` | —       | Changes that are already computed, in order, in place of `before` and `after`. Every given line is shown, also when none of them changed, so `contextLines` has no effect. An empty array means that nothing changed. To change it, pass a new array.                      |
| `messages`       | `Partial<GhostDiffMessages>`     | `"{}"`  | Text overrides, merged over the defaults. Read at render.                                                                                                                                                                                                                  |
| `title`          | `string`                         | —       | Header title, usually a file name. Also part of the table's accessible name, so pass it when a page has more than one diff. Replaces the native `title` attribute.                                                                                                         |
| `wrap`           | `boolean`                        | `false` | `false` keeps each line on one row and scrolls sideways. `true` wraps long lines, which suits prose. Spaces and tabs are preserved in both.                                                                                                                                |

| Slot        | Slot props                                                | Description                                                                                                                                                                                                                   |
| ----------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `actions`   | —                                                         | Controls for the whole diff, after the summary in the header.                                                                                                                                                                 |
| `belowLine` | `hunk: GhostDiffHunk \| undefined`, `line: GhostDiffLine` | Content in a row of its own below a line, such as controls for one change or comments. Called once per shown line; a line where it renders nothing gets no row. A component counts as content, so put the `v-if` in the slot. |
| `line`      | `line: GhostDiffLine`                                     | Replaces the text of one line, for highlighted tokens. Phrasing content only, with the same characters as `line.text` and no line break.                                                                                      |
| `title`     | —                                                         | Replaces the title text, for example with a heading. The accessible name of the table still comes from the `title` prop, so pass both.                                                                                        |

<!-- @generated docs-api:vue/ghost-diff end -->

### GhostDiffSideBySide

<!-- @generated docs-api:vue/ghost-diff-side-by-side begin -->

<!-- Source: packages/vue/manifests/ghost-diff-side-by-side.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop             | Type                             | Default | Description                                                                                                                                                                                                                                                                |
| ---------------- | -------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `after`          | `string`                         | —       | The new text. An empty string means every line of `before` is removed (a deleted file). Not used with `hunks`.                                                                                                                                                             |
| `afterLineCount` | `number`                         | —       | Number of lines in the whole new text. Only used with `hunks`: when lines follow the last hunk, a marker says how many. Without it, nothing is shown there.                                                                                                                |
| `afterStart`     | `number`                         | `1`     | Number of the first line of `after`, 1-based, like `beforeStart` for the new text. Not used with `hunks`, which have a start of their own.                                                                                                                                 |
| `before`         | `string`                         | —       | The old text. An empty string means there was no text, so every line of `after` is added (a new file). Not used with `hunks`.                                                                                                                                              |
| `beforeStart`    | `number`                         | `1`     | Number of the first line of `before`, 1-based, for an excerpt of a file. Moves every old line number that is shown or given to a slot. A number below 1, a fraction or `NaN` warns in development and counts as 1. Not used with `hunks`, which have a start of their own. |
| `contextLines`   | `number`                         | `3`     | Unchanged lines kept on each side of a change. A whole number of 0 or more, or `Infinity` to show every line, also when nothing changed. Any other value warns in development and `3` is used.                                                                             |
| `hunks`          | `readonly GhostDiffSourceHunk[]` | —       | Changes that are already computed, in order, in place of `before` and `after`. Every given line is shown, also when none of them changed, so `contextLines` has no effect. An empty array means that nothing changed. To change it, pass a new array.                      |
| `messages`       | `Partial<GhostDiffMessages>`     | `"{}"`  | Text overrides, merged over the defaults. Read at render.                                                                                                                                                                                                                  |
| `minWidth`       | `number`                         | `720`   | The component's own width in pixels from which it shows two sides. Narrower, it shows the one column of `GhostDiff`, wrapped.                                                                                                                                              |
| `title`          | `string`                         | —       | Header title, usually a file name. Also part of the table's accessible name, so pass it when a page has more than one diff. Replaces the native `title` attribute.                                                                                                         |

| Slot        | Slot props                                                | Description                                                                                                                                                                                                                   |
| ----------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `actions`   | —                                                         | Controls for the whole diff, after the summary in the header.                                                                                                                                                                 |
| `belowLine` | `hunk: GhostDiffHunk \| undefined`, `line: GhostDiffLine` | Content in a row of its own below a line, such as controls for one change or comments. Called once per shown line; a line where it renders nothing gets no row. A component counts as content, so put the `v-if` in the slot. |
| `line`      | `line: GhostDiffLine`                                     | Replaces the text of one line, for highlighted tokens. Phrasing content only, with the same characters as `line.text` and no line break.                                                                                      |
| `title`     | —                                                         | Replaces the title text, for example with a heading. The accessible name of the table still comes from the `title` prop, so pass both.                                                                                        |

<!-- @generated docs-api:vue/ghost-diff-side-by-side end -->

### GhostDiffWords

<!-- @generated docs-api:vue/ghost-diff-words begin -->

<!-- Source: packages/vue/manifests/ghost-diff-words.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop   | Type            | Default  | Description                          |
| ------ | --------------- | -------- | ------------------------------------ |
| `line` | `GhostDiffLine` | Required | The `line` slot prop of `GhostDiff`. |

<!-- @generated docs-api:vue/ghost-diff-words end -->

### Messages {#messages}

`messages` is merged over these defaults and read at render.

| Message               | Default                                                                                              |
| --------------------- | ---------------------------------------------------------------------------------------------------- |
| `label`               | `title ? 'Changes in ' + title : 'Changes'`                                                          |
| `summary`             | `added + ' added, ' + removed + ' removed'`                                                          |
| `noChanges`           | `'No changed lines'`                                                                                 |
| `skipped`             | `'1 unchanged line'`, or `count + ' unchanged lines'`                                                |
| `lineEndings`         | `'1 line differs only in its line ending.'`, or `count + ' lines differ only in their line ending.'` |
| `added`               | `'Added'`                                                                                            |
| `removed`             | `'Removed'`                                                                                          |
| `beforeLineHeader`    | `'Old line'`                                                                                         |
| `afterLineHeader`     | `'New line'`                                                                                         |
| `changeHeader`        | `'Change'`                                                                                           |
| `contentHeader`       | `'Text'`                                                                                             |
| `beforeContentHeader` | `'Old text'`, in `GhostDiffSideBySide` only                                                          |
| `afterContentHeader`  | `'New text'`, in `GhostDiffSideBySide` only                                                          |

### Template ref {#template-ref}

| Member    | Description                                          |
| --------- | ---------------------------------------------------- |
| `element` | Root element; `null` before mount and after unmount. |
| `added`   | Number of added lines, current after each update.    |
| `removed` | Number of removed lines, current after each update.  |

See the [specification](/specs/diff) for the full contract and its decisions.
