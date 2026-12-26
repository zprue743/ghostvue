# GhostCodeBlock

`GhostCodeBlock` renders a code sample with a header, a **Copy** button, a body
that scrolls sideways for long lines or [wraps](#wrap) them, and an optional fold
for long samples. [`GhostCodeLines`](#line-numbers) adds line numbers and
highlighted lines.
GhostVue does not bundle a syntax highlighter: your highlighter (Shiki, Prism,
highlight.js, or none) produces the markup, you put it in the default slot, and
you pass the raw text as `code`. Copy always writes `code` (or `copyText`), so
line numbers, prompts and diff markers your markup renders never end up on the
clipboard. Import it from `@ghostvue/themes` for the default styling; the
behavior comes from the headless component in `@ghostvue/vue`. The same page
documents the [clipboard helper](#clipboard) for copy buttons that are not code
blocks. To style the block yourself, see
[Advanced: headless composition](#advanced-headless-composition).

## Show a highlighted file {#themed-use}

<GhostExample id="code-block/highlighted" />

The sample renders tokens in the default slot and passes the same text as
`code`. `title` names the file, `language` adds the label and the
`language-ts` class on `<code>`, and `fold-lines` clips the sample after eight
lines until the reader expands it. Narrow the preview to see the long line
scroll inside the block while the page stays put.

```vue
<GhostCodeBlock :code="code" title="useCart.ts" language="ts" :fold-lines="8">
  <span v-html="highlighted" />
</GhostCodeBlock>
```

- **`code` is the source of truth.** Copy writes it, the line count for the
  fold comes from it, and it renders as escaped text whenever the default slot
  is empty. Render the same lines in the slot that you pass in `code`.
- **An empty slot shows the plain code.** A slot that renders nothing, or only
  comments and whitespace (a `v-if` that is still `false`), counts as empty.
  An app that highlights asynchronously keeps the slot empty until the
  highlighter resolves, so the plain text shows first and nothing moves except
  token colors.
- **`v-html` is your decision.** The component never calls `v-html`. If you
  render highlighter HTML with `v-html`, make sure it is safe: highlighters
  escape the source they tokenize, but never pass HTML from users through
  `v-html` unescaped.

## Highlighter recipes {#highlighters}

The default slot is phrasing content inside the component's own
`<pre><code>`. It must not contain a `<pre>` or `<code>` of its own; in
development a nested `<pre>` logs [GHOST035](../warnings.md#ghost035).

| Highlighter  | Use                                                                                                                                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Shiki        | `codeToHtml(code, { …, structure: 'inline' })` in `v-html` on a `<span>`, or `codeToTokens` / `codeToHast` rendered as Vue nodes. Not the default `codeToHtml` output. For line numbers, use `codeToTokens` in [`GhostCodeLines`](#line-tokens). |
| Prism        | `Prism.highlight(code, grammar, language)` in `v-html` on a `<span>`. Prism theme selectors such as `code[class*='language-']` match, because `<code>` has the class.                                                                            |
| highlight.js | `hljs.highlight(code, { language }).value` in `v-html` on a `<span>`. Token classes (`.hljs-keyword`) work anywhere; the recipe paints the container instead of `.hljs`.                                                                         |

Shiki's default `codeToHtml` output wraps the tokens in its own
`<pre class="shiki"><code>`, which would nest a second scroll container inside
the block. `structure: 'inline'` returns only the token spans, with `<br>`
between lines and no element per line. For
[line numbers or highlighted lines](#line-numbers), use `codeToTokens`.

```ts
import { codeToHtml } from 'shiki'

const highlighted = await codeToHtml(code, {
  lang: 'ts',
  themes: {
    light: 'github-light-high-contrast',
    dark: 'github-dark-high-contrast',
  },
  defaultColor: false,
  structure: 'inline',
})
```

With `defaultColor: false`, Shiki writes both colors as `--shiki-light` and
`--shiki-dark` custom properties on each token. Pick one from the color mode
GhostVue already follows:

```css
[style*='--shiki-'] {
  color: var(--shiki-light);
}

@media (prefers-color-scheme: dark) {
  :root:not([data-ghost-mode='light']) [style*='--shiki-'] {
    color: var(--shiki-dark);
  }
}

[data-ghost-mode='dark'] [style*='--shiki-'] {
  color: var(--shiki-dark);
}
```

The high contrast themes keep every token readable on the code and
[diff](./diff.md) backgrounds of the built-in palettes. In `github-light` and
`github-dark`, comments and some other tokens stay below a contrast of 4.5:1.

This is one way to set it up, not a contract: token colors are your
highlighter's. The themed recipe paints only the surface, border, header and
default text color.

## Number and highlight lines {#line-numbers}

<GhostExample id="code-block/line-numbers" />

Put `GhostCodeLines` in the default slot. It takes the text from the block, so
the lines on screen are the lines **Copy** writes:

```vue
<GhostCodeBlock :code="code" title="retry.ts, lines 40 to 53" language="ts">
  <GhostCodeLines :start-line="40" :highlighted-lines="[47, 48, 49]" />
</GhostCodeBlock>
```

`highlightedLines` goes by the number that is shown. With `:numbers="false"` only
the highlights remain.

- **Numbers stay out of the copy.** Copy writes `code` (or `copyText`). The
  numbers cannot be selected, so a manual selection holds the source too, blank
  lines included.
- **Screen readers get both.** A number is text before its line. A highlighted
  line starts with a hidden "Highlighted", which is the `highlighted` member of
  the block's `messages`.
- **Highlights are not color alone.** The theme adds a bar at the start of the
  line, which stays in forced colors, and a bold number. A visible caption that
  names the range, as in the example, helps everyone.
- **Pick `fold-lines` so that the highlighted lines stay in view.** The fold
  still clips whole lines.
- `GhostCodeLines` works only inside `GhostCodeBlock`. Elsewhere it renders
  nothing and logs [GHOST265](../warnings.md#ghost265) in development.

Added and removed lines are [`GhostDiff`](./diff.md)'s job.

### Color the tokens of a line {#line-tokens}

The `line` slot replaces the text of one line and leaves its number and highlight
alone. It gets `line` with its `number`, its `index` from 0 and its `text`.
Copy this composable into `use-shiki-lines.ts` to get the tokens of each line from
Shiki:

```ts
import { codeToTokens, type BundledLanguage, type ThemedToken } from 'shiki'
import {
  computed,
  onMounted,
  shallowRef,
  toValue,
  watch,
  type MaybeRefOrGetter,
} from 'vue'

/**
 * Shiki tokens for each line of `code`. `undefined` while Shiki loads and while
 * the tokens belong to an earlier text, so render the plain line then. The
 * server sends plain lines, and the colors come after the page is mounted.
 */
export function useShikiLines(
  code: MaybeRefOrGetter<string>,
  lang: MaybeRefOrGetter<BundledLanguage>,
) {
  const result = shallowRef<{ key: string; lines: ThemedToken[][] }>()
  const key = computed(() => `${toValue(lang)}\n${toValue(code)}`)

  async function highlight() {
    const current = key.value
    const { tokens: lines } = await codeToTokens(toValue(code), {
      lang: toValue(lang),
      themes: {
        light: 'github-light-high-contrast',
        dark: 'github-dark-high-contrast',
      },
      defaultColor: false,
    })
    // Shiki counts the end of a final line break as one more, empty line.
    if (lines.at(-1)?.length === 0) lines.pop()
    // An earlier text can take longer than the one after it.
    if (current === key.value) result.value = { key: current, lines }
  }
  onMounted(() => watch(key, highlight, { immediate: true }))

  return computed(() =>
    result.value?.key === key.value ? result.value.lines : undefined,
  )
}
```

Pick the tokens by index, and render `line.text` until they are there:

```vue
<script setup lang="ts">
import { GhostCodeBlock, GhostCodeLines } from '@ghostvue/themes'

import { useShikiLines } from './use-shiki-lines'

const props = defineProps<{ code: string }>()

const lines = useShikiLines(() => props.code, 'ts')
</script>

<template>
  <GhostCodeBlock :code="code" language="ts">
    <GhostCodeLines :start-line="40">
      <template #line="{ line }"
        ><template v-if="lines"
          ><span
            v-for="(token, position) in lines[line.index]"
            :key="position"
            :style="token.htmlStyle"
            >{{ token.content }}</span
          ></template
        ><template v-else>{{ line.text }}</template></template
      >
    </GhostCodeLines>
  </GhostCodeBlock>
</template>
```

- Colors never sit on the wrong text. After an edit, the lines are plain until
  the tokens for the new text are ready.
- The server sends plain lines, and so do pages where Shiki can't load. Copy
  always writes `code`.
- Tokens are text in Vue nodes, so code such as `<script>` stays escaped and
  nothing needs `v-html`.
- The [color-mode CSS](#highlighters) above colors them. A
  [diff](./diff.md#highlight) uses the same composable and the same CSS.

`shiki` is a dependency of your app: GhostVue does not install it. With another
highlighter, render the same characters as `line.text`, without a line break.
Keep whitespace out from between the tags: the slot sits inside `<pre>`, where
every space shows.

### Lines from your own markup {#own-lines}

A highlighter that returns HTML with one element per line does not need
`GhostCodeLines`. Put its markup in the default slot and style the lines
yourself. To get the same result:

- Put each line break **inside** its line element. When a line is a block or a
  grid item, a line break between two of them is lost or counts twice, and a
  manual selection loses or doubles the blank lines.
- Make a number unselectable, or draw it with `::before` from a `data-line`
  attribute.
- Add a bar, not only a background, and a visually hidden "Highlighted" that
  cannot be selected.

## Wrap long lines {#wrap}

<GhostExample id="code-block/build-log" />

`wrap` breaks long lines instead of scrolling sideways, also inside a word that
is longer than the row. Copied text has no extra line breaks, and with
`GhostCodeLines` a wrapped line continues beside its number. To let the reader
choose, put a button with `aria-pressed` in the `actions` slot, as in the example.

The fold counts the lines of the source. A block of ten long lines does not fold
at `:fold-lines="11"`, however many rows they wrap to.

## Limit the height {#limit-the-height}

There is no prop for a maximum height. One rule on the viewport does it:

```css
.build-log [data-part='viewport'] {
  max-block-size: 20rem;
}
```

In a scoped style, write `.build-log :deep([data-part='viewport'])`. When the
text no longer fits, the viewport becomes a named region and a tab stop, so the
arrow keys, `Home` and `End` scroll it.

Use this for a log or a panel. In an article, prefer the [fold](#fold): it leaves
one scrollbar on the page.

## Switch between files {#files}

<GhostExample id="code-block/files" />

A guide that spans several files can show them in one place: one
[`GhostTabs`](./tabs.md) tab per file, and one `GhostCodeBlock` in each panel.
There is no separate component for this, so every option of both parts stays
available. The numbers and highlights are
[`GhostCodeLines`](#line-numbers).

```vue
<GhostTabs v-model="active">
  <GhostTabsList aria-label="Files of the menu page">
    <GhostTabsTrigger v-for="file in files" :key="file.name" :value="file.name">
      {{ file.name }}
    </GhostTabsTrigger>
  </GhostTabsList>
  <GhostTabsContent
    v-for="file in files"
    :key="file.name"
    :value="file.name"
    variant="plain"
  >
    <GhostCodeBlock
      :code="file.code"
      :title="`src/${file.name}`"
      :language="file.language"
      :fold-lines="file.foldLines"
    />
  </GhostTabsContent>
</GhostTabs>
```

- **Name the tab list.** `aria-label` says what the files belong to. The tabs
  have the [tab keys](./tabs.md#accessibility), and each block keeps its own
  **Copy** button, which writes only its own file.
- **Use the file name as the value and the key.** Line numbers, highlighted
  lines and an open fold then stay with their file when the files change
  order. An index would hand them to another file.
- **Set `variant="plain"` on the panels.** The code block draws its own frame.
- **Pick the next file yourself when one goes away.** `GhostTabs` never changes
  `v-model` on its own, so closing the open file would leave no tab selected
  and no code on screen. Set the value in the same step that removes the file,
  and move focus to the new tab if the button that closed it can become
  disabled:

```ts
async function closeFile() {
  const index = files.value.findIndex((file) => file.name === active.value)
  const next = files.value[index + 1] ?? files.value[index - 1]
  if (!next) return
  files.value = files.value.filter((file) => file.name !== active.value)
  active.value = next.name
  await nextTick()
  focusActiveTab()
}
```

## Copy shell commands {#copy-text}

<GhostExample id="code-block/shell" />

`copyText` replaces what Copy writes, so a terminal sample can show `$` prompts
and copy only the commands. Make the prompts `user-select: none` too, so a
manual selection skips them. The `copy` slot replaces the button's visible
content, here with an icon before the word. The button keeps its accessible
name, "Copy Terminal" (from `messages.copyLabel(title)`), in every state.

## Header actions and a custom Copy {#actions}

<GhostExample id="code-block/actions" />

The `actions` slot renders before the Copy button. It receives `copy` and the
clipboard `state`, so a custom copy control gets the same announcement and
failure fallback. With `:copyable="false"` the built-in button goes away and
the status region stays, so the custom control is still announced. Name your
own controls; start a copy control's name with "Copy" so voice control users
can say "click Copy".

Call `copy` directly from the event handler. Browsers, Safari in particular,
reject clipboard writes that start after an `await`, once the user gesture has
ended.

`copySettled` fires with `{ text, ok }` after the latest write settles, on
success and failure. Use it for your own feedback, such as analytics or a
toast; the block already announces the result. The event is not called `copy`,
so `@copy` on the component still means the native DOM `copy` event.

## Fold long samples {#fold}

`fold-lines` turns the fold on when the sample has more lines than that
number (a trailing line break does not count). A sample that fits renders no
toggle. Bind `v-model:expanded` to control the fold, or set
`default-expanded` to start open.

- The fold **clips visually only**. Every line stays in the page, so screen
  readers read the whole sample and the toggle has no `aria-expanded`. Its
  text says what it does: "Show all 42 lines" or "Show fewer lines".
- When focus enters a clipped line (a link in your markup), the block expands
  so focus never lands on hidden content. In controlled mode it emits
  `update:expanded` with `true`, and you apply it.
- After collapsing, the toggle is scrolled back into view if it moved off
  screen.
- **Find in page** counts matches on clipped lines but cannot show them until
  the reader expands the sample.

The themed recipe sets a numeric line height, so a collapsed block shows
exactly `fold-lines` lines, with a fade over the last one. The fade is removed
when the user asks for reduced transparency and in forced colors. A headless
block with `line-height: normal`, or lines with taller glyphs (emoji, CJK), can
show part of a line.

## Clipboard helper {#clipboard}

For a plain copy button, use [`GhostCopyButton`](./copy-button.md), which
includes the status element. This section is for controls you build yourself.

<GhostExample id="code-block/copy-invite-link" />

`useGhostClipboard` is the copy logic behind the block, for any other copy
control: an invite link, an API token, a commit SHA. It returns a `state`
(`idle`, `copied`, `failed`), an `announcement` for a live region, and
`copy(text)`, which resolves `true` or `false` and never rejects.

```vue
<script setup lang="ts">
import { GhostVisuallyHidden, useGhostClipboard } from '@ghostvue/vue'

const { state, announcement, liveRegionProps, copy } = useGhostClipboard({
  messages: { copied: 'Invite link copied' },
})
</script>

<template>
  <button type="button" @click="copy(link)">Copy invite link</button>
  <GhostVisuallyHidden v-bind="liveRegionProps">
    <span :key="announcement.key">{{ announcement.text }}</span>
  </GhostVisuallyHidden>
</template>
```

- **Render the live region from the start**, empty, and put the text in a
  child keyed by `announcement.key`. The key changes on every announcement, so
  copying twice announces "Copied" twice.
- **Keep the button's name constant.** Show success through `state` and the
  announcement, not by renaming the button.
- **Only the latest copy counts.** A permission prompt can hold one write
  back; an older write that settles late resolves its own boolean but changes
  nothing. `reset()` retires pending writes the same way.
- **Failure is yours to finish.** The helper does not select text or show
  anything. The example selects the link and shows the message next to it.
- `copiedDuration` (default 2000 ms) sets how long `copied` lasts; `0` keeps it
  until the next copy or `reset()`. `failed` lasts until the next copy.
- It works in any effect scope and touches no browser API until `copy()` runs,
  so it is safe during server rendering.

`writeClipboardText(text)` is the stateless write underneath, for code outside
a Vue scope (a directive, a markdown enhancer). It calls
`navigator.clipboard.writeText` synchronously, before any `await`, and resolves
`false` instead of throwing during server rendering, on insecure origins where
the Clipboard API is missing, and when the write is rejected (denied
permission, an unfocused document, a cross-origin frame without
`allow="clipboard-write"`).

GhostVue has no `document.execCommand('copy')` fallback: it is deprecated,
steals focus, and fails in the same embedded contexts.

## Accessibility

| Topic          | Behavior                                                                                                                                                                                                                                                                                                                |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Structure      | A `div` with no role: a code sample is content, not a landmark. The header has the title, the language label (always exposed, since a title such as "Terminal" does not name the language), your actions and Copy.                                                                                                      |
| Copy button    | A native button. Its visible text is "Copy" in every state and its name is `Copy <title>` ("Copy code" without a title), so the name contains the visible word. Success shows as `data-state="copied"` (a check in the theme) and a polite announcement.                                                                |
| Status         | A `role="status"` region in the server markup, visually hidden until a copy fails. The failure text then shows under the header in headless and themed use.                                                                                                                                                             |
| Failed copy    | The code is selected and focus stays on Copy. `Ctrl+C`, `⌘C` or the device's Copy menu then copies `copyText ?? code`, even on insecure origins, because the block supplies the text to the native `copy` event while the selection still covers the code.                                                              |
| Scrolling body | The `<pre>` is left to right on every page. While the text overflows its width or a [height limit](#limit-the-height) and the code holds no links or buttons, it is a tab stop and a region named by the title (or "ts code", "Code" without a title or language), so keyboard users can scroll it with the arrow keys. |
| Fold           | Visual clip only; the toggle is a plain button with no disclosure state. Focus entering a clipped line expands the fold.                                                                                                                                                                                                |
| Lines          | With `GhostCodeLines`, a number is read before its line and a highlighted line starts with "Highlighted". Neither can be selected.                                                                                                                                                                                      |
| Translation    | `<code>` has `translate="no"`, so page translation leaves identifiers alone.                                                                                                                                                                                                                                            |
| Forced colors  | Copy and the fold toggle keep a `ButtonText` border, and the fade is removed so clipped text ends at a hard edge.                                                                                                                                                                                                       |

### Keyboard and focus {#keyboard}

| Key                      | Target      | Behavior                                                                                                   |
| ------------------------ | ----------- | ---------------------------------------------------------------------------------------------------------- |
| `Tab` / `Shift+Tab`      | Whole block | Header actions, Copy, the viewport (when it is a tab stop) or links inside the code, then the fold toggle. |
| `Enter` / `Space`        | Copy        | Copies. Focus stays on the button.                                                                         |
| `Enter` / `Space`        | Fold toggle | Toggles the fold. Focus stays on the toggle.                                                               |
| Arrow keys, `Home`/`End` | Viewport    | Native scrolling.                                                                                          |
| `Ctrl+C` / `⌘C`          | Anywhere    | Native copy of the selection, which is how the failure fallback completes.                                 |

## Styling hooks {#styling}

The themed recipe uses the `--ghost-type-family-mono` token for code, the
small control size for Copy and the fold toggle (so coarse pointers get 44px
targets), and inset tokens for spacing, so `data-ghost-density` tightens or
loosens the block. Override the code font on the palette host:
`--ghost-type-family-mono: 'JetBrains Mono', monospace`.

| Hook                                                      | Values                                                                                                                                                |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data-part`                                               | `root`, `header`, `title`, `language`, `copy`, `status`, `viewport`, `code`, `fold-toggle`; with `GhostCodeLines` also `lines`, `line`, `line-number` |
| Root `data-language`                                      | The `language` prop, when set.                                                                                                                        |
| Root `data-fold`                                          | `collapsed`, `expanded`; absent when the fold is inactive.                                                                                            |
| Copy and status `data-state`                              | `idle`, `copied`, `failed`.                                                                                                                           |
| Code and fold toggle `data-state`                         | `collapsed`, `expanded`; absent on code when the fold is inactive.                                                                                    |
| Root `data-wrap`                                          | Present while `wrap` is set.                                                                                                                          |
| Viewport `data-overflow`                                  | `none`, `horizontal`, `vertical`, `both`.                                                                                                             |
| Line `data-highlighted`                                   | Present on a highlighted line of `GhostCodeLines`.                                                                                                    |
| Code class `language-<language>`                          | When `language` is set.                                                                                                                               |
| `--ghost-code-block-fold-lines` (custom property on code) | The `fold-lines` value while the fold is active.                                                                                                      |

Other class names and wrapper nesting are not part of the contract.

<!-- @generated docs-api:styling/ghost-code-block begin -->

<!-- Source: styling in packages/vue/manifests/ghost-code-block.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component        | Hook                                                      | Description                                                                                                                                                                                                                                                          |
| ---------------- | --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostCodeBlock` | `data-part="root"`                                        | Block container (div, no role). Consumer class, style and other attributes land here. Carries data-language and data-fold.                                                                                                                                           |
| `GhostCodeBlock` | `data-part="header"`                                      | Rendered when title, the title slot, language, the actions slot or copyable applies. No role.                                                                                                                                                                        |
| `GhostCodeBlock` | `data-part="title"`                                       | Title text or the title slot. Names the viewport region through aria-labelledby.                                                                                                                                                                                     |
| `GhostCodeBlock` | `data-part="language"`                                    | Language label, plain text exposed to assistive technology.                                                                                                                                                                                                          |
| `GhostCodeBlock` | `data-part="copy"`                                        | Native button. Visible text is messages.copy in every state; accessible name is messages.copyLabel(title). data-state carries idle, copied or failed.                                                                                                                |
| `GhostCodeBlock` | `data-part="status"`                                      | Polite role=status live region, in the server markup. Visually hidden while idle or copied; visible with the failure text while failed. data-state mirrors the copy state.                                                                                           |
| `GhostCodeBlock` | `data-part="viewport"`                                    | The &lt;pre&gt;, dir=ltr, the scroll container (overflow-x: auto). Limit its max-block-size to scroll a long sample. A named region and tab stop only after mount, while it overflows and holds no tabbable descendants. With wrap it carries white-space: pre-wrap. |
| `GhostCodeBlock` | `data-part="code"`                                        | &lt;code&gt; with translate=no and class language-&lt;language&gt;; holds the default slot or the escaped code. While the fold is active it carries display: block and --ghost-code-block-fold-lines, plus the clip while collapsed.                                 |
| `GhostCodeBlock` | `data-part="fold-toggle"`                                 | Native button after the viewport, rendered only while the fold is active. No aria-expanded or aria-controls; its text says what activating it does.                                                                                                                  |
| `GhostCodeBlock` | `data-state="idle"`                                       | data-state on copy and status before a copy, after copiedDuration, and after a new copy starts.                                                                                                                                                                      |
| `GhostCodeBlock` | `data-state="copied"`                                     | data-state on copy and status after a successful write, for copiedDuration.                                                                                                                                                                                          |
| `GhostCodeBlock` | `data-state="failed"`                                     | data-state on copy and status after a failed write, until the next copy. The code is selected.                                                                                                                                                                       |
| `GhostCodeBlock` | `data-state="collapsed"`                                  | data-state on code and the fold toggle (and data-fold on the root) while the active fold clips the code.                                                                                                                                                             |
| `GhostCodeBlock` | `data-state="expanded"`                                   | data-state on code and the fold toggle (and data-fold on the root) while the active fold shows every line.                                                                                                                                                           |
| `GhostCodeBlock` | `data-language` (presence)                                | On the root: the language prop, when set.                                                                                                                                                                                                                            |
| `GhostCodeBlock` | `data-fold`: `collapsed`, `expanded`                      | On the root while the fold is active; absent otherwise.                                                                                                                                                                                                              |
| `GhostCodeBlock` | `data-overflow`: `none`, `horizontal`, `vertical`, `both` | On the viewport: the directions in which the text is measured to overflow, none on the server. Less than a quarter of a line of height does not count.                                                                                                               |
| `GhostCodeBlock` | `data-wrap` (presence)                                    | On the root while wrap is set.                                                                                                                                                                                                                                       |
| `GhostCodeBlock` | `--ghost-code-block-fold-lines`                           | Set inline on the code part to the foldLines value while the fold is active; the collapsed clip is calc(var(--ghost-code-block-fold-lines) * 1lh).                                                                                                                   |

<!-- @generated docs-api:styling/ghost-code-block end -->

## API

### GhostCodeBlock

<!-- @generated docs-api:themes/ghost-code-block begin -->

<!-- Source: packages/themes/manifests/ghost-code-block.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostCodeBlock` API, which it forwards.

<!-- @generated docs-api:themes/ghost-code-block end -->

<!-- @generated docs-api:vue/ghost-code-block begin -->

<!-- Source: packages/vue/manifests/ghost-code-block.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop              | Type                              | Default  | Description                                                                                                                                                                                          |
| ----------------- | --------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `code`            | `string`                          | Required | The raw source text. Copy writes it (unless `copyText` is set), the line count is taken from it, and it renders as escaped text when the default slot is empty. The slot must render the same lines. |
| `copiedDuration`  | `number`                          | `2000`   | How long the copied state lasts, in ms. `0`, a negative number, or a non-finite number keeps it until the next copy.                                                                                 |
| `copyable`        | `boolean`                         | `true`   | Renders the copy button. `false` removes it; the status region stays whenever the header renders.                                                                                                    |
| `copyText`        | `string`                          | —        | Text Copy writes instead of `code`, for example a shell sample without its `$` prompts. The failure fallback also supplies this text.                                                                |
| `defaultExpanded` | `boolean`                         | `false`  | Initial fold state in uncontrolled mode. Read once at setup.                                                                                                                                         |
| `expanded`        | `boolean`                         | —        | Controlled fold state (`v-model:expanded`). Ignored when the fold is not active.                                                                                                                     |
| `foldLines`       | `number`                          | —        | Enables the fold when the sample has more lines than this. Must be a positive integer; any other value warns in development and disables the fold.                                                   |
| `language`        | `string`                          | —        | Language label in the header (for example `ts`). Also `data-language` on the root and the class `language-<language>` on `<code>`.                                                                   |
| `messages`        | `Partial<GhostCodeBlockMessages>` | `"{}"`   | Text overrides, merged over the defaults. Read at render and when a write settles.                                                                                                                   |
| `title`           | `string`                          | —        | Header title, usually a file name. Names the copy button and, through the title element, the code region. Replaces the native `title` attribute.                                                     |
| `wrap`            | `boolean`                         | `false`  | `false` keeps each line on one row and scrolls sideways. `true` wraps long lines, also inside a word that is longer than the row. Copy is the same.                                                  |

| Event         | Payload                          | Description                                                                                                                                 |
| ------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `copySettled` | `GhostCodeBlockCopySettledEvent` | After a write settles, on success and failure, only for the latest request: { text, ok } where text is copyText ?? code at activation time. |

| Slot      | Slot props                                                   | Description                                                                                                                                                                                                    |
| --------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `actions` | `copy: () => Promise<boolean>`, `state: GhostClipboardState` | Extra header controls before the copy button. Call `copy` directly from the event handler, not after an `await`.                                                                                               |
| `copy`    | `state: GhostClipboardState`                                 | Replaces the copy button's visible content, for example an icon. The button keeps its `aria-label`.                                                                                                            |
| `default` | —                                                            | Highlighted markup, rendered inside `<code data-part="code">`. Phrasing content only: no `<pre>` or `<code>` of its own. When empty (absent, or only comments and whitespace), `code` renders as escaped text. |
| `title`   | —                                                            | Replaces the title text. The region is named by this element; the copy button name still comes from the `title` prop, so pass both.                                                                            |

<!-- @generated docs-api:vue/ghost-code-block end -->

### GhostCodeLines

<!-- @generated docs-api:vue/ghost-code-lines begin -->

<!-- Source: packages/vue/manifests/ghost-code-lines.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop               | Type                | Default | Description                                                                                                                                            |
| ------------------ | ------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `highlightedLines` | `readonly number[]` | `"[]"`  | Lines to highlight, by the number that is shown: with `startLine` 40, the first line is 40. Order, repeats and numbers outside the code do not matter. |
| `numbers`          | `boolean`           | `true`  | Shows the numbers. `false` keeps only the highlights.                                                                                                  |
| `startLine`        | `number`            | `1`     | Number of the first line. A whole number of 0 or more; any other value warns in development and counts from 1.                                         |

| Slot   | Slot props            | Description                                                                                                                                       |
| ------ | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `line` | `line: GhostCodeLine` | Replaces the text of one line, for highlighted tokens. Phrasing content with the same characters as `line.text`, without a line break or `<pre>`. |

<!-- @generated docs-api:vue/ghost-code-lines end -->

### Messages {#messages}

`messages` is merged over these defaults. It is read at render and when a
write settles, so a reactive object updates later output.

| Message       | Default                                                                                         |
| ------------- | ----------------------------------------------------------------------------------------------- |
| `copy`        | `'Copy'`                                                                                        |
| `copied`      | `'Copied'`                                                                                      |
| `failed`      | `'Copy failed. The code is now selected; copy it with Ctrl+C, ⌘C, or your device's Copy menu.'` |
| `copyLabel`   | `title ? 'Copy ' + title : 'Copy code'`                                                         |
| `regionLabel` | `language ? language + ' code' : 'Code'`                                                        |
| `expand`      | `'Show all ' + lineCount + ' lines'`                                                            |
| `collapse`    | `'Show fewer lines'`                                                                            |
| `highlighted` | `'Highlighted'`                                                                                 |

### Template ref {#template-ref}

| Member    | Description                                                       |
| --------- | ----------------------------------------------------------------- |
| `element` | The root element; `null` before mount and after unmount.          |
| `copy()`  | Runs the same copy as the button, including the failure fallback. |

## Advanced: headless composition {#advanced-headless-composition}

For teams that bring their own design system: the headless `GhostCodeBlock`
from `@ghostvue/vue` renders the same markup. Without a theme it already
scrolls the viewport sideways, clips the fold and shows the failure text; your
CSS targets the hooks above.

<GhostExample id="code-block/headless" />

The parts render inside the component, so a `<style scoped>` block reaches
them through `:deep()` from the root, which carries your scope attribute.

### Custom markup {#use-ghost-code-block}

`useGhostCodeBlock(options)` takes the component props as refs or getters,
plus `onUpdateExpanded` and `onCopySettled`, and returns everything the
component renders. Bind the template refs and spread the prop bags on your own
elements to keep identical behavior.

| Member                                                                                                                                       | Description                                                                       |
| -------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `lineCount`, `foldActive`, `expanded`                                                                                                        | Fold state.                                                                       |
| `clipboardState`, `announcement`                                                                                                             | Clipboard state and the live region content.                                      |
| `viewportOverflow`                                                                                                                           | `none`, `horizontal`, `vertical` or `both`, measured after mount.                 |
| `messages`                                                                                                                                   | The defaults merged with the `messages` option.                                   |
| `copy()`, `toggle()`                                                                                                                         | The Copy action with its fallback, and the fold toggle.                           |
| `rootRef`, `titleRef`, `viewportRef`, `codeRef`, `foldToggleRef`                                                                             | Template refs. The region name uses `titleRef` to know whether a title renders.   |
| `rootProps`, `headerProps`, `titleProps`, `languageProps`, `copyButtonProps`, `statusProps`, `viewportProps`, `codeProps`, `foldToggleProps` | Prop bags with ids, ARIA attributes, `data-*` hooks, inline styles and listeners. |

With your own elements, the accessibility contract above is yours: render the
status region from the start with its text in a child keyed by
`announcement.key`, keep Copy a native button, and keep the fold toggle after
the viewport.

## Known limitations {#known-limitations}

- Find in page cannot reveal matches on clipped lines until the sample is
  expanded.
- How an embedded webview shows the fallback selection (handles, Copy menu)
  varies; it is part of the manual checks required before the component can
  become `stable`.
- No diff markers or file tabs. Use [`GhostDiff`](./diff.md) for changes, and
  compose `GhostTabs` around several blocks for tabs, as in
  [Switch between files](#files).
- A custom block built with `useGhostCodeBlock` cannot hold `GhostCodeLines`.

## See also

- [`GhostScrollArea`](./scroll-area.md): the same tab-stop rule for other
  scrolling regions.
- [`GhostVisuallyHidden`](./visually-hidden.md): for the clipboard helper's
  live region.
- [Specification](/specs/code-block)
