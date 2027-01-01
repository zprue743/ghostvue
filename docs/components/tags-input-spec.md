---
schemaVersion: 1.0.0
component: GhostTagsInput
components:
  - GhostTagsInput
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: '@zprue743 approved the GhostTagsInput design at 4bfa587a621d63bd0533f3be6c627675bf884d5f in https://github.com/zprue743/ghostvue/pull/550#issuecomment-7250732253. zprue743 approved the 0.9.0 amendment on 2026-12-26, as written in PR #1211: https://github.com/zprue743/ghostvue/pull/1211. Design approval only. zprue743 approved the 0.9.0 size amendment on 2026-12-26, as written in PR #1210: https://github.com/zprue743/ghostvue/pull/1210. Design approval only. The 0.10.0 blur method amendment is accepted under the instruction zprue743 gave on 2026-12-28 to go ahead with 0.10.0 work without waiting for approvals; zprue743 has not read its text. It was reviewed by an independent agent and is recorded in PR #1369: https://github.com/zprue743/ghostvue/pull/1369. Design approval only. On 2026-12-31 zprue743 approved the tag look amendment, as written in PR #1457: https://github.com/zprue743/ghostvue/pull/1457. Design approval only; not merge approval of any implementation. On 2026-12-31 zprue743 approved the focus, disabled and read-only amendment, as written in PR #1472: https://github.com/zprue743/ghostvue/pull/1472. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-tags-input.manifest.json
  - packages/themes/manifests/ghost-tags-input.manifest.json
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

# Component specification for `GhostTagsInput`

