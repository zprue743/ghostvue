---
schemaVersion: 1.0.0
component: GhostDiff
components:
  - GhostDiff
  - GhostDiffSideBySide
  - GhostDiffWords
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved this specification on 2026-12-24, with the changes from an independent review applied, recorded in PR #965: https://github.com/zprue743/ghostvue/pull/965. Design approval only; not merge approval of any implementation or release inclusion. zprue743 approved the 0.9.0 amendment on 2026-12-26, as written in PR #1213: https://github.com/zprue743/ghostvue/pull/1213. Design approval only. zprue743 approved the side by side and server changes amendments on 2026-12-27, as written in PR #1319: https://github.com/zprue743/ghostvue/pull/1319. Design approval only. The amendment for texts without a change was accepted on 2026-12-28 under the zprue743 instruction to go ahead with 0.10.0 work without waiting for approvals, as written in PR #1364: https://github.com/zprue743/ghostvue/pull/1364. Design approval only. On 2026-12-30 zprue743 approved the amendment for the line numbers of an excerpt, as written in PR #1437: https://github.com/zprue743/ghostvue/pull/1437. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-diff.manifest.json
  - packages/vue/manifests/ghost-diff-side-by-side.manifest.json
  - packages/vue/manifests/ghost-diff-words.manifest.json
  - packages/themes/manifests/ghost-diff.manifest.json
  - packages/themes/manifests/ghost-diff-side-by-side.manifest.json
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

# GhostDiff specification

