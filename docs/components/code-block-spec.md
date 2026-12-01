---
schemaVersion: 1.0.0
component: GhostCodeBlock
components:
  - GhostCodeBlock
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: proposed
manifests: []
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

# GhostCodeBlock, clipboard helper, and prose styles specification

> [!IMPORTANT]
> **Status:** Proposed for `0.4.0`. This specification covers three related
> pieces for documentation-style sites, which ship as two builds:
>
> 1. `useGhostClipboard` and `writeClipboardText`, a copy-to-clipboard helper
>    with a status announcement and a defined failure path
>    ([Clipboard helper](#clipboard-helper)).
> 2. `GhostCodeBlock`, a headless code block shell around consumer-highlighted
>    markup, with a header, a copy action, horizontal scroll, and an optional
>    fold ([Code block](#public-api)).
> 3. `.ghost-prose`, a themed style scope for long-form content: headings,
>    lists, inline code, tables, and the rest of an article
>    ([Prose styles](#prose-styles)).
>
> The design decisions D1–D12 are listed under
> [Design decisions](#design-decisions) and folded into the sections below.

## Purpose and user problems

App builders who write documentation sites, changelogs, and help centers on
GhostVue hand-assemble every code sample today: a `GhostCard`, a file name in a
`GhostBadge`, a `<pre>` inside a horizontal `GhostScrollArea`, a
`GhostCollapsible` fold, and a copy button that raises a toast. There is no
clipboard primitive, so each app writes its own `navigator.clipboard` wrapper
and usually forgets the failure path (insecure origins, denied permission,
embedded frames). There is no style scope for article content, so each page
carries its own CSS for headings, lists, inline `code`, and tables.

The GhostVue docs site solves the same problems locally. Its markdown fences
and example source strips share one clipboard helper, a constant button name,
a polite `role="status"` region, an out-of-order guard for overlapping writes,
and a select-the-code fallback when the write fails. None of it is exported.

This specification makes those solutions public:

- A consumer copies text with one call and gets a state they can render, a
  status message for assistive technology, and a failure they can recover
  from.
- A consumer renders a code sample from markup their own highlighter produced
  (Shiki, Prism, highlight.js, or none), with a header, a copy action, a
  horizontally scrolling body, and an optional fold for long samples, without
  GhostVue bundling a highlighter.
- A consumer adds one class to an article and gets themed typography that
  follows color mode and density.

## Non-goals

- **Syntax highlighting.** GhostVue does not bundle, wrap, or pick a
  highlighter, and adds no runtime dependency
  ([dependency policy](../standards/dependencies.md)). `GhostCodeBlock` renders
  whatever markup the consumer puts in its default slot. It never calls
  `v-html`; a consumer who renders highlighter HTML makes that trust decision
  in their own template ([D3](#design-decisions)).
- **Highlighter themes.** Token colors come from the consumer's highlighter
  (inline styles or classes). The recipe paints the surface, border, header,
  and default text color only. The documentation shows a dual-theme Shiki
  setup that follows `data-ghost-mode`, as an example, not a contract.
- **Line numbers, line highlighting, diff markers, and word wrap.** Each
  depends on per-line markup that differs between highlighters. The stable
  hooks let a consumer add them with CSS; the documentation shows a line-number
  counter for Shiki's `.line` spans. A later spec can add them.
- **Tabs between several files or languages.** Compose `GhostTabs` around
  several code blocks.
- **Editing.** A code block is read-only. Code editors are out of scope.
- **A rich-text editor or a markdown renderer.** Prose styles apply to HTML
  the consumer already has.
- **Print styles.** Tracked separately as app-builder feedback item G15.
- **A copy-on-select or copy-anything directive.** The helper is a
  composable; a consumer binds it to any control.
- **A `document.execCommand('copy')` fallback** ([D2](#design-decisions)).
- **Prose size variants** (`sm` / `lg`). Density already tightens or loosens
  rhythm. A size modifier can be added later without breaking the scope.
- **Changing the docs site's markdown fences to `GhostCodeBlock`.** VitePress
  owns that markup; see [Docs site adoption](#docs-site-adoption).

## Public API

### Exports

From `@ghostvue/vue`:

- `GhostCodeBlock` (headless component)
- `useGhostCodeBlock` (composable behind the component, for fully custom
  markup)
- `useGhostClipboard` (clipboard state, announcement, and failure handling)
- `writeClipboardText` (stateless write; resolves a boolean, never throws)
- Types: `GhostCodeBlockProps`, `GhostCodeBlockEmits`,
  `GhostCodeBlockSlots`, `GhostCodeBlockExposed`, `GhostCodeBlockMessages`,
  `GhostCodeBlockCopyEvent`, `UseGhostCodeBlockOptions`,
  `UseGhostCodeBlockReturn`, `GhostClipboardState`,
  `GhostClipboardMessages`, `GhostClipboardAnnouncement`,
  `UseGhostClipboardOptions`, `UseGhostClipboardReturn`

From `@ghostvue/themes`:

- `GhostCodeBlock` (themed wrapper, same props, events, slots, and exposed
  members as the headless component)
- `recipes/code-block.css` and `recipes/prose.css` (both also in
  `default.css`)
- The `.ghost-prose` and `.ghost-not-prose` classes
  ([Prose styles](#prose-styles))
- The semantic token `--ghost-type-family-mono` ([D10](#design-decisions))

### Clipboard helper {#clipboard-helper}

#### `writeClipboardText(text)`

```ts
function writeClipboardText(text: string): Promise<boolean>
```

Writes `text` with `navigator.clipboard.writeText`. Resolves `true` when the
write succeeds. Resolves `false`, and never rejects or throws, when:

- it runs outside a browser (no `navigator`, as during SSR);
- the Clipboard API is missing (insecure origins hide `navigator.clipboard`;
  some embedded webviews omit it);
- the write is rejected: permission denied, the document is not focused, or a
  cross-origin frame lacks the `clipboard-write` permission policy.

It has no state, timers, or Vue dependency, so non-component code (the docs
site's markdown fence enhancer) can call it. An empty string is written as an
empty string.

#### `useGhostClipboard(options?)`

```ts
type GhostClipboardState = 'idle' | 'copied' | 'failed'

interface GhostClipboardMessages {
  /** Announced after a successful write. */
  copied: string
  /** Announced after a failed write. */
  failed: string
}

interface GhostClipboardAnnouncement {
  /** Changes on every announcement, so equal consecutive texts re-announce. */
  key: number
  text: string
}

interface UseGhostClipboardOptions {
  /**
   * How long `copied` lasts before `state` returns to `idle`, in ms.
   * Default 2000. `0`, a negative number, or a non-finite number keeps
   * `copied` until the next `copy()` or `reset()`.
   */
  copiedDuration?: MaybeRefOrGetter<number>
  /** Overrides for the announced texts. Read when each write settles. */
  messages?: MaybeRefOrGetter<Partial<GhostClipboardMessages> | undefined>
}

interface UseGhostClipboardReturn {
  state: Readonly<Ref<GhostClipboardState>>
  announcement: Readonly<Ref<GhostClipboardAnnouncement>>
  /** Spread on the element that renders `announcement.text`. */
  liveRegionProps: ComputedRef<{
    role: 'status'
    'aria-live': 'polite'
    'aria-atomic': 'true'
  }>
  /** Writes `text`; resolves the write result. Never rejects. */
  copy: (text: string) => Promise<boolean>
  /** Returns to `idle`, clears the timer and the announcement text. */
  reset: () => void
}
```

Default messages: `copied` is `'Copied'`; `failed` is `'Copy failed.'`. The
code block passes a longer failure message that tells the reader the code is
selected ([Copy action](#copy-action)); a bare helper cannot promise a
selection, so its default does not.

Contract:

1. `copy(text)` first sets `state` to `idle` and empties `announcement.text`,
   then calls `writeClipboardText(text)`.
2. When the write settles, and only if this call is still the latest `copy()`
   and the scope is not disposed:
   - success sets `state` to `copied`, announces `messages.copied`, and starts
     the `copiedDuration` timer. When the timer fires, `state` returns to
     `idle` and `announcement.text` empties (emptying is silent).
   - failure sets `state` to `failed` and announces `messages.failed`.
     `failed` stays until the next `copy()` or `reset()`, so the failure text
     stays readable.
3. A call that is no longer the latest still resolves its own boolean, but it
   changes no state and announces nothing. A permission prompt can hold one
   write back; an older write that settles late must not replace a newer
   result ([D4](#design-decisions)).
4. Each announcement increments `announcement.key`. A consumer renders the
   text in a keyed child of the live region (`<span :key="announcement.key">`)
   so that two equal texts in a row are announced twice. This is the
   `useGhostFileUpload` announcer pattern.
5. On scope disposal the timer is cleared and pending writes are ignored when
   they settle.
6. The composable works in any effect scope. It does not require a component
   instance, and it touches no browser API until `copy()` runs.

The helper does not render, select text, or show a toast. Those belong to the
caller. `GhostCodeBlock` uses it and adds the selection fallback.

### Props and configuration

`GhostCodeBlock` props (headless and themed are identical):

| Prop              | Type                              | Default     | Contract                                                                                                                                                                    |
| ----------------- | --------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `code`            | `string`                          | required    | The raw source text. It is what Copy writes (unless `copyText` is set), what the line count is taken from, and what renders as escaped text when the default slot is empty. |
| `copyText`        | `string \| undefined`             | `undefined` | Text Copy writes instead of `code`, for example a shell sample without its `$` prompts. The selection fallback still selects the rendered code.                             |
| `title`           | `string \| undefined`             | `undefined` | Header title, usually a file name. It also names the code region and the copy button ([Semantics](#semantics-and-relationships)).                                           |
| `language`        | `string \| undefined`             | `undefined` | Language label rendered in the header (for example `ts`). Also set as `data-language` on the root. The component does not interpret it.                                     |
| `copyable`        | `boolean`                         | `true`      | Renders the copy button and its status region. `false` removes both.                                                                                                        |
| `foldLines`       | `number \| undefined`             | `undefined` | Enables the fold when the sample has more lines than this. Must be a positive integer; any other value logs a development warning and disables the fold.                    |
| `expanded`        | `boolean \| undefined`            | `undefined` | Controlled fold state (`v-model:expanded`). Ignored, with no warning, when the fold is not active.                                                                          |
| `defaultExpanded` | `boolean`                         | `false`     | Initial fold state in uncontrolled mode.                                                                                                                                    |
| `copiedDuration`  | `number`                          | `2000`      | Passed to `useGhostClipboard`.                                                                                                                                              |
| `messages`        | `Partial<GhostCodeBlockMessages>` | `{}`        | Text overrides, merged over the defaults below. Read at render and when a write settles, so a reactive object updates later output.                                         |

```ts
interface GhostCodeBlockMessages {
  /** Visible copy button text while idle or after a failure. */
  copy: string
  /** Visible copy button text and announcement after a successful copy. */
  copied: string
  /** Announcement after a failed copy. */
  failed: string
  /** Accessible name of the copy button. */
  copyLabel: (title: string | undefined) => string
  /** Accessible name of the code region when there is no title. */
  regionLabel: string
  /** Fold toggle text while collapsed. */
  expand: (lineCount: number) => string
  /** Fold toggle text while expanded. */
  collapse: string
}
```

| Message       | Default                                                               |
| ------------- | --------------------------------------------------------------------- |
| `copy`        | `'Copy'`                                                              |
| `copied`      | `'Copied'`                                                            |
| `failed`      | `'Copy failed. The code is selected; press Ctrl+C or ⌘C to copy it.'` |
| `copyLabel`   | `title ? \`Copy ${title}\` : 'Copy code'`                             |
| `regionLabel` | `'Code'`                                                              |
| `expand`      | `` `Show all ${lineCount} lines` ``                                   |
| `collapse`    | `'Show fewer lines'`                                                  |

Every visible default starts with the word its accessible name starts with, so
voice control users can say "click Copy" (label in name).

**Line count.** `code` split on `\n`, ignoring one trailing newline. `\r\n`
counts as one break. The count is computed from `code`, not from the slot
markup, so the consumer must render the same lines they pass in `code`.

**Fold active.** The fold is active when `foldLines` is a positive integer and
the line count is greater than `foldLines`. A sample that fits renders no fold
toggle and no fold hooks, even when `foldLines` is set.

Native attributes and listeners fall through to the root element. The
component owns `data-part`, `data-language`, and `data-fold` on the root.

### v-model contracts

`expanded` follows `useControllableState`, as `GhostCollapsible`'s `open`
does:

- With `expanded` omitted, internal state starts at `defaultExpanded` and the
  toggle updates it, still emitting `update:expanded`.
- With `expanded` bound, the toggle emits `update:expanded` and the consumer
  owns the update.
- `defaultExpanded` is read once at setup.
- When `code` changes so that the fold becomes inactive, the toggle unmounts;
  the stored state is kept and applies again if the fold becomes active.

### Events, callbacks, slots, and exposed methods

Events:

| Event             | Payload                            | Timing                                                                                           |
| ----------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------ |
| `update:expanded` | `[expanded: boolean]`              | On fold toggle activation.                                                                       |
| `copy`            | `[event: GhostCodeBlockCopyEvent]` | After a write settles, only for the latest request (the rule in the clipboard contract, item 3). |

```ts
interface GhostCodeBlockCopyEvent {
  /** The text that was written (`copyText ?? code` at activation time). */
  text: string
  ok: boolean
}
```

The `copy` event lets an app add its own feedback (a toast, analytics). The
component already announces the result, so a toast is optional.

Slots:

| Slot      | Slot props                                                     | Renders inside                     | Contract                                                                                                                                                                         |
| --------- | -------------------------------------------------------------- | ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `default` | none                                                           | `<code data-part="code">`          | The highlighted markup. Without it, `code` renders as escaped text.                                                                                                              |
| `title`   | none                                                           | `[data-part="title"]`              | Replaces the title text, for example a file icon plus name. When used without the `title` prop, the region and copy button fall back to the untitled names.                      |
| `actions` | `{ copy: () => Promise<boolean>, state: GhostClipboardState }` | the header, before the copy button | Extra header controls (an "Open in playground" link). Consumers own their names.                                                                                                 |
| `copy`    | `{ state: GhostClipboardState }`                               | `<button data-part="copy">`        | Replaces the copy button's visible content, for example an icon. The button keeps its `aria-label`, so icon-only content stays named ([ADR 0013](../adr/0013-icon-strategy.md)). |

Exposed (template ref):

```ts
interface GhostCodeBlockExposed {
  element: HTMLElement | null
  /** Runs the same copy as the button, including the failure fallback. */
  copy: () => Promise<boolean>
}
```

### `useGhostCodeBlock` {#use-ghost-code-block}

```ts
function useGhostCodeBlock(
  options: UseGhostCodeBlockOptions,
): UseGhostCodeBlockReturn
```

`UseGhostCodeBlockOptions` takes the component props as `MaybeRefOrGetter`
values, plus `onUpdateExpanded` and `onCopy` callbacks. The return value holds
everything the component renders, so a consumer can build their own markup
with identical behavior:

- state: `lineCount`, `foldActive`, `expanded`, `clipboardState`,
  `announcement`
- actions: `copy()`, `toggle()`
- template refs: `rootRef`, `viewportRef`, `codeRef`, `foldToggleRef`
- prop bags to spread: `rootProps`, `headerProps`, `titleProps`,
  `languageProps`, `copyButtonProps`, `statusProps`, `viewportProps`,
  `codeProps`, `foldToggleProps`

Each prop bag carries the ids, ARIA attributes, `data-*` hooks, inline styles,
and listeners listed under [Rendering and customization](#rendering-and-customization).
The component is a thin template over this composable, as with the other
`useGhost*` composables.

## State model

Three independent pieces of state:

| State             | Values                     | Owner                                          |
| ----------------- | -------------------------- | ---------------------------------------------- |
| Clipboard         | `idle`, `copied`, `failed` | Internal (`useGhostClipboard`), read via slots |
| Fold              | `collapsed`, `expanded`    | Controlled or uncontrolled (`expanded`)        |
| Viewport overflow | `none`, `horizontal`       | Measured after mount (`useGhostScrollArea`)    |

Clipboard transitions: `idle → idle` (a new `copy()` resets first) `→ copied →
idle` (timer) or `→ failed`. `copied` or `failed` `→ idle` on the next
`copy()` or `reset()`.

Fold transitions: `collapsed ↔ expanded` on the toggle or a controlled prop
change. A collapsed fold clips the code visually ([Fold](#fold)); it does not
remove lines from the DOM.

### Loading, empty, disabled, read-only, and error states

- **Empty code.** `code === ''` renders an empty `<pre>`. The line count is 0,
  so the fold is inactive. Copy stays enabled and writes an empty string; an
  app that does not want that sets `copyable` to `false`.
- **Copy failed.** See [Copy action](#copy-action). The failure is not an
  error state of the component; nothing else changes.
- **Disabled and read-only.** Not applicable. A code block is always
  read-only. There is no `disabled` prop; `copyable` removes the action
  instead of disabling it, so no dead control stays in the tab order.
- **Loading.** Not applicable. A consumer that highlights asynchronously
  renders the plain `code` (empty default slot) first and fills the slot when
  the highlighter resolves. Line count and copy work from `code` the whole
  time, so nothing jumps except token colors.

### Async behavior

The only async work is the clipboard write. Races, staleness, and disposal
follow the clipboard contract (items 2, 3, 5). The selection fallback runs
only for the latest failed write and only while the component is mounted.

## Consumer data

- `code`, `copyText`, `title`, and `language` are strings read on render. They
  are never mutated or retained beyond the current render.
- The default slot is consumer markup. The component never parses, sanitizes,
  or rewrites it. When the consumer renders highlighter output with `v-html`,
  they are responsible for that HTML being safe; highlighters escape the
  source they tokenize, and the documentation says so next to the example.
- The component does not read the DOM to decide what to copy. Copy writes the
  string props, so ignored markup (diff removal lines, prompts the slot
  renders with `user-select: none`) never leaks into the clipboard by
  accident ([D5](#design-decisions)).

## Accessibility contract

### Semantics and relationships

Rendered structure (headless, all parts present):

```html
<div data-part="root" data-language="ts" data-fold="collapsed">
  <div data-part="header">
    <span data-part="title" id="t">app.ts</span>
    <span data-part="language">ts</span>
    <!-- actions slot -->
    <button
      type="button"
      data-part="copy"
      data-state="idle"
      aria-label="Copy app.ts"
    >
      Copy
    </button>
    <span data-part="status" role="status" aria-live="polite" aria-atomic="true"
      ><!-- keyed text --></span
    >
  </div>
  <pre
    data-part="viewport"
    id="v"
    aria-labelledby="t"
    data-overflow="horizontal"
    tabindex="0"
    role="region"
  ><code
       data-part="code" data-state="collapsed"
       style="--ghost-code-block-fold-lines: 12; …">…</code></pre>
  <button
    type="button"
    data-part="fold-toggle"
    data-state="collapsed"
    aria-expanded="false"
    aria-controls="v"
  >
    Show all 42 lines
  </button>
</div>
```

- **Root** is a `<div>` with no role. A code block is content, not a
  landmark; a `<figure>` would compute an accessible name from header controls
  ([D6](#design-decisions)).
- **Header** renders when any of `title`, the `title` slot, `language`, the
  `actions` slot, or `copyable` applies. It has no role.
- **Title** is plain text. A consumer who wants it to be a heading puts a
  heading in the `title` slot.
- **Language** label is plain text. It is `aria-hidden="true"` when a title is
  present, so the header does not read "app.ts ts".
- **Viewport** is the `<pre>`, and it is the horizontal scroll container. It
  follows the [`GhostScrollArea` tab-stop rule](./scroll-area-spec.md): it gets
  `tabindex="0"` only after mount, only while its content overflows
  horizontally, and only when it holds no tabbable descendants. While it is a
  tab stop it has `role="region"` and a name: `aria-labelledby` the title
  element when a title is rendered, otherwise `aria-label` from
  `messages.regionLabel`. When it is not a tab stop it has no role and no
  name, so screen readers do not announce an empty region around short
  samples.
- **Code** is a `<code>` element inside the `<pre>`. The slot markup inside it
  is left as is.
- **Copy button** is a native `<button type="button">`. Its accessible name is
  `messages.copyLabel(title)` and never changes with state
  ([D7](#design-decisions)). It carries `data-state`; it does not use
  `aria-pressed`, because copy is an action, not a toggle.
- **Status region** is a visually hidden `role="status"` element rendered in
  the server markup, so it exists before its first message (screen readers
  ignore live regions inserted at the same moment as their text). The themed
  recipe and the headless default both hide it visually with the
  `GhostVisuallyHidden` technique.
- **Fold toggle** is a native `<button type="button">` after the viewport,
  with `aria-expanded` and `aria-controls` pointing at the viewport. Its text
  says what activating it does (`Show all 42 lines` / `Show fewer lines`).

### Keyboard interaction

No custom key handlers. Native behavior only:

| Key                      | Target      | Behavior                                                                           |
| ------------------------ | ----------- | ---------------------------------------------------------------------------------- |
| `Tab` / `Shift+Tab`      | whole block | Header actions, copy button, viewport (when a tab stop), fold toggle.              |
| `Enter`, `Space`         | copy button | Copies.                                                                            |
| `Enter`, `Space`         | fold toggle | Toggles the fold.                                                                  |
| Arrow keys, `Home`/`End` | viewport    | Native scrolling of the focused `<pre>`.                                           |
| `Ctrl+C` / `⌘C`          | anywhere    | Native copy of the current selection, which is how the failure fallback completes. |

### Focus behavior

- Copying never moves focus. The status region announces the result.
- On failure the component selects the contents of `<code>` with the
  Selection API. Focus stays on the copy button. Browsers copy the document
  selection on `Ctrl+C` / `⌘C` while a button has focus, so the reader can
  complete the copy without moving.
- Toggling the fold keeps focus on the toggle. After collapsing, if the toggle
  has moved out of the viewport, it is scrolled back into view with
  `scrollIntoView({ block: 'nearest' })`, so a keyboard user does not lose
  their place under a long sample.
- Visible focus uses the theme focus ring on the copy button, the fold
  toggle, and the viewport (when it is a tab stop).

### Assistive technology expectations

- Success: "Copied" is announced politely. The button name stays "Copy
  app.ts".
- Failure: the full failure message is announced and the code is selected.
- Copying the same sample twice announces "Copied" twice (keyed announcement).
- The fold toggle reads as "Show all 42 lines, button, collapsed".
- A collapsed fold clips the code visually only. Screen readers and
  find-in-page reach every line, and the selection fallback copies every
  line. This is intentional: the fold is a reading aid for sighted users, not
  a content boundary ([D8](#design-decisions)).
- Forced colors: the copy button and fold toggle keep a visible border
  (`ButtonText`); the fold fade is removed so clipped text ends at a hard
  edge.

## Rendering and customization

Layers, from simplest to most custom:

1. Themed `GhostCodeBlock` from `@ghostvue/themes` with `code`, `title`, and a
   highlighted default slot.
2. Messages and slots: `messages` for wording, `title` and `copy` slots for
   icons, `actions` for extra controls.
3. Headless `GhostCodeBlock` with the consumer's own CSS on the hooks below.
4. `useGhostCodeBlock` with fully custom markup.
5. `useGhostClipboard` alone for copy buttons that are not code blocks.

Stable styling hooks (recorded in the manifest's `styling` block):

| Hook                                                      | Values                                                                                     |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `data-part`                                               | `root`, `header`, `title`, `language`, `copy`, `status`, `viewport`, `code`, `fold-toggle` |
| root `data-language`                                      | the `language` prop, when set                                                              |
| root `data-fold`                                          | `collapsed`, `expanded`; absent when the fold is inactive                                  |
| copy `data-state`                                         | `idle`, `copied`, `failed`                                                                 |
| code and fold toggle `data-state`                         | `collapsed`, `expanded`; absent on code when the fold is inactive                          |
| viewport `data-overflow`                                  | `none`, `horizontal` (from `GhostScrollArea`)                                              |
| `--ghost-code-block-fold-lines` (custom property on code) | the `foldLines` value while collapsed                                                      |

Internal wrapper nesting and class names are not part of the contract.

### Fold {#fold}

While collapsed, the headless component sets these inline styles on
`<code data-part="code">`:

```css
display: block;
max-block-size: calc(var(--ghost-code-block-fold-lines) * 1lh);
overflow-y: clip;
```

`overflow-y: clip` clips vertically without making `<code>` a scroll
container, so the `<pre>` keeps scrolling horizontally and the collapsed
sample shows exactly `foldLines` lines in its own line height. The clip is
part of headless behavior, so an unthemed block still folds. Expanded, the
inline styles are removed. The themed recipe adds a fade over the last line
while collapsed, under `prefers-reduced-transparency: no-preference` and not
in forced colors.

### Copy action {#copy-action}

Activating the copy button (or calling the exposed `copy()`):

1. calls `useGhostClipboard().copy(copyText ?? code)`;
2. on success, sets the button's `data-state="copied"`, shows
   `messages.copied` as visible text (unless the `copy` slot is used), and
   announces `messages.copied`;
3. on failure, sets `data-state="failed"`, announces `messages.failed`, and
   selects the rendered contents of `<code>` (this is the rendered code, not
   `copyText`);
4. emits `copy` with `{ text, ok }`.

The button stays enabled while a write is pending. A second activation
supersedes the first ([D4](#design-decisions)).

### Themed recipe

`recipes/code-block.css`, in the zero-specificity `ghostvue-theme` layer:

- Surface `--ghost-surface-subtle-bg`, text `--ghost-text-default`, border
  `--ghost-border-hairline-width` `--ghost-border-default`, radius
  `--ghost-radius-md`.
- Code text `--ghost-type-family-mono` at `--ghost-type-size-sm` with
  `--ghost-type-line-normal`; `tab-size: 2`.
- Header: muted text (`--ghost-text-muted`), `--ghost-type-size-sm`, a hairline
  separator, inset from `--ghost-space-inset-*` so density applies.
- Copy button and fold toggle: quiet text buttons sized from
  `--ghost-control-size-sm-*` tokens (with the coarse-pointer floor), focus
  ring from `--ghost-focus-ring-*`. No default icon; the visible text is the
  label ([ADR 0013](../adr/0013-icon-strategy.md)).
- Viewport padding from `--ghost-space-inset-md`; scrollbar clearance per the
  `GhostScrollArea` recipe.
- Collapsed fade from `--ghost-surface-subtle-bg` to transparent.
- Both color modes come from tokens; the recipe never branches on mode.

The themed wrapper uses the `ghost-themed-scope` strategy documented in
[themed wrapper roots](../architecture/styling.md#themed-wrapper-roots), and
the build updates that table.

## Prose styles {#prose-styles}

### Scope

`.ghost-prose` is a class that styles the long-form HTML inside it. It ships in
`@ghostvue/themes` as `recipes/prose.css` and in `default.css`. There is no
component and no `@ghostvue/vue` export: prose is pure styling of the
consumer's own elements ([D9](#design-decisions)).

```html
<article class="ghost-prose">
  <h1>Release notes</h1>
  <p>Install with <code>pnpm add @ghostvue/vue</code>.</p>
</article>
```

Scoping rules:

- Every selector sits in `@layer ghostvue-theme` and inside `:where()`, so it
  has zero specificity and any consumer rule wins.
- The scope is `@scope (.ghost-prose) to (.ghost-not-prose, [data-part])`.
  Styling stops at any element with `.ghost-not-prose` and at any GhostVue
  component part, so a `GhostCodeBlock`, `GhostTable`, `GhostLink`, or
  `GhostKbd` inside an article keeps its own recipe instead of picking up
  prose rules. The same `@scope` mechanism already scopes color modes in the
  generated token sheet.
- To restore prose inside a component part (for example markdown inside
  `GhostCollapsibleContent`), put `.ghost-prose` on an element inside that
  part. Scopes nest.
- The scope sets no `max-inline-size`. Line length is the app's layout
  decision; the documentation shows `max-inline-size: 70ch` as a recipe.

### Covered elements

| Elements                                                                             | Treatment                                                                                                                                                                                                                                                                                                                                                      |
| ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Scope root                                                                           | `--ghost-type-family-sans`, `--ghost-type-size-md`, `--ghost-type-line-normal`, `--ghost-text-default`. First child has no block-start margin; last child has no block-end margin.                                                                                                                                                                             |
| `h1`–`h6`                                                                            | Sizes `3xl`, `2xl`, `xl`, `lg`, `md`, `md`; `h1`–`h3` semibold with tight letter spacing and tight line height; `h4`–`h6` semibold at normal spacing. Block-start margin larger than block-end, so a heading binds to the text after it. `scroll-margin-block-start` reads a documented custom property so sticky headers do not cover anchored headings.      |
| `p`, `ul`, `ol`, `dl`, `blockquote`, `pre`, `table`, `figure`, `hr`                  | Vertical rhythm from `--ghost-space-stack-*`. Adjacent flow content is separated by `--ghost-space-stack-md`.                                                                                                                                                                                                                                                  |
| `ul`, `ol`, `li`, `li::marker`                                                       | Logical-property indentation; nested lists tighten their spacing; markers in `--ghost-text-muted`; `ol` keeps native numbering and `start` / `reversed`. Task-list checkboxes (`li > input[type=checkbox]`) align with the first line.                                                                                                                         |
| `dl`, `dt`, `dd`                                                                     | `dt` semibold; `dd` indented by a logical inset.                                                                                                                                                                                                                                                                                                               |
| `a`                                                                                  | `--ghost-text-primary`, underlined with an offset, focus ring from `--ghost-focus-ring-*`. Visited links are not restyled.                                                                                                                                                                                                                                     |
| `strong`, `b`, `em`, `i`, `small`, `mark`, `abbr[title]`, `sub`, `sup`, `del`, `ins` | Token weights and colors only; `mark` uses a warning-tinted surface token; `abbr[title]` keeps a dotted underline.                                                                                                                                                                                                                                             |
| Inline `code` (not inside `pre`)                                                     | `--ghost-type-family-mono` at `0.875em`, `--ghost-surface-muted-bg`, `--ghost-radius-sm`, small inline padding, `overflow-wrap: anywhere` so long identifiers do not overflow narrow screens.                                                                                                                                                                  |
| `kbd`                                                                                | Matches the themed `GhostKbd` look at `sm` size, for markdown output that cannot render the component.                                                                                                                                                                                                                                                         |
| Bare `pre` (and `pre > code`)                                                        | The same surface, border, radius, padding, and mono type as the code block recipe, with `overflow-x: auto`. No header, copy, or fold. A `GhostCodeBlock` inside prose is excluded by the `[data-part]` limit and keeps its own recipe.                                                                                                                         |
| `blockquote`                                                                         | Inline-start border in `--ghost-border-strong`, `--ghost-text-muted`, no quotation marks added.                                                                                                                                                                                                                                                                |
| `hr`                                                                                 | Hairline in `--ghost-border-default` with stack spacing.                                                                                                                                                                                                                                                                                                       |
| `table`, `thead`, `tbody`, `tfoot`, `tr`, `th`, `td`, `caption`                      | Full width of the content box, collapsed borders, row hairlines in `--ghost-border-default`, `th` semibold with `text-align: start`, cell padding from `--ghost-space-inset-sm`, numeric columns not guessed, `caption` muted and at the block start. A wide table scrolls only if the consumer wraps it; the documentation shows a `GhostScrollArea` wrapper. |
| `img`, `video`, `svg`, `figure`, `figcaption`                                        | Media capped at `max-inline-size: 100%` with `block-size: auto`; `figcaption` muted at `--ghost-type-size-sm`.                                                                                                                                                                                                                                                 |

### Density and color modes

- All spacing reads `--ghost-space-stack-*` and `--ghost-space-inset-*`, so
  `data-ghost-density` on the article or any ancestor tightens or loosens the
  rhythm with no prose-specific switch.
- Body and heading sizes read `--ghost-type-size-*` and do not change with
  density, matching how density treats text elsewhere.
- Colors read semantic tokens only, so `data-ghost-mode`, the system color
  scheme, and every theme from `defineTheme` apply without mode branches.
- Forced colors: the token mapping already yields distinct system colors for
  text, links, and borders. No forced-colors block is added; inline code keeps
  its mono family as the distinguishing cue.
- Right to left: every inset, indent, and border uses logical properties.

### Token addition {#token-addition}

`--ghost-type-family-mono` is a new semantic token (DTCG `type.family.mono`),
default `ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono",
monospace`. The code block recipe, prose inline code, bare `pre`, and prose
`kbd` read it. `defineTheme`'s `fontFamily` does not set it, because a theme
that changes its text face rarely wants to change its code face; a consumer
overrides the token on the palette host. The token reference and
`define-theme` docs list it. Whichever build lands first adds the token; the
other build rebases on it.

## Environment behavior

### SSR and hydration

- Server markup is complete and deterministic: header, title, language, copy
  button with its idle text and name, an empty status region, `<pre>`,
  `<code>` with the slot or escaped `code`, and the fold toggle with its
  collapsed styles when the fold is active and `expanded` resolves to
  `false`. Ids come from `useGhostId`, so they match on hydration.
- The viewport renders without `tabindex` or `role` on the server and gets
  them after mount if it overflows, exactly as `GhostScrollArea` does. No
  hydration mismatch, because those attributes are added after hydration.
- The copy button renders on the server even though the clipboard is
  unknown there, and stays visible on insecure origins. Hiding it after
  hydration would shift layout and remove the selection fallback, which is
  still useful ([D2](#design-decisions)).
- `useGhostClipboard` and `writeClipboardText` touch no browser API at setup.
- Prose is CSS only. It renders identically on the server.

### Mobile and touch

- The viewport scrolls horizontally with touch; the page does not.
- Copy and fold buttons meet the coarse-pointer minimum target through the
  `--ghost-control-size-sm-*` tokens and the `@media (pointer: coarse)` floor.
- Long inline code in prose wraps with `overflow-wrap: anywhere`, so a phone
  never scrolls the page sideways for an identifier.
- iOS Safari and Android Chrome support `navigator.clipboard.writeText` from a
  tap on a secure origin. In an embedded webview without the API, the
  selection fallback shows the native selection handles, and the reader
  copies from the system menu.

## Performance

- Expected scale: samples up to a few thousand lines, tens of blocks per page.
- Line count is one pass over `code`, recomputed only when `code` changes.
- The component does not observe or walk the slot's DOM. Overflow measurement
  is `GhostScrollArea`'s one `ResizeObserver` on the viewport.
- No highlighter, no worker, no virtualization. A consumer with very large
  samples folds them, or highlights only on demand.
- Prose adds one stylesheet of zero-specificity rules and no JavaScript.
- Bundle size: the build adds `GhostCodeBlock` to the bundle size budgets in
  `scripts/bundle-size-budgets.json`.

## Composition

- `useGhostScrollArea` owns the viewport's overflow measurement, tab stop, and
  region semantics. The code block does not reimplement them.
- `useControllableState` owns `expanded`.
- `useGhostId` owns ids.
- `useGhostClipboard` is used by the code block and is public for any other
  copy control (a "copy invite link" button, a token field).
- The `GhostVisuallyHidden` technique hides the status region.
- `GhostCollapsible` is not reused for the fold. A collapsible hides its whole
  panel; the fold clips part of one, and its toggle sits after the content it
  controls. Sharing the disclosure attributes is enough
  ([D8](#design-decisions)).
- `GhostButton` is not rendered inside the headless component, which stays
  dependency-free in markup. The themed recipe matches the quiet button look
  through shared tokens.

### Docs site adoption {#docs-site-adoption}

The docs site adopts the clipboard helper in the code block build:

- `DemoPreview.vue` replaces its local copy state, request counter, and
  `copyToClipboard` with `useGhostClipboard`, keeping its own selection
  fallback.
- `enhance-code-fences.ts` replaces `copyToClipboard` with
  `writeClipboardText`. VitePress keeps rendering markdown fences, so the
  fences do not become `GhostCodeBlock`.
- The local `copyToClipboard` helper is deleted.

The example source strip in `DemoPreview` is a candidate for `GhostCodeBlock`
later. It is not part of this contract. The docs site does not adopt
`.ghost-prose`: VitePress's `.vp-doc` styles own its articles, and swapping them
would be a docs redesign.

## Test plan

### Unit tests (framework-neutral and composable)

- `writeClipboardText`: resolves `true` on success; `false` with no
  `navigator`, with no `navigator.clipboard`, and when `writeText` rejects;
  never rejects; passes the text through unchanged, including `''`.
- `useGhostClipboard`: `copied` then `idle` after `copiedDuration` (fake
  timers); `failed` persists; `reset()` clears state, timer, and text;
  non-positive and non-finite `copiedDuration` keep `copied`; announcement key
  increments on equal consecutive texts; a slow first write that settles after
  a fast second write changes nothing; disposal clears the timer and ignores
  late settles; messages are read at settle time; works inside a bare
  `effectScope` with no component.
- Line counting: `''` is 0, `'a'` is 1, `'a\n'` is 1, `'a\n\nb'` is 3, and
  `\r\n` counts once.

### Vue component tests

- Renders the plain `code` escaped when the default slot is empty (an HTML
  string in `code` appears as text).
- Renders slot markup inside `<code data-part="code">` unchanged.
- Header presence matrix: renders when any of `title`, `title` slot,
  `language`, `actions`, or `copyable`; absent when none apply.
- Language label is `aria-hidden` only when a title is present.
- Copy button name follows `copyLabel(title)` and does not change across
  `idle`, `copied`, and `failed`; visible text switches to `copied` only on
  success and not when the `copy` slot is used.
- `copyText` overrides what is written; `copy` emits `{ text, ok }` for the
  latest request only.
- Fold: inactive when `foldLines` is unset, when the sample fits, or when
  `foldLines` is invalid (with the development warning); active hooks and
  inline styles when collapsed; removed when expanded; controlled and
  uncontrolled `expanded`; `defaultExpanded`; state kept when `code` shrinks
  below the fold and grows back.
- Failure path selects the contents of `<code>`, not `copyText`.
- Exposed `copy()` matches the button.
- Attribute fallthrough to the root; ids are stable and unique per instance.
- SSR: `renderToString` output contains the status region, no `tabindex` on
  the viewport, and the collapsed styles; hydration produces no mismatch
  warnings.

### Browser tests (Playwright, `tests/e2e/ghost-code-block.spec.ts`)

- Copy with clipboard permission granted writes the text (read back with
  `navigator.clipboard.readText`), shows "Copied", announces through the
  status region, and returns to idle.
- Copy with the Clipboard API removed (init script) announces the failure,
  selects the code, keeps focus on the button, and `Ctrl+C` / `⌘C` then puts
  the code on the clipboard.
- Two rapid copies with a delayed first write end in the second result.
- A long-line sample: the viewport becomes a named tab stop, arrow keys
  scroll it, the page does not scroll horizontally at 320 px wide.
- A sample with a link in the slot: the viewport is not a tab stop.
- Fold: collapsed height equals `foldLines` lines; toggle expands and
  collapses; after collapsing a tall sample the toggle is in view; horizontal
  scroll still works while collapsed; find-in-page text in the clipped part is
  present in the DOM.
- Prose: a fixture article with every covered element renders the specified
  tokens in light and dark mode and at compact, comfortable, and spacious
  density; a `GhostCodeBlock`, `GhostTable`, and `.ghost-not-prose` block
  inside the article do not receive prose rules; a nested `.ghost-prose`
  inside a component part does; long inline code wraps at 320 px.

### Accessibility and keyboard tests

- Axe passes on collapsed, expanded, overflowing, copied, and failed states,
  in both color modes, and on the prose fixture.
- Tab order matches the keyboard table.
- Forced colors: copy and fold buttons keep a visible boundary; the fold fade
  is removed (extend `tests/e2e/forced-colors-visual.spec.ts`).
- Keyboard evidence recorded per `pnpm keyboard:evidence` conventions for the
  copy button, viewport, and fold toggle.

### Type tests

- `GhostCodeBlock` requires `code`; `expanded` is `boolean | undefined`;
  `messages` accepts a partial object with function-valued `copyLabel` and
  `expand`; slot props are typed (`state` is `GhostClipboardState`); the `copy`
  event payload is `GhostCodeBlockCopyEvent`.
- `useGhostClipboard` accepts refs and getters for its options;
  `state` and `announcement` are readonly.
- Themed and headless `GhostCodeBlock` props are assignable to each other.

### Regression fixtures

- Shiki (dual theme), Prism, and highlight.js outputs rendered in the default
  slot, so a recipe change cannot break any of the three common markups.

## Documentation plan

- `docs/components/code-block.md`: purpose, the plain and highlighted
  examples, a Shiki dual-theme example that follows `data-ghost-mode`, a
  shell sample with `copyText`, a folded sample, an icon copy button through
  the `copy` slot, an `actions` slot link, the generated props, events, slots,
  and hooks tables, accessibility notes (the fold is visual only; the failure
  fallback), and the `v-html` trust note.
- A clipboard section on the same page for `useGhostClipboard` and
  `writeClipboardText`, with a standalone "copy invite link" example that
  renders the announcement in `GhostVisuallyHidden`.
- A prose page under `docs/themes/` (the prose build names it): the class, the
  covered elements, `.ghost-not-prose`, nesting inside component parts,
  density and modes, line length, the `--ghost-type-family-mono` override, and
  a wide-table `GhostScrollArea` wrapper.
- Token reference and `define-theme` docs list `--ghost-type-family-mono`.
- Typed executable examples under `examples/code-block/` and the prose
  example directory, rendered with `<GhostExample>`, plus playground coverage.

## Compatibility and release impact

- All additive: new exports in `@ghostvue/vue` and `@ghostvue/themes`, two
  new recipe files, two new classes, and one new semantic token. Nothing
  existing changes behavior.
- `default.css` grows by the two recipes. Apps on the opt-in recipe path are
  unaffected until they import `recipes/code-block.css` or `recipes/prose.css`.
- `.ghost-prose` styles only descendants of an element that carries the
  class, so no existing page changes.
- The new manifests start at `experimental`.
- Changesets: minor for `@ghostvue/vue` and `@ghostvue/themes` in each build.
- Docs site: deleting its local `copyToClipboard` is internal to the docs app.

## Design decisions {#design-decisions}

- **D1. Ship all three together, as two builds.** The clipboard helper and the
  code block ship in one build because the code block is the helper's first
  consumer and the docs site adopts both. Prose ships in a parallel build
  because it is CSS only and shares nothing but the mono token. None of the
  three stays a recipe-only documentation page: the feedback shows each app
  rebuilding all three.
- **D2. No `execCommand` fallback.** `document.execCommand('copy')` is
  deprecated, needs a temporary focused textarea that steals focus and can
  scroll the page, and fails in the same embedded contexts where the
  Clipboard API is missing. Selecting the code and telling the reader to press
  the shortcut keeps the reader in control and works everywhere. The copy
  button stays visible on insecure origins for the same reason.
- **D3. Highlighted markup goes in the default slot; no `html` prop.** A
  string-HTML prop would put `v-html` inside the library and make every
  consumer's highlighter output an XSS surface GhostVue appears to own. The
  slot keeps the trust decision visible in the consumer's template, and it
  accepts token-based renderers (Shiki `codeToTokens`) as well as HTML
  strings.
- **D4. Latest request wins.** Overlapping writes settle in any order. Only
  the latest one changes state, announces, emits, or selects text. Matches the
  docs site's current behavior.
- **D5. Copy writes props, not DOM text.** Reading `textContent` from the slot
  would copy diff markers, prompts, and line-number gutters a highlighter
  renders. `code` (or `copyText`) is the single source of truth.
- **D6. The root is a `<div>`, not a `<figure>`.** A figure takes its name
  from a figcaption, and a header that contains buttons would make that name
  noisy ("app.ts Copy"). The region name sits on the scrollable `<pre>`
  instead, only when it is a tab stop.
- **D7. Constant copy button name; status through a live region.** Changing
  the name to "Copied" under the pointer or focus is announced inconsistently
  and breaks voice control. The visible text may change; the name does not.
- **D8. The fold clips visually and does not reuse `GhostCollapsible`.** A
  collapsed sample still shows its first lines, so hiding the panel is wrong.
  Removing lines from the DOM would require parsing consumer markup. Clipping
  keeps every line available to screen readers, find-in-page, and the
  selection fallback.
- **D9. Prose is a class, not a `data-ghost-*` attribute.** The existing
  `data-ghost-theme`, `data-ghost-mode`, and `data-ghost-density` attributes
  set token values that nest and inherit. Prose instead applies element
  styles to a subtree, which is what the existing `.ghost-theme` class does.
  A class also matches what consumers expect from other prose utilities, and
  it is easy to add from markdown renderers.
- **D10. A mono family token.** Components consume semantic tokens only, and
  there is no monospace token today. One token serves the code block, inline
  code, bare `pre`, and `kbd` in prose. `defineTheme` does not set it in this
  release.
- **D11. Prose stops at component parts.** `@scope … to ([data-part])` keeps
  prose from fighting component recipes in the same zero-specificity layer,
  where source order would otherwise decide. Re-adding the class inside a part
  restores prose where it is wanted.
- **D12. `writeClipboardText` is public.** Non-component code (the docs site's
  fence enhancer, a consumer's directive) needs the same failure contract
  without a Vue scope. It is the one non-`useGhost*` function in this spec, and
  it follows existing plain helpers such as `defineDataTableColumns` and
  `parseDate`.

## Open architectural questions

None blocking. Reviewers may challenge any of D1–D12; a change to one of them
is recorded here before approval.