**Status:** Approved for
[#416](https://github.com/zprue743/ghostvue/issues/416).

> **Amendment (approved 2026-12-26, implemented):** tags that load after the field, a
> clear answer when the app changes or shortens an entry, and pasted lists with one tag per line. See
> [Loading, answers and lists](#tags-input-amendment), which wins where it differs.

> **Amendment (approved 2026-12-26 for `0.9.0`, implemented):** a themed `size`, and a field
> as tall as the inputs beside it. See
> [Size and height](#tags-input-0-9-0-amendment).

> **Amendment (accepted 2026-12-28 for `0.10.0`, implemented):** a `blur()`
> method. See [Blur method](#tags-input-blur).

> **Amendment (approved 2026-12-31 for 0.12.0, implemented):** tags with the look of `GhostTag`. See
> [The look of a tag](#tag-look-amendment).

> **Amendment (approved 2026-12-31 for 0.12.0, implemented):** the focus ring around the whole field, and disabled and read-only fields that look like the others. See
> [Focus, disabled and read-only](#field-states-amendment).

## Purpose and user problems

A Vue author needs a labelled field for editable strings such as project
labels or skills. A user can type a new tag, remove an existing tag, and submit
the committed collection as ordinary form data. An unfinished entry stays
available while the user reviews the existing tags.

## Non-goals

Suggestions, predefined choices, remote validation, object-valued tags, tag
editing in place, and drag reordering are outside this contract. Consumers
control business validation and can reorder or replace the string array. A
predefined multi-selection field belongs to [GhostSelect](/specs/select).

## Public API

### Props and configuration

Use one named `GhostTagsInput` export from `@ghostvue/vue`. The themed export in
`@ghostvue/themes` wraps the same behavior. The example shows the approved
themed API.

| Prop           | Type                              | Default | Contract                                                                              |
| -------------- | --------------------------------- | ------- | ------------------------------------------------------------------------------------- |
| `modelValue`   | `readonly string[]`               | omitted | Controlled committed tags. An empty array is controlled.                              |
| `defaultValue` | `readonly string[]`               | `[]`    | Initial uncontrolled tags and reset baseline for either mode. Snapshot once at setup. |
| `delimiters`   | `readonly (',' \| ';')[]`         | `[]`    | Opt-in typed separators and paste splitting. Enter always works.                      |
| `name`         | `string`                          | omitted | Repeated form entry name. An empty or omitted name suppresses submission.             |
| `disabled`     | `boolean`                         | `false` | Disable editing, remove controls, focus and submission.                               |
| `readonly`     | `boolean`                         | `false` | Keep the entry focusable and submit the tags. Suppress editing and remove controls.   |
| `required`     | `boolean`                         | `false` | An editable field requires at least one committed tag.                                |
| `invalid`      | `boolean`                         | `false` | Consumer validation state for the entry and styling.                                  |
| `messages`     | `Partial<GhostTagsInputMessages>` | omitted | Reactive overrides for component-owned text. See [Messages](#messages).               |

The only model event is `update:modelValue(next: string[])`. Each emitted
array is fresh. The instance exposes `element: HTMLInputElement | null`,
`focus()`, which focuses the text input, and [`blur()`](#tags-input-blur). The default tag display shows the
tag text and a native remove button. A `tag` slot exposes
`{ value: string }` for the text content while the component retains control
of the remove button, its name and its keyboard behavior. Tag slot content is
non-interactive.

```vue
<script setup lang="ts">
import { ref } from 'vue'
import {
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldLabel,
  GhostTagsInput,
} from '@ghostvue/themes'

const initialLabels = ['frontend']
const labels = ref([...initialLabels])
</script>

<template>
  <form>
    <GhostField>
      <GhostFieldLabel>Project labels</GhostFieldLabel>
      <GhostFieldDescription>
        Press Enter to add a label. When the entry is empty, press Backspace to
        focus the last label’s remove button.
      </GhostFieldDescription>
      <GhostFieldControl v-slot="field">
        <GhostTagsInput
          v-bind="field"
          v-model="labels"
          :default-value="initialLabels"
          name="labels"
        />
      </GhostFieldControl>
    </GhostField>
    <button type="submit">Save project</button>
    <button type="reset">Reset labels</button>
  </form>
</template>
```

Type `urgent` and press Enter to add it. Use the **Remove urgent** button to
remove it. **Reset labels** restores `['frontend']` even after removing both
labels.

### Messages

Export `GhostTagsInputMessages` from `@ghostvue/vue` and re-export the type
from the themed package. Follow [GhostFileUpload's message overrides](/specs/file-upload#messages)
with English defaults and application-supplied formatters that handle
pluralization.

```ts
interface GhostTagsInputMessages {
  removeLabel(value: string): string
  added(values: readonly string[]): string
  removed(value: string): string
  duplicate(value: string): string
  required: string
}
```

| Key           | English default                      |
| ------------- | ------------------------------------ |
| `removeLabel` | Remove {value}                       |
| `added`       | {value} added. / {count} tags added. |
| `removed`     | {value} removed.                     |
| `duplicate`   | {value} already exists.              |
| `required`    | Add at least one tag.                |

`added` receives the accepted strings in proposal order. When paste produces
no new tags, `duplicate` receives the first repeated value in paste order.
Omitted overrides use the corresponding default. Re-read the current
overrides when an announcement is produced and update button names and the
current native validity message when the locale changes. A blank formatter
result can suppress a live announcement. Blank `removeLabel` and `required`
overrides use the default so every button stays named and missing tags keep
the field invalid. Caller-supplied labels, tag content and hints remain
application text.

### Form submission and reset

The editable input handles labelling, native focus and constraint validation.
The name applies to one hidden form input per committed tag, in rendered
order. The draft is never submitted. `new FormData(form).getAll('labels')`
returns `['frontend', 'urgent']` after the example add, and `[]` for an empty
collection. An explicit `form` attribute associates the text input and the
hidden inputs with the same form, including across dynamic association changes.
An ancestor disabled fieldset applies native disabled rules to all those
controls, including the first legend exception.

Use the native input for the required constraint. Set `aria-required` on the
input without making the draft itself natively `required`. Set native custom
validity with `messages.required` when the editable field requires a tag and
has none, even if the draft has text. Clear the missing-tag constraint when a
tag is accepted or `required` is removed. The `invalid`
prop and Field error remain independent of this constraint. A browser
validation failure focuses the input, which remains visible and focusable.
Native readonly and disabled controls are barred from constraint validation.

Use the text input's current form owner for native reset. After reset dispatch
finishes, skip a canceled reset or a form that is no longer the input's owner.
Clear the draft and restore the captured `defaultValue` (empty when omitted).
A controlled field requests that array and keeps displaying the parent's
actual tags. An uncontrolled field writes it locally. Emit at most one update
when the normalized sequence differs. Clear the live message without
announcing a series of removals on reset. Keep focus where it is unless the
focused remove button disappears.

## State model

Draft text is local to the input. Committed tags are local when `modelValue`
is undefined and parent-owned otherwise. Keep the ownership mode for the
instance lifetime. Only committed changes emit the model event. A successful
add clears the draft and keeps input focus. A removal preserves the draft.
Blur and Tab preserve the draft without committing or sending an update.

- **Enter:** A nonempty trimmed draft proposes one tag and consumes Enter to
  avoid submitting the form. A blank draft leaves native Enter behavior
  available, including implicit form submission and native validation. A
  duplicate leaves the draft in place and announces that it already exists.
- **Typed delimiter:** An enabled separator consumes a printable key only
  at the end of the text with no selection. Apply the same trim and duplicate
  rules as Enter. A separator with a blank draft at that position is ignored
  and consumed. At other caret positions leave ordinary text editing intact.
  An on-screen keyboard that types the separator without a usable key name, as
  on Android, follows the same rules.
- **Paste:** With no configured separator, paste is native editing. When a
  paste contains a configured delimiter, replace the selected draft range
  with the clipboard text, split the result on configured delimiters, trim
  tokens, and skip blanks and duplicate values in first-occurrence order.
  Propose the new tags in one event. With no new tags, keep the original draft
  and selection. Announce the duplicate only when at least one token already
  exists. An accepted multi-tag paste clears the draft.
- **IME:** Do not intercept Enter, separators, paste or removal while composing.
  Observe composition start/end and the event's composing state, including
  the browser key-code 229 fallback. Composition end only updates draft text.
  A subsequent ordinary key or paste can commit it. Leave Alt, Ctrl and Meta
  shortcuts alone. A Shift-modified printable key can insert a configured
  delimiter. Shift+navigation in the input remains native text selection.

For a controlled edit, emit one proposal and reconcile after the next Vue
render flush. An add succeeds when the proposed new tags are present in the
rendered value. Removal succeeds when its string is absent. Until settlement,
leave the current draft and focus intact and accept no second user mutation
against the stale array. Clear the draft on acceptance only if the user has
not edited it since the request. Announce the action only after acceptance.
Retaining the old value rejects the request. Later parent updates render as
ordinary external replacements, without replaying the draft clear or
announcement. Keep submit mirrors tied to the rendered value throughout.

The empty collection keeps the ordinary input available. There are no loading
or remote-request states. Read-only mode preserves the draft for later editing
and shows committed tags as text. Disabled state takes precedence over
read-only. Use the native disabled state of the input to guard custom actions
when an ancestor fieldset disables it. Consumer errors set `aria-invalid`
on the input and can point at a Field error message.

## Consumer data

Identity is the normalized string. Trim leading and trailing whitespace for
both supplied values and user entries, preserve internal whitespace and compare
case-sensitively. Skip empty and repeated values in the rendered model and form
mirrors, retaining first-occurrence order. Initial render and parent updates
never emit normalization events. The next user edit proposes a canonical
ordered array. Consumers replace the array to update it. The component never
sorts, splices or mutates an array supplied by the parent.

Key tags by string. Parent insertion or reorder keeps focus on the same named
remove button when it still exists. If a focused tag disappears, use the same
fallback as user removal. Parent changes outside the widget leave external
focus alone and never announce a user action.

## Accessibility contract

### Semantics and relationships

Use a labelled native text input, a list of committed tags, and native
`type="button"` remove controls. Each button has a locale-aware name such as
“Remove frontend.” Keep that name when a slot changes the visible tag content.
The control has no listbox semantics. Use one persistent polite status region
for accepted additions, accepted removals and duplicate feedback. Report the
tag name for a single change and the count for a batch. Provide localized
messages without exposing the draft through the live region.

Apply `id`, `form`, text-input attributes and `aria-*` supplied by the caller to
the actual input. `GhostFieldControl`'s bindings link the native label, hint and
active error to that input. Preserve caller description IDs and merge them with
Field IDs through the existing Field contract. Keep the native input label
action working even when a tag button is currently the Tab stop.

### Keyboard interaction and focus

The editable composite uses roving tabindex with one Tab stop. The input is
the default entry point from either direction. While a remove button has
focus, it becomes the sole Tab stop. Tab and Shift+Tab use native exit and the
next entry returns to the text input. There is no focus trap.

| Focus         | Key                             | Result                                                                                                                           |
| ------------- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Input         | Arrow toward the tags           | On an exactly empty draft with no selection, focus the last tag's remove button if present.                                      |
| Input         | Backspace                       | On an exactly empty draft with no selection, focus the last remove button. This press makes no deletion.                         |
| Input         | Delete, Home, End, other arrows | Native text editing.                                                                                                             |
| Remove button | Left / Right                    | Move one item along the rendered tag order. Toward the entry from the last tag returns to the input. No wrap from the first tag. |
| Remove button | Home / End                      | Focus the first remove button or the text input, respectively.                                                                   |
| Remove button | Backspace / Delete              | Request removal of this tag.                                                                                                     |
| Remove button | Enter / Space                   | Use the native button activation path once.                                                                                      |

The list precedes the input in reading order. The arrow toward the tags is
Left in LTR and Right in RTL. Resolve direction from the widget's inherited
direction. Arrows follow logical sequence even when the themed layout wraps.
With nonempty text or a selection, leave input arrows and deletion to native
editing. Leave Escape, Up/Down and platform shortcuts available to the browser
or containing widget. Pointer activation requests the same remove action.

If a focused button is removed, focus the tag now at the old index, else the
previous tag, else the input. The focus fallback runs only if focus was still
in the widget on removal. Activating a remove control that did not acquire
focus leaves the existing focus alone. When read-only removes a focused
button, move to the input. Disabled widgets have no Tab stop and do not force
focus elsewhere. Provide a visible focus indicator on the input and buttons.

### Assistive technology expectations

The input reads its actual label, current text, hint and active error. The
committed tags remain available in reading order, independently of the Tab
sequence. Check that the name of the newly focused button and the status
message communicate deletion without duplicate activation. Read-only fields
expose the native state and a readable tag list with no removal buttons.

## Rendering and customization

Expose styling hooks for root, list, tag, remove button, input and status.
Class and style apply to the root. Document the named parts and state
attributes without promising wrapper nesting. The themed recipe uses scoped
tokens for the entry, tag surfaces and focus indicators. Use wrapping and
logical spacing so long tags and the entry fit at phone width.

## Environment behavior

### SSR and hydration

Render the same normalized tag order, input associations and hidden form
values on the server and during hydration. Start with an empty draft and an
empty live region. Generate per-instance internal IDs with `useGhostId` where
needed and honor a caller-provided field ID. Native validity, form listeners
and focus recovery run after mount. Initial hydration does not emit or move
focus. Verify sibling controls with the same tag text and different labels.

### Mobile and touch

Each native remove button has an adequate touch target and visible focus. Test
entry with the mobile keyboard and touch removal with a wrapped list. Keep the
keyboard hint, the editable input and each button reachable at narrow widths.
The same submit and reset rules apply with a hardware or virtual keyboard.

## Performance

The intended scale is a typical form field with tens of tags. Normalize in a
single ordered pass and use string keys for DOM reuse. Keep focus lookup local
to the widget. There is no layout measurement for arrow movement or
virtualization contract.

## Composition

Follow the [GhostInput](/specs/input) native text semantics and the
[GhostField](/specs/field) control binding contract. The TagsInput owns
entry, form mirrors and reset so draft and tags reset together. Reuse
`useNativeFormReset` when wiring the current owner and let it wait until the
full reset dispatch has finished. Follow the existing
[roving focus](../architecture/focus.md) behavior for buttons while keeping the
entry's selection and IME-specific decisions local.

Multi-value Select and TagsInput can both use stable string keys and repeated
form names. Select chooses existing options and retains its own focus,
selection and popup semantics. Extract shared internal form or collection
logic only when both concrete implementations need the same contract.

## Test plan

- **Vue behavior:** Empty and duplicate handling, whitespace and case, literal
  and configured separators, caret and selection, atomic paste, IME
  Enter/separator/paste, frozen prop arrays, controlled acceptance and
  rejection, same-turn mutation attempts, draft edits while reconciling, and
  parent insertion, removal and reorder of the focused tag.
- **Native forms:** Assert ordered `FormData.getAll` for enabled, disabled,
  read-only and empty values. Check an ancestor disabled fieldset and its
  first legend, external and changing form ownership, required with a nonempty
  draft and no tags, native submit from an empty draft, and canceled and
  uncanceled resets. Verify the controlled reset request and default snapshot.
- **Browser and accessibility:** Press every documented key and assert actual
  focus, input value or selection, accessible names, relationships and state.
  Cover one Tab stop in both directions, RTL, wrapped tags, touch removal and
  focus after a tag disappears. Change the message locale while mounted and
  verify the remove button name, next announcement, and native validation
  message. Run axe for empty, populated and invalid fields. Review NVDA with
  Firefox and VoiceOver with Safari for the Field label, tag traversal, focus
  recovery and announcements.
- **SSR and types:** Hydrate multiple labelled instances with stable IDs, tag
  order and form entries. Assert no hydration warning or initial update.
  Compile a consumer using readonly strings, `v-model`, slot and exposed
  input types. Reject object models and unrecognized delimiter types.

## Documentation plan

Lead with the themed project-labels form and show adding, removing, submitting
and resetting with a visible label and hint. Show what `FormData.getAll`
returns. Add a headless Field example and examples for paste and read-only use.
Publish input attribute routing, keyboard instructions, duplicate rules and
the controlled reset contract. Register executable examples and manifest
metadata when implementation lands.

## Compatibility and release impact

The proposal adds an independent headless component and themed wrapper.
GhostInput, GhostField and GhostSelect retain their existing behavior.
Implementation requires approval, behavior and browser evidence, manifests,
docs and a consumer-facing Changeset in
[#422](https://github.com/zprue743/ghostvue/issues/422).

## Open architectural questions

The maintainer approved Enter-only commit by default, opt-in comma and
semicolon splitting, separate native semantics for draft text and committed
form values, required and reset behavior, the single-Tab-stop removal path,
and reactive localization. [Design sign-off](https://github.com/zprue743/ghostvue/pull/550#issuecomment-7250732253)

## Loading, answers and lists (approved) {#tags-input-amendment}

> **Approved by zprue743 on 2026-12-26 for `0.9.0`** in
> [PR #1211](https://github.com/zprue743/ghostvue/pull/1211), and implemented in `0.9.0`. Where
> this section differs from the text above, this section wins.

Three fixes and no new API.

### Tags that load later {#tags-input-late-model}

A form often renders before its data arrives. With `const labels = ref<string[]>()` and
`labels.value = ['frontend']` a moment later, the field stayed empty for good before `0.9.0`
and submitted nothing, because it decided once, at setup, who owns the tags.

The field follows the rule of [the other
controls](../architecture/component-state.md) instead:

- The parent owns the tags whenever `modelValue` is not `undefined`, and the field checks
  this on every render, not once.
- When an array arrives, it replaces the shown tags and the hidden form values. Nothing is
  emitted or announced. The draft and the focus stay.
- When `modelValue` goes back to `undefined`, the last tags stay and the field owns them.
  To empty the field, pass `[]`.
- A change of owner reports [GHOST001](../warnings.md#ghost001) in development, except when
  the parent only stores the field's own first change. Starting with `ref<string[]>([])`
  avoids the report.
- The reset target is still `defaultValue` as it was at setup. Tags that arrive later do
  not become the reset target. An app that wants that renders the field once the tags are
  there.

This replaces "Keep the ownership mode for the instance lifetime".

### When the app changes an entry {#tags-input-answers}

The parent can already change what it gets, for example to lowercase it, or to keep five
tags at most. The field handled both badly before `0.9.0`. Checked in Chromium:

| Parent             | Entry         | Before                                                          | New                                    |
| ------------------ | ------------- | --------------------------------------------------------------- | -------------------------------------- |
| Lowercases         | "Urgent"      | `urgent` is added, but "Urgent" stays as draft. Nothing is said | The draft clears. "urgent added."      |
| Keeps two tags     | Paste `a,b,c` | `a` and `b` are added. Nothing is said                          | "2 tags added."                        |
| Refuses everything | "x"           | The draft stays. Nothing is said                                | The same. The app shows its own reason |

- **An add succeeds when,** after the next render, the list holds at least one tag that it
  did not hold before the request. The field then clears the draft, if it was not edited
  since, and announces those new tags in the order of the list. It does not matter whether
  they are the tags the field asked for.
- If no new tag appeared, the request was refused: the draft stays and nothing is announced.
  This includes an entry that the parent turned into a tag that is already there. The field
  reports duplicates only of what was typed, so such a parent gives its own reason, as the
  example below does.
- Removal does not change.

Limits, length rules and spelling are then ordinary app code, with the reason shown as a
`GhostField` error. The guide gets this example:

```ts
const labels = ref<string[]>([])
const error = ref('')

function update(next: string[]): void {
  const clean = [...new Set(next.map((label) => label.toLowerCase()))]
  const added = clean.some((label) => !labels.value.includes(label))
  error.value = ''
  if (clean.length > 5) error.value = 'Use at most five labels.'
  else if (next.length > labels.value.length && !added)
    error.value = 'That label is already in the list.'
  labels.value = clean.slice(0, 5)
}
// <GhostTagsInput :model-value="labels" @update:model-value="update" />
```

### Pasting one tag per line {#tags-input-lines}

People paste lists from a spreadsheet column or a text file. A native text field turns line
breaks into spaces, so `red`, `green` and `blue` on three lines become the single draft
"red green blue".

- A paste whose text has line breaks between at least two nonblank lines is split at the
  line breaks, whatever `delimiters` holds. Everything else follows the existing rule for a
  paste with a separator: trimmed, without blanks and duplicates, one event.
- With `delimiters`, the text is split at those too.
- Tabs do not split. Cells copied from several columns stay together, one tag per row.
- One line with a line break at its end, as a single copied cell has, is still a native
  paste.

This needs no option. A one-line field cannot hold a line break, so a tag cannot contain
one either.

### Not added {#tags-input-not-added}

| Request                                  | Why not, and what to use                                                                                                                                                                                                                                                                            |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Suggestions while typing                 | A list with options, active option and filtering is a combobox. A `multiple` [`GhostCombobox`](/specs/combobox#combobox-patterns) with its patterns for creating an option and for removable choices covers it. The guide links there.                                                              |
| `max`, `validate` and `transform` props  | With the fix above, one function in the app does all three and also owns the visible error.                                                                                                                                                                                                         |
| Adding the draft when focus leaves       | A click on **Save** would add the tag while the button is being pressed. The new tag can start another row and move the button away from the pointer, so the click is lost. To catch an unfinished entry, read `element.value` of the field's template ref in the submit handler and show an error. |
| A `clear()` method                       | `labels.value = []` removes the tags, and a form reset also clears the draft.                                                                                                                                                                                                                       |
| Space or other characters as a separator | Tags such as "design system" contain spaces. Comma, semicolon and line breaks cover pasted lists.                                                                                                                                                                                                   |

### Tests {#tags-input-amendment-tests}

| Must hold                                         | Broken if                                          | Evidence                                                                                     |
| ------------------------------------------------- | -------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| A late array is shown and submitted               | The field stays empty, or emits on arrival         | Vue test with `FormData`, a draft in progress and focus on a tag; one GHOST001               |
| Going back to `undefined` keeps the tags          | The field shows its default, or emits              | Vue test, then an add that the field stores itself                                           |
| Reset returns to the `defaultValue` from setup    | Reset asks for the loaded tags                     | Vue test, before and after the array arrives                                                 |
| A changed entry clears the draft and is announced | "Urgent" stays beside `urgent`                     | Vue tests with parents that lowercase, shorten, refuse, reorder, and answer one render later |
| The guide example explains a duplicate            | "Urgent" beside `urgent` is refused without a word | Browser, on the example: the error is shown and describes the input                          |
| Text typed after the request survives the answer  | The draft is cleared although it was edited        | Existing test, repeated with a parent that lowercases                                        |
| Three pasted lines add three tags in one event    | One tag "red green blue", or three events          | Browser paste from the clipboard with `\n` and `\r\n`, with and without `delimiters`         |
| One copied cell stays a draft                     | "red" is added without Enter                       | The same test                                                                                |

A parent that answers after more than one render is treated as today: the request counts as
refused, and the later array is an ordinary replacement.

### Compatibility {#tags-input-amendment-compatibility}

A patch Changeset for `@ghostvue/vue`. No names or types change. Estimated size: under
0.1 kB. Code that relied on a paste with line breaks giving one draft sees several tags.

### Approved decisions {#tags-input-amendment-decisions}

1. Follow a `v-model` that gets its value later.
2. Judge an add by what the list shows afterwards.
3. Always split a paste at line breaks.
4. Add no props.

## Size and height {#tags-input-0-9-0-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-26 for `0.9.0`**, as written in
> [PR #1210](https://github.com/zprue743/ghostvue/pull/1210), and implemented. Where the
> text above differs, this section replaces it.
> [Themed sizes and tones](../plans/themed-sizes-and-tones.md) explains which
> controls get a size and which do not.

**Fix.** A themed tags input is 48px tall with the default density, and a themed
`GhostInput` beside it is 36px. With one row of tags, or none, the tags input takes
the height of the input. This changes how every themed tags input looks.

**Addition.** Themed `GhostTagsInput` in `@ghostvue/themes`:

| Prop   | Type                   | Default | Contract                                                                                                    |
| ------ | ---------------------- | ------- | ----------------------------------------------------------------------------------------------------------- |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'`  | Height of one row, font size and tag height follow `control.size.<size>`. Exported as `GhostTagsInputSize`. |

- `data-size` for `sm` and `lg` only, no `size` attribute in the DOM, and nothing on
  the headless component, as for the select's
  [Control size amendment](/specs/select#control-size-amendment).
- More rows make the field taller by one tag row each.
- The remove button is at least 24 by 24px with a fine pointer. With a coarse pointer
  it keeps its 44px, and a field with tags may then be taller than an input.
- There is no `block`. The field already fills its container.

The cost is about 0.15 kB, script and CSS, gzipped (estimate).

| Must hold                                                                                                                                | Would break it                              | Evidence                                                              |
| ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | --------------------------------------------------------------------- |
| With a fine pointer, at each size and density, the field is as tall as a `GhostInput` of that size, empty and with one tag, within 0.5px | The field grows when the first tag is added | The size parity browser fixture that Select uses, with two rows added |
| Remove buttons keep their minimum size and do not overlap                                                                                | An `sm` tag has a 16px target               | Browser test of the bounding boxes, fine and coarse pointer           |
| Long tags wrap inside the field at 320px                                                                                                 | A fixed height cuts them off                | The existing overflow test, at each size                              |

## Blur method (accepted) {#tags-input-blur}

> [!NOTE]
> **Accepted for `0.10.0`** under the instruction @zprue743 gave on 2026-12-28 to go ahead
> with `0.10.0` work without waiting for approvals. The maintainer has not read this text;
> an independent agent reviewed it. Recorded in
> [PR #1369](https://github.com/zprue743/ghostvue/pull/1369). Design approval only. Implemented in
> [PR #1383](https://github.com/zprue743/ghostvue/pull/1383).

**Problem.** The template ref has `focus()` but no `blur()`, unlike `GhostInput`,
`GhostTextarea` and `GhostNumberInput`.

**Contract.** `GhostTagsInputExposed` gains `blur(): void`, headless and themed.

- It takes focus away from the text input, as the native method does. It does nothing
  before mount, after unmount, or while something else has focus, such as a remove button.
- It follows the existing rule for leaving the field: the draft stays, nothing is
  committed, and no update is sent or announced. To catch an unfinished entry, read
  `element.value` in the submit handler and show an error, as
  [Not added](#tags-input-not-added) describes.

**Keyboard and screen reader.** Nothing changes for people who use the field. An app that
calls `blur()` leaves keyboard users without a focused element, so the guide says to move
focus to the next control instead when there is one.

**Tests.** Vue tests, headless and themed: `blur()` moves focus away, keeps the draft and
emits no update; it leaves a focused remove button alone.

**Size.** The current limits stay.

**Compatibility.** Additive. Minor Changesets for both packages. The type is what the
component returns, so only code that builds a `GhostTagsInputExposed` itself, such as a
test double, has to add the method.

## The look of a tag (approved) {#tag-look-amendment}

> [!IMPORTANT]
> **Approved 2026-12-31 for 0.12.0** by @zprue743 in
> [PR #1457](https://github.com/zprue743/ghostvue/pull/1457), and
> implemented in PR [#1467](https://github.com/zprue743/ghostvue/pull/1467).
> Where the text above differs, this section replaces it.

A tag in the field is a dark block with white text. The same label in `GhostTag` is a pale pill with dark text.
This changes the themed recipe:

- A tag has the fill, corners, text color and font size of a neutral, soft [`GhostTag`](/specs/tag), at the size that belongs to the field.
- The remove button shows the drawn cross of `GhostTag` instead of the character `×`, under rules 2 and 3 of
  [ADR 0013](../adr/0013-icon-strategy.md). Its name stays, and the headless part still renders the character.
- Content in the `tag` slot is inside the pill as today.
- The field keeps the height of a `GhostInput` ([Size and height](#tags-input-0-9-0-amendment)).

| Must hold                                                                     | Would break it                         | Evidence                                    |
| ----------------------------------------------------------------------------- | -------------------------------------- | ------------------------------------------- |
| A tag in the field and a `GhostTag` have the same computed colors and corners | The two recipes drift apart            | Browser test that compares both on one page |
| Remove has a visible ring, and a target as large as today                     | A smaller cross takes the target along | Browser test of the boxes, screenshot       |
| The field with one row is as tall as a `GhostInput`                           | The pill adds 2px                      | The existing size parity test               |

**Compatibility.** Minor for `@ghostvue/themes`.

## Focus, disabled and read-only (approved) {#field-states-amendment}

> [!IMPORTANT]
> **Approved 2026-12-31 for 0.12.0** by @zprue743 in
> [PR #1472](https://github.com/zprue743/ghostvue/pull/1472), and
> implemented in PR [#PRNUM](https://github.com/zprue743/ghostvue/pull/PRNUM).
> Where the text above differs, this section replaces it.

With focus, the ring is around the small text box inside the field and crosses its frame. A disabled field has
the fill of a read-only one, and both still say "Add a label". This changes the themed recipe:

- **Focus.** While the text box has visible focus, the ring is around the whole field, with the width, distance and colors
  of the ring of a `GhostInput`. An invalid field has the ring in the danger color, as there. The text box has no ring of
  its own. A remove button with focus keeps its ring, and the field then has none.
- **Disabled.** The fill, border and text color of a disabled `GhostInput`. A read-only field keeps its fill.
- **Placeholder.** A disabled or read-only field does not show it. If the text box has a placeholder and no text, it
  takes no row of its own then. A draft stays visible.
- The headless part, its attributes, names and keys stay as they are.

| Must hold                                                                              | Would break it                       | Evidence                                                                                |
| -------------------------------------------------------------------------------------- | ------------------------------------ | --------------------------------------------------------------------------------------- |
| Exactly one ring shows, on the field or on a remove button                             | The field and a button both have one | Browser test of the outlines at each stop, screenshots in light, dark and forced colors |
| The ring follows a field with three rows of tags                                       | It is around the last row only       | Browser test that compares the boxes                                                    |
| Fill, border and text color of a disabled field equal those of a disabled `GhostInput` | The two recipes drift apart          | Browser test that compares both on one page                                             |
| A read-only field with a draft still shows the draft                                   | The text box shrinks to nothing      | Browser test with a draft and a full row of tags                                        |

**Compatibility.** Minor for `@ghostvue/themes`, and a row in the upgrade guide.
