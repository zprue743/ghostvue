---
schemaVersion: 1.0.0
component: GhostSplitter
components:
  - GhostSplitter
  - GhostSplitterPanel
  - GhostSplitterHandle
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved this specification on 2026-12-25, accepting its decisions as written, after an independent review whose changes were applied. The specification was merged in PR #1086: https://github.com/zprue743/ghostvue/pull/1086. Design approval only; not merge approval of any implementation or release inclusion.'
manifests:
  - packages/vue/manifests/ghost-splitter.manifest.json
  - packages/vue/manifests/ghost-splitter-handle.manifest.json
  - packages/vue/manifests/ghost-splitter-panel.manifest.json
  - packages/themes/manifests/ghost-splitter.manifest.json
  - packages/themes/manifests/ghost-splitter-handle.manifest.json
  - packages/themes/manifests/ghost-splitter-panel.manifest.json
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

# GhostSplitter specification

> [!IMPORTANT]
> **Status:** Approved for `0.9.0` by zprue743 on 2026-12-25, with the
> [decisions](#splitter-decisions) as written. Design approval only.

## Purpose and user problems

`GhostSplitter` puts two panels side by side, or one above the other, with a
handle between them that changes how the space is shared: a file tree beside an
editor, a list beside a detail view, a console below a preview.

CSS `resize` cannot be used with a keyboard and only works from a corner. The app
versions that replace it usually miss the keyboard, forget right-to-left layout,
and restore a saved width that no longer fits the window.

## Non-goals

- **More than two panels in one splitter.** Nest a splitter in a panel.
- **Saving the size.** The app saves it, so that it can also read it on the
  server.
- **Reordering, docking or detaching panels.**
- **Snap points** other than collapsing.
- **A sidebar for a whole app.** Use the
  [navigation shell](/specs/navigation-shell).
- **Table columns.** Neither this component nor `GhostDataTable` resizes them.

## Public API

Exports from `@ghostvue/vue` and, styled, from `@ghostvue/themes`:
`GhostSplitter`, `GhostSplitterPanel`, `GhostSplitterHandle`. Types:
`GhostSplitterProps`, `GhostSplitterPanelProps`, `GhostSplitterHandleProps`,
`GhostSplitterLength`, `GhostSplitterResizeEndEvent`, `GhostSplitterEmits`,
`GhostSplitterExposed`.

```vue
<GhostSplitter
  v-model:size="size"
  min="200px"
  secondary-min="300px"
  collapsible
  @resize-end="save"
>
  <GhostSplitterPanel side="start"><FileTree /></GhostSplitterPanel>
  <GhostSplitterHandle aria-label="File tree width" />
  <GhostSplitterPanel side="end"><Editor /></GhostSplitterPanel>
</GhostSplitter>
```

### Props and configuration

`GhostSplitter`. The **primary** panel is the one whose size is stored. The other
panel takes the rest.

| Prop               | Type                         | Default        | Contract                                                                                   |
| ------------------ | ---------------------------- | -------------- | ------------------------------------------------------------------------------------------ |
| `size`             | `number \| undefined`        | `undefined`    | Controlled size of the primary panel, in percent of the splitter.                          |
| `defaultSize`      | `number`                     | `50`           | Initial size when uncontrolled.                                                            |
| `primary`          | `'start' \| 'end'`           | `'start'`      | Which panel `size`, `min` and `collapsed` are about.                                       |
| `orientation`      | `'horizontal' \| 'vertical'` | `'horizontal'` | `horizontal` puts the panels side by side, `vertical` puts one above the other.            |
| `min`              | `GhostSplitterLength`        | `10`           | Smallest size of the primary panel.                                                        |
| `secondaryMin`     | `GhostSplitterLength`        | `10`           | Smallest size of the other panel. This is what limits how large the primary panel can get. |
| `step`             | `number`                     | `5`            | Percent per arrow key.                                                                     |
| `collapsible`      | `boolean`                    | `false`        | Whether the primary panel can collapse.                                                    |
| `collapsed`        | `boolean \| undefined`       | `undefined`    | Controlled collapsed state.                                                                |
| `defaultCollapsed` | `boolean`                    | `false`        | Initial collapsed state when uncontrolled.                                                 |
| `disabled`         | `boolean`                    | `false`        | Fixes the size. The handle leaves the Tab order.                                           |

`GhostSplitterLength` is `number | \`${number}px\``. A number is a percent.

| Part                  | Prop                     | Contract                                              |
| --------------------- | ------------------------ | ----------------------------------------------------- |
| `GhostSplitterPanel`  | `side: 'start' \| 'end'` | Required. Which of the two panels this is.            |
| `GhostSplitterHandle` | none                     | Needs a name, from `aria-label` or `aria-labelledby`. |

### v-model contracts

`v-model:size` updates while dragging. A drag that ends with the panel collapsed
sets it back to the size from before the drag, before `resizeEnd`.
`v-model:collapsed` updates when the panel collapses or opens. They are
separate: collapsing does not change `size`, which is the size the panel comes
back to.

### Events, callbacks, slots, and exposed methods

| Event       | Payload                                | Timing                                                                                                                 |
| ----------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `resizeEnd` | `{ size: number, collapsed: boolean }` | Once after a completed drag or a key press that changed something. After the model updates. Use it to save the result. |

`resizeEnd` does not fire for a canceled drag, for a change the app made, or when
the window is resized. Each part has a default slot. The handle's slot is for
decoration and must hold no controls. Exposed: `element`.

## State model

- **`size` is what the user chose.** The limits are applied when the panels are
  drawn, not to the model. A size of 60 in a window where 60 percent would break
  `secondaryMin` is drawn smaller, stays 60, and is right again in a wider window.
  Mounting or resizing the window emits nothing.
- **A drag or key starts from the drawn size**, so the handle never jumps or
  appears stuck, and commits a value within the limits.
- **Limits that cannot both be met** in a small container share the space in
  proportion to `min` and `secondaryMin`, and nothing overflows.
- **Invalid values.** A `size` that is not a finite number falls back to
  `defaultSize`, then to `50`. A value outside 0 to 100 is clamped. Each is
  reported in development, because saved data is where it comes from.
- **Collapsing** needs `collapsible`. The panel stays mounted at size 0, hidden and
  `inert`, so its scroll position and form values survive.
- **A controlled parent** that ignores an update keeps the old layout.

### Loading, empty, disabled, read-only, and error states

`disabled` sets `aria-disabled` and stops a running drag as `Escape` would. A
splitter that lacks a panel or a handle reports it in development.

### Async behavior

None.

## Consumer data

A size from storage is checked as above.

## Accessibility contract

The APG [Window Splitter
pattern](https://www.w3.org/WAI/ARIA/apg/patterns/windowsplitter/).

### Semantics and relationships

The handle is a `<div role="separator" tabindex="0">` with:

- its name from the app. A missing name is reported in development;
- `aria-controls` pointing to the primary panel;
- `aria-valuenow` with the drawn size as a whole percent, 0 when collapsed;
- `aria-valuemin` and `aria-valuemax` with the limits that apply now, in percent.
  `aria-valuemin` is 0 when `collapsible`;
- `aria-orientation`, the direction of the line itself, so `vertical` in a
  `horizontal` splitter.

Panels have no role. An app adds a landmark or a group inside where it helps.

### Keyboard interaction

| Key                        | Behavior                                                                                                             |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `ArrowLeft` / `ArrowRight` | Side by side: moves the handle in that direction on screen by `step`, in both text directions.                       |
| `ArrowUp` / `ArrowDown`    | Stacked: moves the handle up or down by `step`.                                                                      |
| `Home` / `End`             | Primary panel to its smallest or largest size. Does not collapse it.                                                 |
| `Enter`                    | With `collapsible`: collapses the primary panel, or brings it back.                                                  |
| `Escape`                   | During a drag: returns to the size before it, and does not reach a dialog around the splitter. Otherwise left alone. |

An arrow that would enlarge a collapsed panel opens it at its smallest size; the
other arrow does nothing. Keys with `Ctrl`, `Alt` or `Meta` are left to the
browser. Arrows across the handle's direction do nothing and still scroll.

### Focus behavior

Collapsing a panel that contains focus moves focus to the handle, whether the user
or the app collapsed it. With `disabled`, there is no handle to focus, and focus
goes to the nearest focusable element in the other panel.

### Assistive technology expectations

"File tree width, splitter, 30 percent", and the new value after each key.

## Rendering and customization

`data-part="root | panel | handle"`, `data-orientation` on all three,
`data-side` and `data-primary` on panels, `data-state="expanded | collapsed"` on
the root and the primary panel, `data-dragging` on the root and the handle, and
`data-disabled`.

The headless parts set the layout inline: a flex root and the primary panel's flex
basis with CSS `min` and `max` limits. The root needs a definite height when
stacked. The themed recipe draws a one pixel line with a pointer area of at least
24 CSS pixels, 44 on coarse pointers, which overlaps the panels instead of taking
their space. It shows hover, focus and dragging, also in forced colors. Panels
change size without animation, because the user is moving them directly.

## Environment behavior

### SSR and hydration

The server renders the right layout, because the limits are CSS. That needs the
saved size to be known there, for example from a cookie; the guide shows it.
`aria-valuenow` is the model's value until mount and the drawn size after that.

### Mobile and touch

- A drag starts on press, with the primary mouse button or any touch or pen, and
  captures the pointer. `touch-action: none` applies to the handle only, so
  panels still scroll.
- Lost capture, a second pointer or `pointercancel` cancels like `Escape`.
- Dragging past half of the smallest size collapses a `collapsible` panel, and
  dragging back opens it in the same drag.
- An iframe in a panel does not swallow the drag.
- WCAG 2.2 SC 2.5.7 needs a way to resize without dragging that is not the
  keyboard. The app provides it, with buttons or a menu that set
  `v-model:size`, so an app that must meet AA controls the size. The guide's first
  example has the menu. The splitter does not add visible buttons.
- On a narrow screen an app changes `orientation`, sets [`unsplit`](#unsplit-amendment), or shows one panel at a time.
  Panels keep their content mounted when `orientation` changes.

## Performance

One `ResizeObserver` on the root. A drag applies at most one size per frame, and
does not render the panels' content again.

## Composition

It uses `useControllableState` for both models. It does not use the shared
pointer drag session, which waits for a hold or for some movement; a separator
moves from the first pixel. Panels take any content, including a nested
splitter, whose drags and keys never reach the outer one.

## Decisions {#splitter-decisions}

| Id  | Decision                                                        | Alternative not taken                                                                                                |
| --- | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| S1  | Two panels and one size. Nest for more.                         | A list of panels with an array of sizes, where one drag can push several panels and saved arrays go stale.           |
| S2  | Size in percent, limits in percent or pixels.                   | Sizes in pixels, which are wrong in the next window, or percent limits only, which cannot say "at least 200 pixels". |
| S3  | The model keeps what the user chose; limits apply when drawing. | Clamping the model, which would lose a saved layout after one visit in a small window.                               |
| S4  | No saving in the component.                                     | A `storageKey` prop, which cannot work on the server and would move the layout after the page loads.                 |
| S5  | Collapsing is a separate state.                                 | Size 0, which forgets the size to come back to.                                                                      |
| S6  | Two minimums and no maximum.                                    | A `max` as well, which says the same as `secondaryMin` and can contradict `min`.                                     |

## Test plan

| Invariant                                           | A violation                                                    | Evidence                                                                               |
| --------------------------------------------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Neither panel overflows the splitter.               | A saved 80 percent with a 300 pixel minimum in a small window. | Browser geometry at several widths, with limits that cannot both be met.               |
| Resizing the window does not change the model.      | A layout that shrinks for good after one narrow visit.         | Browser test: shrink, grow, compare size and events.                                   |
| Arrow keys follow the screen.                       | Right makes the handle go left in RTL.                         | Browser matrix of orientation, `primary` and text direction.                           |
| A canceled drag leaves no trace.                    | `Escape` keeps the new size or fires `resizeEnd`.              | Browser test with `Escape` and lost capture; an uncontrolled and a controlled parent.  |
| A collapsed panel comes back to its last real size. | Dragging from 30 to the edge, then `Enter`, gives 10.          | Browser test: collapse by drag and by key, restore, and check the `resizeEnd` payload. |
| Focus never stays in a hidden panel.                | Typing into a collapsed editor.                                | Browser test for collapse by key, by drag and by the app.                              |

Also: collapse and restore, nested splitters, an iframe panel, invalid saved
values, `disabled` during a drag, SSR, and axe. Manual NVDA and VoiceOver checks
before `stable`.

## Documentation plan

`docs/components/splitter.md` with a list and detail layout, nesting, saving in a
cookie, a menu of preset sizes, and a narrow screen.

## Compatibility and release impact

Additive. A minor Changeset for `@ghostvue/vue` and `@ghostvue/themes`. Uses the
models `size` and `collapsed` and no `modelValue`, because the component has no
value in a form's sense. `size` is a percent here and not the shared `sm`, `md`
and `lg` scale, and the themed parts take no size of that kind. Maintainers review
both before `stable`. Ships as `experimental`.

## Two ordinary blocks (approved) {#unsplit-amendment}

> [!NOTE]
> **Approved for `0.10.0` on 2026-12-28** in
> [PR #1372](https://github.com/zprue743/ghostvue/pull/1372), on behalf of @zprue743, who approved the direction on
> 2026-12-27 and on 2026-12-28 asked for 0.10.0 contracts to go ahead without a separate approval. An independent
> review came first, and its findings were applied. Design approval only.
> **Implemented** in [PR #NNNN](https://github.com/zprue743/ghostvue/pull/NNNN).

**Problem.** Two panels rarely fit on a phone. An app can set `orientation="vertical"`, but
that still needs a fixed height, with a scroll area for each panel inside the page's own.
Or it can leave the splitter out, which mounts the content again and loses what was
typed. What people expect there is an ordinary page: the first panel, then the second,
each as high as its content. The panels set `flex` and a largest size inline, so an app gets
there only with `!important`, and one that forgets a property has the content of
one panel painted over the other.

**Contract.** One prop on `GhostSplitter`, headless and themed:

| Prop      | Type      | Default | Contract                                                                                                   |
| --------- | --------- | ------- | ---------------------------------------------------------------------------------------------------------- |
| `unsplit` | `boolean` | `false` | Shows the panels as ordinary blocks, in the order of the template, without a handle. The app decides when. |

```vue
<GhostSplitter v-model:size="size" :unsplit="isNarrow">
```

While `unsplit` is set:

- **Layout.** The root and the panels set no inline styles. The root is a block without a height of its own
  and the panels are blocks as high as their content. `size`, `min`, `secondaryMin`
  and `orientation` have no effect. A height that the app sets on the splitter still applies, so
  its rule needs the condition too, as the guide shows.
- **The handle is hidden** with `display: none`, also when the app sets another `display` on it. It leaves the
  page, the Tab order and the
  accessibility tree, and ignores keys. A splitter without a handle is not reported.
- **A collapsed panel is shown,** because there is no handle to open it. It is not `inert`, and
  `data-state` is `expanded`. An app that wants to leave the panel out on a phone hides its content itself.
- **The models stay.** `size` and `collapsed` keep their values, and changing `unsplit` emits
  nothing, except to undo a running drag. The splitter comes back as it was, collapsed too. What the app sets
  in the meantime shows when `unsplit` ends, so its own controls for the size, such as the menu that
  [touch needs](#mobile-and-touch), have nothing to do and should be hidden. The guide shows that.
- **The content stays mounted** in both directions, with its text, state and focus. Scroll positions of
  the panels are lost, because the panels stop scrolling.
- **A running drag** is canceled, as by `Escape`: the models go back, and `resizeEnd` does not fire.
- **Hooks.** The root and the panels get `data-unsplit` and have no `data-orientation`, so CSS for a
  line between two columns does not apply. The other hooks stay.
- **Themed.** The panels stop being scroll containers (`overflow: visible`). The recipe draws no line between
  them; an app adds a border or a margin to the second panel with
  `[data-unsplit][data-side='end']`. Content that is wider than the screen, such as a table or
  code, needs a scroll area of its own, as on any page. Without one the whole page scrolls sideways.
- **Nested splitters** each have their own prop. One with a height in percent needs `unsplit`, or a
  height of its own, when the splitter around it has none.

**Focus.** A focused field or button inside a panel keeps focus. The panel above it may have become much
longer, so when `unsplit` changes the splitter scrolls that element into view, by the shortest way and not at all when it is in view
already. Of an editor that is taller than the screen, this can show another part than the one with the caret, until the
next key.

The handle goes away. It is hidden and not removed, because Safari forgets the place of an element that is
gone: `Tab` would go to the first control of the first panel. When it had focus, for example because someone zoomed in until
the narrow layout applied, focus is not moved to a control that the person did not choose. The next
Tab goes to the first control after the place where the handle was, and `Shift+Tab` to the last one before it. Inside a focus trap, such as
a modal dialog, the trap brings focus back to its first or last control instead. When a collapsed splitter comes back and focus is in the panel that hides, focus goes to
the handle, as [for any collapse](#focus-behavior).

**Server.** The server renders what the prop says. It does not know the width, so the first render is
usually the wide layout, and a phone changes after mount. The first render in the browser has to use the
server's value, as with any prop. An app that reads `matchMedia` before mount gets a hydration mismatch, and Vue
keeps the inline sizes of the wide layout. The guide says to start from a guess that the
app has, such as a saved choice, where that shift matters.

**The name.** `unsplit` and not `stacked`, because this page and the guide call `orientation="vertical"`
stacked, and that keeps the handle.

**Not added.** A breakpoint prop: the app has its own breakpoints, and may decide by the width of a
container. A value `orientation="none"`: the direction to come back to would be lost. An `unsplit` slot prop.

**Size.** Measured on a prototype, with gzip: `GhostSplitter` 2,496 to 2,540 bytes,
`GhostSplitterHandle` 1,913 to 1,953, `GhostSplitterPanel` 896 to 927, and the recipe 645 to 660. The limits of the
handle go from 1,950 to 2,000 bytes (themed from 2,000 to 2,050) and that of the panel from 920 to 950.
The prototype did not scroll a focused field into view yet. With that,
`GhostSplitter` is 2,600 bytes and its limit goes from 2,550 to 2,650, and the themed one is 3,099 bytes and its limit
goes from 3,100 to 3,150. The handle is 1,975 bytes with an app's own `display` handled.

| Must hold                                         | Broken if                                                   | Evidence                                                                                                                                                         |
| ------------------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Both panels show all their content in the page    | A panel scrolls, is cut, or lies over the other             | Browser test at 390px in three engines, with a wide block in a scroll area of its own: geometry, no inline styles on the root and the panels, no sideways scroll |
| Typed text survives both changes                  | A field is mounted again                                    | The same test, wide to narrow to wide, with the size restored                                                                                                    |
| A focused field stays in view                     | It is far below the screen after the panel above it unrolls | Browser test in three engines with a first panel taller than the screen                                                                                          |
| The keyboard goes on where it was                 | Tab starts at the top of the page after the handle goes     | Browser test in three engines: focus on the handle, narrow, `Tab`, and the same with `Shift+Tab`. Vue test in a modal dialog                                     |
| A collapsed panel is readable and stays collapsed | It is hidden or `inert`, or an event fires                  | Vue test: set `unsplit` while collapsed, check both states and that nothing was emitted, change both models meanwhile; focus when it collapses again             |
| A drag ends without a trace                       | `resizeEnd` fires, or the size stays changed                | Vue test that sets `unsplit` during a drag                                                                                                                       |
| Nothing changes without the prop                  | Markup or a screenshot differs                              | Existing tests and screenshots                                                                                                                                   |

Also: server rendering in both states, hydration, the warning for a missing handle when `unsplit` ends, the
themed export, and axe. NVDA and VoiceOver are not checked.

**Compatibility.** Additive. Minor Changesets for `@ghostvue/vue` and `@ghostvue/themes`. The guide's part about narrow
screens gets the prop with an example.