> [!IMPORTANT]
> **Status:** Approved on 2026-12-24 by zprue743 for `0.8.0` (see
> [Approval](#approval)). The design decisions D1–D12 are listed under
> [Design decisions](#design-decisions) and folded into the sections below.

> **Amendment (approved 2026-12-26, implemented):** changed words as an optional
> import, and a slot for a row below a line. See the
> [amendment](#diff-0-9-0-amendment), which also says what waits.

> **Amendment (approved 2026-12-27, implemented):** old and new text next to each other. See
> [Side by side](#diff-side-by-side-amendment).

> **Amendment (approved 2026-12-27, implemented):** changes that a server already computed, in
> place of two whole texts. See [Changes from a server](#diff-hunks-amendment).

> **Amendment (approved 2026-12-28, implemented):** texts without a change, when all lines are asked
> for. See [Texts without a change](#diff-unchanged-amendment).

> **Amendment (approved 2026-12-30 for 0.12.0, not implemented yet):** the line numbers of an excerpt. See
> [Line numbers of an excerpt](#diff-start-amendment).

## Purpose and user problems

Apps that propose or review changes to files have to show what changed: a fix
review page, a configuration history, an edited policy text. GhostVue has no
component for that. App builders add a diff library, lay out the lines
themselves, and have to work out how a screen reader user learns which lines
were added.

`GhostDiff` takes the text before and the text after. It renders one table of
lines with added and removed lines marked, a few unchanged lines around each
change, and a marker where unchanged lines are skipped.

- A consumer shows a changed, new, or deleted file with two strings and a file
  name.
- A consumer keeps their own syntax highlighter and supplies the markup of each
  line.
- A reader who cannot see the colors still learns which lines were added and
  removed.

Texts are compared line by line. In prose, where a paragraph is often one long
line, a one-word edit therefore shows the whole paragraph as removed and added.
That is readable for short paragraphs, and `GhostDiffWords` can
[mark the changed words](#diff-words).

## Non-goals

Each of these can be added later without breaking this contract.

- **Side-by-side layout in `GhostDiff`.** One column of lines works at every width.
  [`GhostDiffSideBySide`](#diff-side-by-side-amendment) is a component of its own.
- **Expanding skipped lines in place.** The marker is text, not a button. An app
  that wants to show every line of a file binds `contextLines`
  to `Infinity` from its own control.
- **Reading a patch.** The input is two texts or [computed hunks](#diff-hunks),
  not unified diff output.
- **Ignoring whitespace or case.** A consumer who wants that normalizes both
  texts first.
- **Comments, line selection, and accepting or rejecting a change.** Those
  belong to the app. The `actions` slot holds controls for the whole diff, and
  the [`belowLine` slot](#diff-below-line) gives content below a line a place.
- **Copying.** There is no Copy button, because "copy" could mean the old text,
  the new text, or a patch. An app adds the one it needs in `actions` with
  [`useGhostClipboard`](/specs/code-block#clipboard-helper).
- **Syntax highlighting.** As in [`GhostCodeBlock`](/specs/code-block),
  GhostVue does not bundle or pick a highlighter.
- **Diffing anything other than lines of text**, such as JSON structure or
  rich text.
- **Virtualizing long diffs.** See [Performance](#performance).
- **A public composable or diff function.** See [D9](#design-decisions).

## Public API

From `@ghostvue/vue`:

- `GhostDiff` and `GhostDiffWords` (headless components)
- Types: `GhostDiffProps`, `GhostDiffSlots`, `GhostDiffExposed`,
  `GhostDiffMessages`, `GhostDiffLine`, `GhostDiffHunk`, `GhostDiffWordsProps`

From `@ghostvue/themes`:

- `GhostDiff` (themed wrapper with the same props, slots, and exposed member)
- `GhostDiffWords` (the same component, styled inside the themed `GhostDiff`)
- `recipes/diff.css` (also in `default.css`)

### Props and configuration

| Prop           | Type                         | Default     | Contract                                                                                                                                                                                             |
| -------------- | ---------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `before`       | `string`                     | required    | The old text. An empty string means there was no text, so every line of `after` is added (a new file).                                                                                               |
| `after`        | `string`                     | required    | The new text. An empty string means every line of `before` is removed (a deleted file).                                                                                                              |
| `title`        | `string \| undefined`        | `undefined` | Header title, usually a file name. Also part of the table's accessible name ([Semantics](#semantics-and-relationships)). Replaces the native `title` attribute.                                      |
| `contextLines` | `number`                     | `3`         | Unchanged lines kept on each side of a change. A whole number of 0 or more, or `Infinity` to show every line, also when nothing changed. Any other value logs a development warning and `3` is used. |
| `wrap`         | `boolean`                    | `false`     | `false` keeps each line on one row and scrolls sideways. `true` wraps long lines, which suits prose. Spaces and tabs are preserved in both.                                                          |
| `messages`     | `Partial<GhostDiffMessages>` | `{}`        | Text overrides, merged over the defaults below. Read at render, so a reactive object updates the output.                                                                                             |

Other attributes and listeners fall through to the root element, and consumer
`class` and `style` merge with the component's. The component owns `data-part`
and `data-wrap` on the root.

```ts
interface GhostDiffMessages {
  /** Accessible name of the table and of the scrolling region. */
  label: (title: string | undefined) => string
  /** Header text when at least one line was added or removed. */
  summary: (added: number, removed: number) => string
  /** Header text when no line was added or removed. */
  noChanges: string
  /** Marker text for a run of skipped unchanged lines. */
  skipped: (count: number) => string
  /** Note when lines shown as unchanged end differently in the two texts. */
  lineEndings: (count: number) => string
  /** Text equivalent of the plus sign. */
  added: string
  /** Text equivalent of the minus sign. */
  removed: string
  /** Column headers, exposed to assistive technology only. */
  beforeLineHeader: string
  afterLineHeader: string
  changeHeader: string
  contentHeader: string
}
```

| Message            | Default                                                                                                  |
| ------------------ | -------------------------------------------------------------------------------------------------------- |
| `label`            | ``title ? `Changes in ${title}` : 'Changes'``                                                            |
| `summary`          | `` `${added} added, ${removed} removed` ``                                                               |
| `noChanges`        | `'No changed lines'`                                                                                     |
| `skipped`          | `'1 unchanged line'`, or `` `${count} unchanged lines` ``                                                |
| `lineEndings`      | `'1 line differs only in its line ending.'`, or `` `${count} lines differ only in their line ending.` `` |
| `added`            | `'Added'`                                                                                                |
| `removed`          | `'Removed'`                                                                                              |
| `beforeLineHeader` | `'Old line'`                                                                                             |
| `afterLineHeader`  | `'New line'`                                                                                             |
| `changeHeader`     | `'Change'`                                                                                               |
| `contentHeader`    | `'Text'`                                                                                                 |

### How lines are compared {#comparison}

1. Each text is split at `\n`, `\r\n`, and a lone `\r`. A line ending closes a
   line and does not start another, so `''` has 0 lines, `'a'` and `'a\n'` have
   1, and `'\n'` has 1 empty line. A lone `\r` counts because browsers turn it
   into a line break when they parse server markup.
2. Two lines are equal when their texts are identical, without the line ending.
   Whitespace counts.
3. The result is a line diff. Reading the unchanged and removed lines in order
   gives exactly the lines of `before`; reading the unchanged and added lines
   in order gives exactly the lines of `after`. This always holds.
4. For texts up to the [comparison limit](#performance) the number of added and
   removed lines is the smallest possible. Beyond it the result still satisfies
   rule 3, but it can mark more lines than necessary.
5. Within one run of changed lines, the removed lines come before the added
   lines.
6. The same two texts always give the same result, on the server and in the
   browser. When several results are equally small, equal lines at the start of
   both texts are paired first, then equal lines at the end; which one is chosen
   in between is not part of the contract.

**Line endings.** An unchanged line whose ending differs between the texts
(`\n` against `\r\n`, or a final line break that only one text has) still
shows as unchanged. The component counts those lines, as paired in the
result it shows, and, when there are any,
renders `messages.lineEndings(count)` under the header. So two texts that are
not identical never look identical, and a file converted from CRLF does not
show every line twice ([D6](#design-decisions)).

### Context and skipped lines {#context}

Every added and removed line is shown. An unchanged line is shown when it is
within `contextLines` lines of a changed line. Each remaining run of unchanged
lines, including one at the start or the end, is replaced by one marker row
with `messages.skipped(count)`. A run of one line is also replaced, so the rule
has no exception.

There is a table when at least one line is shown. When no line was added or removed, that is only so
with `Infinity` or for the lines of [given hunks](#diff-unchanged). The header then shows `messages.noChanges`, and the line-ending note renders when it applies.

### v-model contracts

None. The component holds no state a consumer could control.

### Events, callbacks, slots, and exposed methods

No component events.

| Slot      | Slot props                | Renders inside                | Contract                                                                                                                                                                               |
| --------- | ------------------------- | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `title`   | none                      | `[data-part="title"]`         | Replaces the title text, for example a heading or an icon with the name. The accessible name still comes from the `title` prop, so pass both.                                          |
| `actions` | none                      | the header, after the summary | Controls for the whole diff, such as Accept. Consumers own their names.                                                                                                                |
| `line`    | `{ line: GhostDiffLine }` | `<code data-part="text">`     | Replaces the text of one line, for highlighted tokens. Called once per shown line. Phrasing content only, with the same characters as `line.text` and no line break or `<pre>` inside. |

```ts
interface GhostDiffLine {
  change: 'added' | 'removed' | 'unchanged'
  /** The line's text, without its line ending. */
  text: string
  /** 1-based line number in `before`; `null` for an added line. */
  beforeLine: number | null
  /** 1-based line number in `after`; `null` for a removed line. */
  afterLine: number | null
  /** Text of the line this one is compared with, see "Changed words". */
  counterpart: string | null
}
```

A fourth slot, `belowLine`, is described under
[Rows below a line](#diff-below-line).

A highlighter needs the whole file to tokenize correctly, so a consumer
highlights `before` and `after` once each and picks the line by number:
`beforeTokens[line.beforeLine - 1]` for a removed line and
`afterTokens[line.afterLine - 1]` for any other. While an async highlighter
loads, and whenever the loaded tokens were made from an earlier text, the
consumer renders `line.text` in the slot. The component never calls
`v-html`; rendering highlighter HTML is the consumer's trust decision, as in
[`GhostCodeBlock`](/specs/code-block).

Exposed (template ref):

```ts
interface GhostDiffExposed {
  /** Root element; `null` before mount and after unmount. */
  element: HTMLElement | null
  /** Number of added lines. */
  added: number
  /** Number of removed lines. */
  removed: number
}
```

`added` and `removed` are current after each update, so a page that renders its
diffs can show the same counts in a file list. An app that needs counts without
rendering a diff computes them itself.

## State model

The component derives everything it shows from its props. The only internal
state is whether the viewport overflows sideways (`none` or `horizontal`),
measured after mount.

### Loading, empty, disabled, read-only, and error states

- **Both texts empty, or equal.** The header says "No changed lines". There is no table, unless the texts
  have lines and `contextLines` is `Infinity` ([amendment](#diff-unchanged-amendment)).
- **New or deleted file.** Every line is added or removed, and there are no
  markers.
- **Loading.** The app renders its own placeholder until it has both texts.
  Passing `''` for a text that has not loaded would show a new or deleted file,
  and the documentation says so.
- **Disabled, read-only, and error states.** Not applicable. A diff is always
  read-only, and any two strings can be compared.

### Async behavior

None. The comparison runs synchronously during render and again only when
`before` or `after` changes.

## Consumer data

`before` and `after` are strings. They are never changed or parsed as anything
but lines of text. `GhostDiffLine` objects are created by the component for the
slot; consumers must not keep them across updates, because they are rebuilt
when either text or `contextLines` changes.

## Accessibility contract

### Semantics and relationships

```html
<div data-part="root">
  <div data-part="header">
    <span data-part="title">auth.ts</span>
    <span data-part="summary">1 added, 1 removed</span>
    <!-- actions slot -->
  </div>
  <!-- <p data-part="note"> with the line-ending text, when it applies -->
  <div
    data-part="viewport"
    dir="ltr"
    data-overflow="horizontal"
    tabindex="0"
    role="region"
    aria-label="Changes in auth.ts"
  >
    <table data-part="table" aria-label="Changes in auth.ts">
      <thead>
        <tr>
          <th scope="col">
            <span><!-- visually hidden -->Old line</span>
          </th>
          <!-- New line, Change, Text -->
        </tr>
      </thead>
      <tbody>
        <tr data-part="gap">
          <td colspan="4">39 unchanged lines</td>
        </tr>
        <tr data-part="line" data-change="removed">
          <td data-part="before-line">40</td>
          <td data-part="after-line"></td>
          <td data-part="change">
            <span aria-hidden="true">-</span>
            <span><!-- visually hidden -->Removed</span>
          </td>
          <td data-part="content">
            <code data-part="text" translate="no">const ttl = 0</code>
          </td>
        </tr>
        <!-- … -->
      </tbody>
    </table>
  </div>
</div>
```

- **Root and header** have no role. The title is plain text; a consumer who
  wants a heading puts one in the `title` slot.
- **Table.** The lines are a native table with four columns: old line number,
  new line number, change, and text. Screen reader table commands then read a
  line's number, change, and text, or move down one column. The header row's
  texts are visually hidden, because the columns are clear to sighted readers.
  The table's name is `messages.label(title)`, from the `title` prop only. A
  page with more than one diff must pass `title`, or every table is called
  "Changes" ([D12](#design-decisions)).
- **Change cell.** `+` or `-` is visible and hidden from assistive technology;
  "Added" or "Removed" is visually hidden. For an unchanged line the cell is
  empty. The sign and the text do not depend on color.
- **Skipped lines.** One cell across the four columns with visible text.
- **Viewport.** It scrolls sideways and follows the same tab-stop rule as
  [`GhostCodeBlock`](/specs/code-block#semantics-and-relationships): only after
  mount, only while it overflows, and only when it holds no focusable content,
  it gets `tabindex="0"`, `role="region"`, and the table's name. It carries
  `dir="ltr"`, so code and signs keep their order on right-to-left pages; the
  header follows the page. The `title` prop, summary, note, and skipped-line
  texts are each in a `bdi`, so `.gitignore` or a translated count reads in its
  own direction in either place.
- **`translate="no"`** is on the line text only, so page translation does not
  rewrite code but can translate the rest.

### Keyboard interaction

No custom key handlers.

| Key                 | Target   | Behavior                                                                                |
| ------------------- | -------- | --------------------------------------------------------------------------------------- |
| `Tab` / `Shift+Tab` | diff     | Controls in the header, then the viewport when it is a tab stop, or controls in a line. |
| Arrow keys          | viewport | Native scrolling.                                                                       |
| `Ctrl+C` / `⌘C`     | anywhere | Native copy of the selection. Only line text is selectable in the table.                |

### Focus behavior

The component never moves focus. The themed viewport shows the focus ring.

### Assistive technology expectations

- Moving through the table by row, a removed line reads its old number,
  "Removed", and its text.
- Nothing is announced when the texts change. An app that replaces a diff in
  place announces that itself, because only the app knows why it changed.
- Forced colors: the signs and texts carry the meaning, and changed rows keep a
  visible edge.

## Rendering and customization

1. Themed `GhostDiff` with `before`, `after`, and `title`.
2. The `title`, `actions`, and `line` slots, and `messages`.
3. Headless `GhostDiff` with the consumer's CSS on the hooks below.

| Hook                     | Values                                                                                                                                     |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `data-part`              | `root`, `header`, `title`, `summary`, `note`, `viewport`, `table`, `line`, `gap`, `before-line`, `after-line`, `change`, `content`, `text` |
| line `data-change`       | `added`, `removed`, `unchanged`                                                                                                            |
| root `data-wrap`         | present when `wrap` is true                                                                                                                |
| viewport `data-overflow` | `none`, `horizontal`                                                                                                                       |

Headless inline styles, so the component is correct without a theme:

- viewport: `overflow-x: auto` and `position: relative`, so the visually hidden
  texts stay inside it;
- line text: `white-space: pre`, or `white-space: pre-wrap` with
  `overflow-wrap: anywhere` when `wrap` is true;
- header row, line numbers, signs, and skipped-line markers:
  `user-select: none`, so selecting across lines copies only line text.

Other nesting and class names are not part of the contract.

### Themed recipe

`recipes/diff.css`, in the zero-specificity `ghostvue-theme` layer, from
semantic tokens only:

- The frame, header, title, code font, code size, and viewport focus ring match
  the code block recipe, so the two look related on one page.
- Added rows use `--ghost-status-success-bg` with the sign in
  `--ghost-status-success-fg`; removed rows use `--ghost-status-danger-bg` and
  `--ghost-status-danger-fg`. Text keeps `--ghost-text-default`, so a
  highlighter's colors sit on a pale tint. Each changed row also has a solid
  edge at its start in the sign's color.
- Line numbers and skipped-line markers use `--ghost-text-muted`; markers sit
  on `--ghost-surface-muted-bg` in the sans font.
- Density follows the inset tokens. The recipe has no mode branches.

The themed wrapper uses the same block `div.ghost-themed-scope` strategy as
`GhostCodeBlock`.

## Environment behavior

### SSR and hydration

The comparison runs on the server and gives the same rows there and in the
browser. The viewport renders without `tabindex`, `role`, or a name until it is
measured after mount.

### Mobile and touch

At 390 px wide, long lines scroll inside the viewport and the page does not
scroll sideways; with `wrap` nothing scrolls sideways. The component has no
controls of its own, so there are no touch targets to size.

## Performance

- **Comparing.** Equal lines at the start and end are set aside first. The rest
  is compared with an edit-distance search (Myers) whose cost grows with the
  number of differences. **Comparison limit:** the search gives the smallest
  diff while it needs at most 1,000 added plus removed lines in that middle
  part. Beyond that it keeps the best partial match and continues from there,
  so the cost grows with the number of lines and not with its square.
- **Rendering.** One table row per shown line. The expected scale is files of
  up to about 10,000 lines with up to about 2,000 shown rows. A generated file
  that is entirely new can exceed that; the documentation tells apps to show
  such files on request.
- The comparison is cached until `before` or `after` changes. Changing
  `contextLines`, `wrap`, or `messages` does not compare again.
- The build measures the comparison of two 10,000-line texts, once with 50
  changes and once with no line in common, and records the results in its pull
  request. It adds `GhostDiff` to the bundle size budgets.

## Composition

- `GhostCodeBlock` is not reused. Its body is one `<pre><code>` with Copy and a
  fold over a single text, and a table of lines cannot sit inside it
  ([D1](#design-decisions)).
- The viewport's overflow measurement and tab-stop rule are the ones in
  `useGhostCodeBlock`, through the same internal helpers
  (`measureScrollOverflow`, `hasTabbableDescendants`). `GhostCodeBlock` itself
  does not change.
- `GhostTable` is not rendered, since its parts would bring the table recipe
  into the diff. The native elements are the same.
- The `GhostVisuallyHidden` inline styles hide the header and change texts.
- No runtime dependency. The comparison is a small local function; see
  [D3](#design-decisions).

## Test plan

- **Unit (comparison).** Line splitting for `''`, `'a'`, `'a\n'`, `'\n'`,
  `'a\n\n'`, `\r\n`, and a lone `\r`; new, deleted, equal, and both-empty
  texts; removed before added within a run; repeated lines; line-ending counts
  for CRLF conversion and for a final line break added or removed; rule 3
  checked on many seeded random pairs, below and above the comparison limit;
  the smallest result checked against a simple reference algorithm on small
  random pairs; two 10,000-line texts with nothing in common finish.
- **Vue component.** Line numbers, signs, and hidden texts per change; context
  of 0, 3, and `Infinity`; markers at the start, middle, and end, and for one
  line; the development warning and fallback for an invalid `contextLines`; no table when no line is shown; the line-ending note with and without other
  changes; every slot, with the `line` slot's props; messages, including
  reactive updates; the exposed counts after an update; `class`, `style`, and
  attribute fallthrough; markup in a text renders as text.
- **SSR.** Server output for each state, and hydration without warnings,
  including texts with `\r\n` and a lone `\r`.
- **Browser** (`tests/e2e/ghost-diff.spec.ts`). A long line scrolls inside the
  viewport by keyboard and the page does not, at 390 px; the viewport is a named
  tab stop only while it overflows; `wrap` removes the overflow; copying a
  selection that spans changed lines and a skipped-line marker, and select-all
  inside the table, give only line text; a right-to-left page keeps the column
  order, the file name and the counts.
- **Accessibility.** Axe in light, dark, and forced colors for a changed file,
  a wrapped diff, and no changes; the accessibility tree of a removed and an
  added row; forced colors keep the signs and row edges visible.
- **Types.** `before` and `after` are required; `line` slot props are typed;
  themed and headless props are assignable to each other.

- **Planned manual checks**, before promotion to `stable`: NVDA with
  Firefox and VoiceOver with Safari read a row's number, change, and text by
  table navigation and in continuous reading; a selection copied in Safari and
  Firefox holds only line text.

## Documentation plan

- `docs/components/diff.md`: a changed file; highlighted lines through the
  `line` slot; a wrapped prose change, with what line-by-line comparison means
  for paragraphs; `title` when a page has several diffs; counts for a file list;
  header actions; new and deleted files;
  the line-ending note; the size guidance; the accessibility table; generated
  API and hook tables.
- Examples under `examples/diff/`: `file-change` (themed), `highlighted`
  (themed), `prose` (themed, `wrap`), and `headless`.
- A playground section.

## Compatibility and release impact

Additive: one component in each package, its types, and one recipe file.
`default.css` grows by the recipe. Manifests start at `experimental`.
Changesets: minor for `@ghostvue/vue` and `@ghostvue/themes`.

## Design decisions {#design-decisions}

- **D1. A new component, not a mode of `GhostCodeBlock`.** A code block has one
  text, copies it, and folds it. A diff has two texts, line numbers from both,
  and skipped lines, so nearly every code block prop would need a second
  meaning. Line numbers and highlighted lines for a single text stay with
  `GhostCodeBlock`.
- **D2. The input is two texts, or the lines of a [computed
  diff](#diff-hunks).** Both app builders have the texts, and they are the only
  input that lets the component change `contextLines` or hand complete
  files to a highlighter. Accepting a patch as well would add a parser and a
  second set of error states.
- **D3. A local comparison, no dependency.** The need is a line diff of two
  strings, a known algorithm that takes little code and is easy to check
  against rule 3. The `diff` package covers far more than that. The
  [dependency policy](../standards/dependencies.md) prefers a small local
  implementation in that case.
- **D4. One column.** Side by side needs about twice the width, falls back to
  one column on phones anyway, and reads the two files interleaved in a screen
  reader. This applies to `GhostDiff`; `GhostDiffSideBySide` is
  [the other view](#diff-side-by-side-amendment).
- **D5. A native table.** `<ins>` and `<del>` inside a `<pre>` would be less
  markup, but screen readers announce them inconsistently and there is no way to
  reach a line's number. A table gives each line its number, change, and text
  with commands readers already know.
- **D6. Line endings are reported, not shown as changes.** Comparing them as
  text would mark every line of a converted file. Ignoring them would let a
  review page show "no changes" for a file that changed.
- **D7. Skipped lines are text.** Both reports ask for a marker. Expanding in
  place needs per-gap state and a focus rule for a button that disappears;
  `contextLines` already lets an app show everything.
- **D8. `wrap` is a prop.** Code should not wrap by default, and prose is
  unreadable without it. The white-space rule is an inline style, because losing
  indentation in an unthemed diff would be wrong, so CSS alone could not change
  it cleanly.
- **D9. No public composable or function yet.** Most components here also export
  a `useGhost*` composable. The known use is the rendered diff, and a public
  function would fix the result's shape before anyone has used it. It can be
  added when an app needs a custom layout.
- **D10. A summary in words.** "3 added, 1 removed" needs no color and no hidden
  equivalent, unlike `+3 −1`.
- **D11. The name is `GhostDiff`.** It is the name an app builder reached for,
  and it does not suggest that only code can be compared.
- **D12. The table is named from the `title` prop.** `GhostCodeBlock` names its
  region from the title element, because the file name alone describes a sample.
  Here "Changes in auth.ts" says more than "auth.ts", and the words around the
  name have to come from `messages`, so a title given only through the slot
  cannot be used.

## Open architectural questions

None.

## Approval {#approval}

zprue743 approved this specification on 2026-12-24, after an independent review.
Every recommendation of the review was applied except one: beyond the comparison
limit it suggested showing the middle of the two texts as all removed, then all
added. That would mark unchanged lines as changed in a large edit, so the
specification keeps partial matching. Recorded in
[PR #965](https://github.com/zprue743/ghostvue/pull/965).

The direction of the header and message texts
([semantics](#semantics-and-relationships), and its browser test) was added and
approved on 2026-12-24 under the delegation zprue743 gave for the 0.8.0 release.

This is design approval only. It is not merge approval of any implementation or
a release inclusion decision.

## Changed words and review rows amendment {#diff-0-9-0-amendment}

> [!IMPORTANT] **Approved by @zprue743 on 2026-12-26 for `0.9.0`**, as written in
> [PR #1213](https://github.com/zprue743/ghostvue/pull/1213), and implemented.
> Design approval only. The slot was approved as `below-line` and is named
> `belowLine`, because public slot names are camelCase.

### What changes

| Need                                                   | Answer                                                               | Cost, gzipped                   |
| ------------------------------------------------------ | -------------------------------------------------------------------- | ------------------------------- |
| See which words changed inside a line                  | [Addition](#diff-words): `GhostDiffWords`, imported only where used  | About 0.5 kB beside `GhostDiff` |
| Accept or reject one change, show comments below lines | [Addition](#diff-below-line): one slot, `belowLine`                  | About 0.4 kB in `GhostDiff`     |
| Syntax colors                                          | [Recipe](/specs/code-block#code-highlighter) shared with code blocks | Documentation                   |
| Side by side, patch input, ignoring whitespace         | [Not now](#diff-not-now)                                             | None                            |
| Expanding skipped lines, very long diffs               | [Not now](#diff-not-now)                                             | None                            |

The styles add about 0.2 kB to the diff recipe. A diff that uses neither addition
renders as it does without them.

### Changed words {#diff-words}

`GhostDiffWords` goes into the existing `line` slot and marks the words that
changed.

```vue
<GhostDiff :before="before" :after="after" title="welcome.md" wrap>
  <template #line="{ line }">
    <GhostDiffWords :line="line" />
  </template>
</GhostDiff>
```

It needs to know which line it is compared with, so `GhostDiffLine` gains one
field:

```ts
interface GhostDiffLine {
  // …today's fields
  /**
   * Text of the line this one is compared with: in one run of changed lines, the
   * first removed line goes with the first added one, and so on. `null` for an
   * unchanged line and for a line without a partner.
   */
  counterpart: string | null
}
```

| Prop   | Type            | Default  | Contract                             |
| ------ | --------------- | -------- | ------------------------------------ |
| `line` | `GhostDiffLine` | required | The `line` slot prop of `GhostDiff`. |

It has no slots, events or messages, and no root element, so attributes on it
are not supported. Its type is `GhostDiffWordsProps`.

1. The rendered text always equals `line.text`. Changed parts are each in a
   `<mark data-part="word">`.
2. A line is split into runs of letters, digits, combining marks and
   underscores, runs of white space, and single other characters. Chinese
   characters, hiragana and katakana are compared one by one. The rules are
   fixed and do not use the browser's own word lists, so the server and the
   browser agree.
3. A mark never cuts through a letter with combining accents, a joined emoji
   such as a family, an emoji with a skin tone, or a flag. Other sequences that
   a font draws as one sign are not promised.
4. Upper and lower case count, as for lines.
5. **No marks when they would not help:** for a line without a partner, when
   less than a third of the visible characters of the longer line are unchanged,
   and when either line is longer than 5,000 characters. The line then looks as
   it does today.

**Reading and color.** The row already says "Added" or "Removed", and both lines
are read in full, so the marks add no hidden text. The themed recipe gives a
marked word a stronger tint **and** a line under it, so it does not depend on
color. In forced colors the underline stays.

**Limits, said in the documentation.** Lines are paired by position. If a line
is inserted right above a changed one, the pairs shift and rule 5 usually
removes the marks. Words that are only partly different are marked as a whole.
The component renders plain text, so it does not combine with a highlighter's
tokens; the `line` slot holds one or the other.

### Rows below a line {#diff-below-line}

A review needs buttons for one change and comments at one line. Both are content
that the application owns, in a row between two lines. So there is one slot and
no list of review features.

| Slot        | Slot props                                                  | Renders inside           | Contract                                                                                                                                                                                                                                                           |
| ----------- | ----------------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `belowLine` | `{ line: GhostDiffLine, hunk: GhostDiffHunk \| undefined }` | `<td data-part="below">` | Called once per shown line. A row follows the line only when the slot renders something; nothing, comments and white space add no row. A component counts as content even when it renders nothing, so the `v-if` belongs in the slot. Any flow content is allowed. |

```ts
/** One run of changed lines, without the unchanged lines around it. */
interface GhostDiffHunk {
  /** Position among the hunks of this diff, from 0. */
  index: number
  /** First line it replaces in `before`, 1-based. */
  beforeStart: number
  /** Number of lines it removes. 0 for an insertion before `beforeStart`. */
  beforeCount: number
  /** First line it brings from `after`, 1-based. */
  afterStart: number
  /** Number of lines it adds. 0 for a deletion. */
  afterCount: number
}
```

`hunk` is set on the **last** line of a run of changed lines and is `undefined`
on every other line, so `v-if="hunk"` places something once per change. A hunk
here does not depend on `contextLines`, unlike a hunk in a patch file. It is a
new object after each update; `index` and the four numbers stay the same as long
as `before` and `after` do.

- **Structure.** The row is `<tr data-part="below-row">` with one cell across
  the four columns. A screen reader reaches it as the next row after its line.
- **Placement.** While the code scrolls sideways, the content stays at the start
  of the visible area and is as wide as that area. The width is measured with
  the viewport after mount and kept up to date by the observer that is already
  there; until then the content is as wide as the table. It is a maximum, so a
  parent that sizes to its content can shrink again. Container units are not
  used, because they make a diff collapse in such a parent.
  It starts at the left like the table; an application on a right-to-left page
  sets `dir` on its own element.
- **Selection.** Text in the row can be selected, so a comment can be quoted. A
  selection that runs across the row includes it. An application that wants only
  code there sets `user-select: none` on its content.
- **Tab order.** Controls in the row follow the document order. As
  [today](#semantics-and-relationships), a viewport that holds controls is not a
  tab stop itself.
- **Focus.** The component does not move focus. A row keeps its elements while
  `before` and `after` stay the same, also when `contextLines` changes and the
  line is still shown. When either text changes, rows can be created again, so
  the application keeps drafts in its own state.

**Accept and reject** is the example `diff/review-actions`:

- The application stores a decision per `hunk.index` and leaves `before` and
  `after` alone until the review is submitted. Nothing disappears under the
  reader, focus stays on the pressed button, and each hunk can wait for a server
  on its own. A press while that hunk is pending does nothing. "Stage" is the
  same decision with another name.
- When `before` or `after` does change, the numbers can mean another change, so
  the application drops its decisions.
- Each button names its change and the side its number comes from: "Accept
  change at new line 40", or "at old line 40" for a deletion.
- The example has a tested function that builds the result, for copying.
  Unchanged lines always come from `before`, with its line endings. Accepted
  lines come from `after`, with theirs. Accepting none gives exactly `before`.
  Accepting every hunk gives `after`, apart from the endings of unchanged lines.
  Two lines are never joined because one had no line ending.
- **A difference only in line endings belongs to no hunk.** A converted file can
  have no hunk at all. When the diff shows its [line-ending note](#comparison),
  the example therefore offers one more choice for the whole file: keep the old
  line endings or take the new ones. It appears once every change has a
  decision, which is also when the review can be submitted. With every hunk
  accepted and the new endings taken, the result is exactly `after`.

**Comments** are the example `diff/comments`:

- A thread is stored with its side and line number: `beforeLine` for a removed
  line, `afterLine` for any other. A replaced line can therefore have one thread
  on the old and one on the new text, and showing more context does not move
  either.
- A thread on a line that `contextLines` hides is not shown. The example sets
  `contextLines` to `Infinity` while the file has threads. A diff that shows no line has no table, so it shows no threads.
- A new thread starts from a "Comment" button in the row below each change and
  belongs to the change's last line. When it is dismissed, focus returns to that
  button. Threads on other lines, such as the old side of a replacement, come
  from the application's data.

### Not now {#diff-not-now}

- **Side by side in `GhostDiff`.** [D4](#design-decisions) still holds: it needs twice the
  width, turns into one column on phones, and needs a second table layout with
  empty cells and a reading order of its own. It is the largest item on the list
  and every diff would carry it. `0.10.0` adds it as
  [a component of its own](#diff-side-by-side-amendment).
- **Expanding skipped lines in place.** An application can set `contextLines` to
  `Infinity` from its own button. Expanding single gaps needs state per gap and
  a focus rule for a button that goes away ([D7](#design-decisions)).
- **Patch input.** It needs a parser, a set of error states, and rules for what
  `contextLines` means without the full text. The application builders who asked
  have both texts ([D2](#design-decisions)).
- **Ignoring white space.** The table would show lines as unchanged that are
  not, which breaks [rule 3](#comparison), or show normalized text that is in
  neither file. An application that accepts the second normalizes both texts.
- **Character marks.** Word marks are easier to read, and single characters in
  code produce scattered marks.
- **Windowing.** Rows that are not mounted cannot be found with the browser's
  search, copied or reached with table commands. Showing a very long diff on
  request stays the advice.
- **A button on every line.** Thousands of tab stops. The hunk is the unit for
  actions.

### Evidence {#diff-0-9-0-evidence}

| Invariant                                                    | Violating example                                                     | Evidence the build supplies                                                                                                                                                                                       |
| ------------------------------------------------------------ | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Marked text equals the line's text                           | A space between two marks is lost                                     | Unit: many seeded random pairs, with repeated words, punctuation, tabs and Unicode; browser: a copied selection                                                                                                   |
| Marks never split the characters named in rule 3             | A family emoji shows as two people and a mark                         | Unit: joined emoji, flags, skin tones, combining accents                                                                                                                                                          |
| Server and browser mark the same words                       | A hydration warning                                                   | SSR and hydration with the same texts                                                                                                                                                                             |
| Marking has a bound                                          | One 200,000 character line blocks the page                            | Unit: 5,000 and 5,001 characters, and two lines of 5,000 with nothing in common, with the time recorded                                                                                                           |
| Word marks are visible without color                         | A marked word looks like its line in forced colors                    | Browser: light, dark and forced colors; contrast of text on the stronger tint in every theme                                                                                                                      |
| A diff without the additions does not change                 | An empty row under each line                                          | Existing tests and screenshots, unchanged; bundle check that `GhostDiffWords` is absent when not imported                                                                                                         |
| `hunk` comes once per change and its numbers cut out exactly | An insertion at the end is off by one                                 | Unit: insertions, deletions and replacements at the start, middle and end; the example's function with all, none and one of three hunks, with no hunk, and with mixed line endings and a missing final line break |
| One press is one decision for one hunk                       | A double press sends twice, or the neighbor changes too               | Browser, on the example, by keyboard: pending, refused and accepted, two hunks at once                                                                                                                            |
| Threads stay at their line                                   | More context moves a thread, or both sides of a replacement share one | Browser, on the example                                                                                                                                                                                           |
| Row content stays in view and does not collapse              | At 390 px the Accept button is only visible after scrolling sideways  | Browser at 390 px with a long line, on a right-to-left page, in a parent with `fit-content`, and before hydration                                                                                                 |

### Compatibility and release

- Minor for both packages: one component, one slot, one field, two types and the
  parts `word`, `below-row` and `below`.
- `counterpart` is a new required field on an object that the component makes.
  Code that builds a `GhostDiffLine` by hand, for example in a test, has to add
  it.
- The build measures `GhostDiff`, `GhostDiffWords` and the shared totals, and
  raises only the limits it needs.
- With this amendment, the non-goals "Marking the changed words inside a line"
  and "Comments, line selection, and accepting or rejecting a change" change:
  the first ships as an import, and the second stays with the application, which
  gets a place to show it.

### Approved choices

1. Word marks are a separate import and not a prop.
2. Review is one slot with a stable description of each change. Decisions,
   threads and requests stay in the application.
3. Side by side, patches, white space, expanding and windowing wait.

## Side by side amendment (approved) {#diff-side-by-side-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-27 for `0.10.0`**, as written in
> [PR #1319](https://github.com/zprue743/ghostvue/pull/1319). Design approval only. Implemented in
> [PR #1343](https://github.com/zprue743/ghostvue/pull/1343). What changed while building was approved
> with that pull request on 2026-12-28: the tab stop for wide content below a line, `data-change` on the
> number cells, how a selection is copied, and the size.

### Problem

A reviewer who compares two versions of a paragraph or a function reads old and new next to
each other. `GhostDiff` shows them one above the other, which is harder when many lines
changed in a row. [D4](#design-decisions) and [Not now](#diff-not-now) left this out
because every diff would carry the cost, it needs twice the width, and it needs a reading order of its own.

### Contract {#diff-side-by-side}

A new component, `GhostDiffSideBySide`, is used in place of `GhostDiff`. Only an app that
imports it loads it. `GhostDiff` does not change.

```vue
<component
  :is="sideBySide ? GhostDiffSideBySide : GhostDiff"
  :before="before"
  :after="after"
  title="auth.ts"
/>
```

- **Props** are those of `GhostDiff` without `wrap`, plus `minWidth`. Lines always wrap, and a
  `wrap` that is passed anyway has no effect. [`hunks`](#diff-hunks) works too.
- **Slots and exposed members** are those of `GhostDiff`, so `GhostDiffWords` and a
  highlighter work without a change.
- **The comparison**, the skipped lines, the counts and the line-ending note are the same.

| Prop       | Type     | Default | Contract                                                                                                                      |
| ---------- | -------- | ------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `minWidth` | `number` | `720`   | The component's own width in pixels from which it shows two sides. Narrower, it shows the one column of `GhostDiff`, wrapped. |

**Rows.** The old text is on the left and the new text on the right. Each side gets half the width.

1. An unchanged line is one row, with the line on both sides.
2. In a run of changed lines, the first removed line is beside the first added one, and so
   on. These are the pairs that [`counterpart`](#diff-words) already names. The longer side goes on beside empty cells.
3. A marker for skipped lines goes across both sides.

**Table.** It is one native table with four columns: old line number, old text, new line
number, new text. Reading a row gives a line and its replacement: "3, Removed, const a = 1,
3, Added, const a = 10". Moving down one text column reads one file, with "Removed" or
"Added" before a changed line. An unchanged line is in both columns, so reading by row says it twice. The
docs say that one column is the better default for screen readers, and show the switch above.
The table keeps `dir="ltr"`, so old is on the left on right-to-left pages too.

**Copying.** A selection that starts on one side holds only that side, with its unchanged lines
and without numbers, signs or the other text. The side stays chosen until a press on the other
one. Before any press, "select all" takes both sides, row by row. A selection of more than one line
is written to the clipboard as text by the component, because Chromium also copies the line breaks of
a comment on the other side. Content below a line is therefore not in it, on either side. A selection
inside one line or one comment, or one that also holds text from above or below the table, copies as
usual, so nothing in it is lost.

**Slots.**

- `line` is called for each side, so twice for an unchanged line, with the same `line` object.
- `belowLine` is called once per shown line. Its content goes under that line's side; under the
  right side for an unchanged line.
- `hunk` still comes once per change and with the same values. It comes with the line in the **last row** of the
  change: the new line there, or the old line if the new side is empty. A button for the change is
  therefore below all of it. In one column it comes with the last line, as in `GhostDiff`. Apps
  that key their data by `hunk.index` and by side and line number, as the examples do, need no change.

**Changing width.** The component measures itself after mount and when its width changes. Server
HTML has two sides, so a narrow screen changes to one column right after mount. While focus is
inside the table, for example in a comment field, the layout stays and changes once focus has
left. The header and its controls stay in place in both cases. The root fills its parent.

**Keys.** There are none of its own. Lines wrap, and long words below a line too, so nothing scrolls
sideways unless an app puts something wider below a line, such as an image or a `<pre>`. While that is
so, the viewport is a tab stop and a region with the table's name, as in `GhostDiff`, but also when the
table has controls.

**Parts.** The hooks of `GhostDiff`, and:

| Hook                             | Values                                                                     |
| -------------------------------- | -------------------------------------------------------------------------- |
| root `data-layout`               | `side-by-side`, `one-column`                                               |
| content `data-side`              | `before`, `after`                                                          |
| number and content `data-change` | `added`, `removed`, `unchanged`, on the cells of a side and not on the row |
| `data-part="empty"`              | The cell across a side that has no line in this row                        |

`GhostDiffMessages` gains `beforeContentHeader` (`'Old text'`) and `afterContentHeader`
(`'New text'`) for the hidden column headers. `GhostDiff` does not use them.

**Theme.** The colors, signs and edges are those of `GhostDiff`, on each cell. A line separates the
sides. Empty cells have the muted surface, with no hatching. In forced colors, signs and edges stay.

### What was checked {#diff-side-by-side-prototype}

A prototype that was not kept in the repository ran in Chromium:

| Step                                                                                          | Result                                                                                |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| 1200, 760, 735, 600, 390, 760 and 1200 px, in four kinds of parent, with short and long lines | At most one change of layout per resize, and the page never scrolled sideways         |
| The same in a flex or grid parent that shrinks to a short diff                                | It stayed in one column after growing again. "The root fills its parent" answers this |
| Dragging from the first to the last line of a side                                            | The clipboard held exactly the lines of that side                                     |
| Three changes: replaced with fewer lines, added, removed                                      | Pairs, empty cells and one button per change as described                             |

The prototype was not checked in Firefox and WebKit, while focused, or with screen readers. The
finished component passed the browser rows of the [evidence](#diff-side-by-side-evidence) in all three
engines. Its manual screen reader checks are not done.

**Cost.** `GhostDiff` stays at 5.07 kB compressed. The prototype was 6.25 kB **including**
`GhostDiff`, which it needs for one column, so an app adds about 1.2 kB. The estimate for the finished
component is up to 1.6 kB, because the prototype left out messages and the note. Measured on the
finished component: 1.77 kB beside `GhostDiff`, or 5.58 kB on its own, as it draws the one column
itself. The header then stays in place when the layout changes. The styles are estimated at 0.3 kB in the diff recipe,
which every app with `default.css` loads.

### Not included {#diff-side-by-side-not-included}

- **A `layout` prop on `GhostDiff`.** Every diff would load both layouts.
- **A built-in switch.** It is one button in the `actions` slot, and the app remembers the choice.
- **Sides that scroll sideways.** They need two tables, which do not line up or read as pairs.
- **Matching similar lines within a change.** Pairs go by position, as for changed words.
- **A draggable divider**, and new text on the left.

### Evidence {#diff-side-by-side-evidence}

| Must hold                                                                             | Would break it                                              | Evidence                                              |
| ------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ----------------------------------------------------- |
| The left column read downward is the shown part of `before`, the right one of `after` | A line is missing when a change has more old than new lines | Unit: many seeded random pairs                        |
| `hunk` comes once per change, below its last row, with the values `GhostDiff` gives   | The button sits between the lines of a change               | Unit: both components on the same texts               |
| A selection from either side copies only that side, blank lines included              | Old and new lines alternate in the clipboard                | Browser, three engines, with a comment row in between |
| One resize changes the layout at most once                                            | The layout flickers in a parent that shrinks to its content | Browser: the widths and parents above                 |
| Resizing never takes focus or a draft from a field in the table                       | Rotating a tablet closes a comment                          | Browser, three engines                                |
| At 320 px and at 200% zoom nothing scrolls sideways                                   | Half of a line is out of sight                              | Browser                                               |
| Server HTML and the first client render match                                         | A hydration warning on a phone                              | SSR and hydration, at 390 px                          |
| `GhostDiff` renders as today, and does not load the new component                     | Every diff gets larger                                      | Existing tests and screenshots, bundle check          |
| Sides, signs and empty cells are clear without color                                  | An empty cell looks like a blank line                       | Browser: light, dark and forced colors                |
| Rows and columns read as described                                                    | An empty cell shifts the column                             | Manual: NVDA and VoiceOver                            |

### Compatibility {#diff-side-by-side-compatibility}

Minor for both packages: one component, its props type, two messages and the hooks above. The two new
fields are required in `GhostDiffMessages`, so an app that builds a complete object of that type
adds them. The `messages` prop takes any part of it and needs no change. The [non-goal](#non-goals) "Side-by-side layout",
[D4](#design-decisions) and the "Side by side" bullet of [Not now](#diff-not-now) then apply to `GhostDiff` only.

### Approved choices {#diff-side-by-side-choices}

1. Side by side is a component of its own, so other diffs do not get larger.
2. Lines always wrap, and below 720 px it turns into one column by itself.
3. A row reads the old line, then the new one.

## Changes from a server amendment (approved) {#diff-hunks-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-27 for `0.10.0`**, as written in
> [PR #1319](https://github.com/zprue743/ghostvue/pull/1319). Design approval only. Implemented in
> [PR #1334](https://github.com/zprue743/ghostvue/pull/1334).

### Problem

`GhostDiff` needs both texts in full. A page that shows three changed lines of a 5 MB file
has to download the file twice, although its server already knows which lines changed. An
app builder keeps a diff view of their own for that page.

### Contract {#diff-hunks}

`GhostDiff` and `GhostDiffSideBySide` take `hunks` in place of `before` and `after`.

```vue
<GhostDiff
  :hunks="change.hunks"
  :after-line-count="change.newLineCount"
  title="data.csv"
/>
```

```ts
/** A part of a diff: changed lines with the unchanged lines around them. */
interface GhostDiffSourceHunk {
  /** Number of its first line in the old text, 1-based. */
  readonly beforeStart: number
  /** Number of its first line in the new text, 1-based. */
  readonly afterStart: number
  readonly lines: readonly GhostDiffSourceLine[]
}

interface GhostDiffSourceLine {
  readonly change: 'added' | 'removed' | 'unchanged'
  /** Without its line ending. */
  readonly text: string
}
```

| Prop             | Type                                          | Default     | Contract                                                                                          |
| ---------------- | --------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------- |
| `hunks`          | `readonly GhostDiffSourceHunk[] \| undefined` | `undefined` | The changes, in order. An empty array means that nothing changed. To change it, pass a new array. |
| `afterLineCount` | `number \| undefined`                         | `undefined` | Number of lines in the whole new text. Only used with `hunks`, for the marker after the last one. |

- **One or the other.** The types ask for either both texts or `hunks`. If an app passes both
  anyway, `hunks` wins, with a development warning. `contextLines` has no effect with `hunks`: every
  line that is given is shown, and the server decides how many there are around a change.
- **Line numbers** are counted from the two starts. The two sides are counted apart, because
  earlier changes can have moved them. If a hunk has no lines on one side, such as an insertion
  without context, its start on that side is not read. The lines skipped since the hunk before it
  are the same on both sides, so the position follows: the end of the hunk before it on that side,
  plus the number of lines that the other side skipped. Example: `a b c d e` becomes
  `X a b c Y d e`. After the first insertion, `Y` is at new line 5, and three lines were skipped,
  so it goes before old line 4. Git writes 3 for that start, and an app may pass either.
- **Skipped lines.** Between two hunks, and before the first, the numbers tell how many lines
  were skipped, and the usual marker shows it. After the last hunk they do not. With
  `afterLineCount` there is a marker if lines follow. Without it there is none, and the
  docs say that a reader then cannot tell whether the file goes on.
- **Counts.** The summary and the exposed `added` and `removed` count the given lines. A server that
  cuts off a long diff says so on the page, or in `messages.summary`.
- **Line endings** are unknown, so the note about them does not appear.

| Feature                    | With `hunks`                                                                                                                                        |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostDiffWords`           | Works. Lines are paired as before.                                                                                                                  |
| `belowLine`                | Works, with the same `hunk` values for the same change. `index` counts the changes that were given.                                                 |
| `line` slot                | Works. A highlighter without the whole file can color a line wrongly, for example inside a long comment. The server can send tokens by line number. |
| Building the accepted text | Not in the browser. The [review example](#diff-below-line) needs both texts. The app sends the decisions to the server.                             |

**Two kinds of hunk.** A `GhostDiffSourceHunk` is what goes in: a piece of a diff as Git cuts it, with unchanged
lines, and maybe several changes. A `GhostDiffHunk` is what the `belowLine` slot gets: one run
of changed lines. One source hunk can hold several of them.

**Wrong input.** Hunks out of order, overlapping hunks, a start below 1, and a different number of
skipped lines on the two sides cannot come from one diff. The component does not throw. It shows
the lines as given, leaves out a marker whose number it cannot tell, and names the first bad hunk in a development warning.

**Patch text** still needs a parser and stays [out](#diff-not-now). The docs show how to map the output of
a diff library to `hunks`.

### Cost {#diff-hunks-cost}

The estimate was at most 0.4 kB compressed in `GhostDiff` for every app that uses it. Measured: 0.40 kB more, from
5.06 to 5.46 kB. The code that compares two texts is loaded with `hunks` as well.

### Evidence {#diff-hunks-evidence}

| Must hold                                                                                    | Would break it                            | Evidence                                             |
| -------------------------------------------------------------------------------------------- | ----------------------------------------- | ---------------------------------------------------- |
| Hunks cut from a comparison show the same rows, numbers and markers as the two texts do      | A number is off by one after an insertion | Unit: many seeded random pairs, 0 to 3 context lines |
| Git's own numbers work, also for a new file, a deleted file and an insertion without context | A new file starts at line 0               | Unit, with recorded Git output                       |
| `hunk` in the slot has the same values with both inputs                                      | Accepting change 2 sends change 3         | Unit, on the same pairs                              |
| Wrong input never throws and never shows a negative number                                   | "-4 unchanged lines"                      | Vue test for each case above                         |
| Neither input and only one text are type errors                                              | A diff that is silently empty             | Strict-template fixture, both packages               |
| Changing from `hunks` to texts and back shows the right diff                                 | Old rows stay                             | Vue test                                             |

### Compatibility {#diff-hunks-compatibility}

Minor for both packages: two props and the types `GhostDiffSourceHunk`, `GhostDiffSourceLine` and
`GhostDiffHunksProps`. `GhostDiffProps` stays the type of the props with two texts, so types that
extend it still compile.

[D2](#design-decisions), "the input is two texts", then reads: two texts, or the lines of a
computed diff. Its reasons against patch text stay.

### Approved choices {#diff-hunks-choices}

1. `hunks` is a prop of the existing component and not a component of its own.
2. Without `afterLineCount`, nothing is shown after the last hunk.
3. Wrong input is shown as well as possible, with a development warning.

## Texts without a change amendment (approved) {#diff-unchanged-amendment}

> [!IMPORTANT]
> **Approved for `0.10.0`**, implemented in [PR #1375](https://github.com/zprue743/ghostvue/pull/1375), as written in [PR #1364](https://github.com/zprue743/ghostvue/pull/1364). @zprue743 approved the
> direction for two texts on 2026-12-27: show the lines, unmarked, when `contextLines` is `Infinity`. The wording and the
> rows about `hunks` were added after that. They were accepted after an independent review, under the instruction
> @zprue743 gave on 2026-12-28 to go ahead with `0.10.0` work without waiting for approvals. Design approval only.

### Problem

A review tool shows a whole document with `:context-lines="Infinity"`. Before the first suggestion,
and after the last one is refused, both texts are equal. The document then disappears and only "No
changed lines" is left, although the prop says that `Infinity` shows every line.

### Contract {#diff-unchanged}

**There is a table when at least one line is shown.** This replaces the sentence "When no line was added or
removed there is no table" in [Context and skipped lines](#context). It applies to `GhostDiff`, in both
values of `wrap`, and to `GhostDiffSideBySide`, in both of its layouts.

| Input without an added or removed line                 | Shown                                                             |
| ------------------------------------------------------ | ----------------------------------------------------------------- |
| Equal texts, `contextLines` is `Infinity`              | Every line, unmarked                                              |
| Equal texts, any other `contextLines`, also a high one | No table, as before. A finite number counts lines around a change |
| Two empty texts                                        | No table, as before                                               |
| `hunks` with unchanged lines                           | The given lines, unmarked, with the usual markers                 |
| `hunks` that is empty, or whose hunks have no lines    | No table, as before, also with `afterLineCount`                   |

- **`hunks`.** `contextLines` still has no effect there. "Every line that is given is shown" already was
  the [rule](#diff-hunks), but a server that sent only unchanged lines got no table. A server that wants
  none sends an empty array. Diff tools and libraries return no hunk for equal texts, whatever context they are
  asked for. To keep a whole document on the page, the server therefore sends one hunk itself: both starts are 1, and
  `lines` holds every line as `unchanged`.
- **Line endings.** Texts that differ only in their line endings have no changed line either, so they follow the
  table above. The [note](#comparison) stays above the lines.
- **Header and counts.** The header still says `messages.noChanges`, and `added` and `removed` are 0.
- **Lines.** They are ordinary unchanged lines: both numbers, no sign, `data-change="unchanged"`. Side
  by side, each is on both sides.
- **Slots.** `line` and `belowLine` are called as for any unchanged line, and `hunk` is `undefined`. A thread
  therefore shows whenever its stored side and line number match a shown line. When a text changes, numbers can move and a
  removed line can turn into an unchanged one, so the app moves its threads, as after any other change of the texts.
- **Accessibility.** The table has its usual name, "Changes in auth.ts", and the header says that there are none. The
  viewport follows the same tab-stop rule as with changes. Nothing is announced.
- **Changing texts.** When the last change goes away with `Infinity`, the table and its scroll position
  stay, as they do when one of several changes goes away.

No prop, slot, message or hook is added.

### Not included {#diff-unchanged-not-included}

- **Showing equal texts with a finite number**, such as the first lines of the file. A list of changed
  files would fill with files that did not change.
- **A prop of its own.** `Infinity` already means every line.

### Evidence {#diff-unchanged-evidence}

| Must hold                                                                                                                                                              | Would break it                                        | Evidence                           |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ---------------------------------- |
| Every row of the table above, in both components and both layouts; one hunk with a whole text; an unchanged hunk at lines 40 to 42 of 100, with a marker on both sides | Side by side keeps the old rule                       | Vue tests                          |
| Shown lines have no sign, no hidden "Added" or "Removed", and both numbers                                                                                             | A line of an equal text looks changed                 | Vue tests                          |
| Going from one change to none and back with `Infinity` keeps the table element                                                                                         | The reader is thrown back to the top                  | Vue test, both components          |
| `belowLine` content on an unchanged line whose numbers do not change stays when the last change goes away                                                              | A comment disappears with the last refused suggestion | Vue test, both components          |
| Server HTML and the first client render match                                                                                                                          | A hydration warning                                   | SSR and hydration, both components |
| A long unchanged line scrolls by keyboard in a named region, and axe is clean                                                                                          | Text out of reach without a mouse                     | Browser, on a diff without changes |
| The prop's description and the guide say the same                                                                                                                      | "a file that has changes" stays in the guide          | Read in review                     |

### Compatibility {#diff-unchanged-compatibility}

Minor for both packages, with a note in the Changeset. An app that always passes `Infinity` now shows the
text of a file without changes, and so does one whose server sends hunks without a change. To keep only the header, pass a finite `contextLines` with two texts, or an empty `hunks` array. No size limit is raised.

With this amendment, the following also changed: "Both texts empty, or equal" under [states](#loading-empty-disabled-read-only-and-error-states),
the sentence "A diff without changed lines has no table, so it shows no threads" under [Rows below a line](#diff-below-line), which then applies only when no line is shown, and the [non-goal](#non-goals) that says
"every line of a file that has changes".

## Line numbers of an excerpt amendment (approved) {#diff-start-amendment}

> [!IMPORTANT]
> **Approved 2026-12-30 for 0.12.0** by @zprue743 in
> [PR #1437](https://github.com/zprue743/ghostvue/pull/1437).
> Implemented in [PR #1449](https://github.com/zprue743/ghostvue/pull/1449).

### Problem {#diff-start-problem}

An app compares two excerpts, one from line 31 of the old file and one from line 27 of the new
one. Both sides count from 1. The numbers look like places in the files and are wrong.
[`hunks`](#diff-hunks) has a start for each side, but it is meant for changes that a server has already computed.

### Contract {#diff-start}

```vue
<GhostDiff
  :before="oldPart"
  :after="newPart"
  :before-start="31"
  :after-start="27"
/>
```

| Prop          | Type     | Default | Contract                                       |
| ------------- | -------- | ------- | ---------------------------------------------- |
| `beforeStart` | `number` | `1`     | Number of the first line of `before`, 1-based. |
| `afterStart`  | `number` | `1`     | Number of the first line of `after`, 1-based.  |

`GhostDiff` and `GhostDiffSideBySide` take both. The names are those of a hunk.

- **They move every number that the component gives out:** the visible ones, the hidden text of a
  row, `beforeLine` and `afterLine` in the `line` and `belowLine` slots, and the starts in `hunk`. So a comment is
  stored with the line number of the file.
- **An app that cuts the texts by those numbers** subtracts `beforeStart - 1` or `afterStart - 1`. The
  guide shows it for a highlighter and for accepting a change.
- **Skipped lines.** A marker counts only lines of the two texts. There is no marker for the lines of the file
  before or after the excerpt, because the component does not have them.
- **Wrong values.** A number below 1, a fraction or `NaN` counts as 1, with a development warning.
- **With `hunks`** the two props do not apply, and the types refuse them, as they do for the texts.
- **Changing a start** changes the numbers and does not compare the texts again. Content below a line stays.

### Evidence {#diff-start-evidence}

| Must hold                                                                        | Would break it                     | Evidence                                         |
| -------------------------------------------------------------------------------- | ---------------------------------- | ------------------------------------------------ |
| Starts of 31 and 27 give the same rows as `hunks` with those starts              | One slot still counts from 1       | Unit: seeded random pairs, both layouts          |
| The marker before the first change has the number of hidden lines of the excerpt | "33 unchanged lines" for three     | Unit: a change after line 6 with 3 context lines |
| A value below 1, a fraction and `NaN` warn once and count as 1                   | "NaN" in a line number             | Vue test                                         |
| A thread below a line stays when only the start changes                          | A half-written comment is lost     | Vue test, both components                        |
| A start together with `hunks` is a type error                                    | A start that silently does nothing | Strict-template fixture, both packages           |
| Without the props nothing changes                                                | A changed snapshot                 | Existing tests                                   |

### Compatibility {#diff-start-compatibility}

Minor for both packages: two optional props. `@ghostvue/core/diff` does not change.

### Decision for review {#diff-start-decision}

**The slots get the file's numbers too.** Alternative: only the visible numbers move. Then an app reads "line 33" on
screen and gets 3 in the slot, and stores the wrong one.
