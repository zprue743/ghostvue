---
schemaVersion: 1.0.0
component: GhostCopyButton
components:
  - GhostCopyButton
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved this specification on 2026-12-25, accepting its decisions as written, after an independent review whose changes were applied. The specification was merged in PR #1086: https://github.com/zprue743/ghostvue/pull/1086. Design approval only; not merge approval of any implementation or release inclusion.'
manifests:
  - packages/vue/manifests/ghost-copy-button.manifest.json
  - packages/themes/manifests/ghost-copy-button.manifest.json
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

# GhostCopyButton specification

> [!IMPORTANT]
> **Status:** Approved for `0.9.0` by zprue743 on 2026-12-25, with the
> [decisions](#copy-button-decisions) as written. Design approval only.

## Purpose and user problems

`GhostCopyButton` is a button that copies one text, such as an API key, an
invite link or an id in a table row. It shows whether the copy worked and
announces it, without moving focus.

[`useGhostClipboard`](/specs/code-block) already owns the hard parts: writing
inside the user gesture, ignoring an older write that settles late, and texts
for a live region. What an app still writes by hand each time, as in
`examples/code-block/copy-invite-link.vue`, is the button, a visually hidden
status element with a keyed child, and the state styling. Forgetting the status
element leaves a screen reader user with no result at all, and nothing warns
about it.

## Non-goals

- **A second clipboard implementation.** The component calls
  `useGhostClipboard` and adds no write path and no
  `document.execCommand('copy')` fallback.
- **Rich content.** Text only. No HTML, images or files, and no paste.
- **Showing the text.** A field with a copy button beside it is a composition.
- **Selecting the text after a failure.** The component does not know where the
  text is shown. `copySettled` tells the app, which can select it.
- **Replacing the Copy button inside `GhostCodeBlock`**, which has its own
  contract.

## Public API

Exports from `@ghostvue/vue` and, styled, from `@ghostvue/themes`:
`GhostCopyButton`. Types: `GhostCopyButtonProps`, `GhostCopyButtonSlotProps`,
`GhostCopyButtonMessages`, `GhostCopyButtonEmits`, `GhostCopyButtonExposed`,
`GhostCopyButtonCopySettledEvent`. There is no new composable:
`useGhostClipboard` is the escape hatch.

```vue
<GhostCopyButton :text="inviteLink">Copy invite link</GhostCopyButton>

<GhostCopyButton :text="row.id" aria-label="Copy invoice number" icon-only />
```

### Props and configuration

| Prop             | Type                               | Default   | Contract                                                                                                                                                                             |
| ---------------- | ---------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `text`           | `string \| (() => string)`         | required  | What to copy, written exactly as given. A function is called once per activation, synchronously. An empty string is written as an empty string.                                      |
| `disabled`       | `boolean`                          | `false`   | Native `disabled` on the button.                                                                                                                                                     |
| `copiedDuration` | `number`                           | `2000`    | Milliseconds until `copied` returns to `idle`. Same rules as `useGhostClipboard`: `0`, a negative or a non-finite number keeps `copied` until the next copy or until `text` changes. |
| `messages`       | `Partial<GhostCopyButtonMessages>` | see below | The built-in texts.                                                                                                                                                                  |

```ts
/** The clipboard texts `copied` and `failed`, plus the button's own. */
export interface GhostCopyButtonMessages extends GhostClipboardMessages {
  /** Fallback content of the button. "Copy" */
  copy: string
  /** Announced after a successful write. "Copied" */
  copied: string
  /** Announced after a failed write. "Copy failed." */
  failed: string
}
```

The themed `GhostCopyButton` also takes the themed `GhostButton`'s `variant`,
`tone`, `size`, `block` and `iconOnly`, with the same defaults except `variant`,
which is `'outline'`.

`text` takes a function for values that are expensive to build, such as a table
exported as text. It cannot be asynchronous: a write that starts after the click
has finished can be rejected. An app that has to fetch the text first fetches it
before the user presses the button.

### v-model contracts

None. The state belongs to the last copy, not to the app.

### Events, callbacks, slots, and exposed methods

| Event         | Payload                                             | Timing                                                                                                  |
| ------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `copySettled` | `[{ readonly text: string, readonly ok: boolean }]` | After the latest write settles. `text` is what was written. Same name and shape as on `GhostCodeBlock`. |

It is not called `copy`, so `@copy` keeps meaning the native DOM event.

The default slot receives `{ state: 'idle' | 'copied' | 'failed' }` and falls
back to `messages.copy`. Exposed: `element` (the `button`), `focus(options?)`,
`blur()` and `copy(): Promise<boolean>`, which behaves like a press and resolves
the result. `copy()` resolves `false` and writes nothing while `disabled`.

Attributes and listeners go to the `button`, not to the status element. A
consumer `click` listener runs first, and `event.preventDefault()` in it stops
the copy. A string `text` is read as last rendered, so an app that changes the value
in its own `click` listener passes a function instead.

## State model

`idle` → `copied` or `failed` when the latest write settles. `copied` returns to
`idle` after `copiedDuration`. `failed` lasts until the next press or until
`text` changes. The button
stays enabled while a write is pending and after a failure, so pressing it again
is the retry. A newer press supersedes an older one: the older write cannot
change the state, announce, emit or clear newer feedback.

**When the text changes, the state goes back to `idle`.** A row that is reused
for another record must not say "Copied" about a value nobody copied. When
`text` is a string, a new value resets the state and retires a pending write,
which then neither announces nor emits. When `text` is a function, the
component cannot see a change (a new function is not one, because inline arrows
change on every render), so an app that reuses the button for another record gives
it a `key`.

### Loading, empty, disabled, read-only, and error states

`disabled` as above. When a `text` function throws, nothing is written,
the state goes to `idle`, `copySettled` is not emitted, and the error is not
swallowed: after a press it reaches Vue's error handling, and `copy()` rejects with
it.

### Async behavior

Covered by the `useGhostClipboard` contract. Unmounting clears the timer and
ignores pending writes.

## Consumer data

One string. It is not logged, stored or put in the DOM, so a secret does not
leak through an attribute. It is in the `copySettled` payload.

## Accessibility contract

### Semantics and relationships

```html
<button
  type="button"
  class="ghost-copy-button"
  data-part="button"
  data-state="idle"
>
  Copy invite link
</button>
<span
  class="ghost-copy-button-status"
  data-part="status"
  role="status"
  aria-live="polite"
  aria-atomic="true"
>
  <span>Invite link copied</span>
</span>
```

- The component has two root nodes. The status element is a sibling because the
  content of a button is part of its name. It is rendered from the start, is
  visually hidden with the inline styles of
  [`GhostVisuallyHidden`](/specs/visually-hidden), and takes no space in a flex
  or grid parent. `v-show` and `<Transition>` need one root, so on the headless
  component they go on a wrapper element; the guide says so.
- **The accessible name does not change with the state.** The default slot text
  stays `Copy`. An app that swaps the slot text to "Copied" makes a screen
  reader say it twice, so the guide says not to, and shows an icon swap instead.
- An icon-only button needs `aria-label`. With `iconOnly` the fallback text is not
  rendered, so a missing name logs the existing button-name warning instead of
  leaving every row with a button called "Copy".

### Keyboard interaction

`Enter` and `Space` copy, as on any button. There are no other keys.

### Focus behavior

Focus stays on the button after success and failure.

### Assistive technology expectations

A press announces "Copied" once. A second press announces it again, because the
status text is in a keyed child. Nothing is announced when `copied` times out.

## Rendering and customization

Classes `ghost-copy-button` and `ghost-copy-button-status`; `data-part="button"`
and `data-part="status"`; `data-state="idle | copied | failed"` on the button.

The themed button draws a copy mark, a check mark and a failure mark before the
label in CSS, as on the code block, so the result is visible and does not depend
on color. With `iconOnly` it shows only the mark and does not render
`messages.copy`. Content in the default slot
that contains its own `data-part="icon"` turns the built-in mark off. The width
does not change with the state.

## Environment behavior

### SSR and hydration

Server markup is the idle button and an empty status. No browser API is read
before a press.

### Mobile and touch

Size comes from `control.size.*` tokens. Nothing depends on hover.

## Performance

One timer after a success. No listeners outside the button, so a button per row
in a long table is fine.

## Composition

Headless: a native `button`, `useGhostClipboard` and the visually hidden styles.
Themed: `GhostButton`.

## Decisions {#copy-button-decisions}

| Id  | Decision                                                                 | Alternative not taken                                                                                        |
| --- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| C1  | Build it. The status element is easy to forget and has no warning.       | Keep the recipe only.                                                                                        |
| C2  | The status element is rendered beside the button, as a second root node. | Inside the button, which changes its name, or a wrapper element, which breaks flex and grid layouts.         |
| C3  | The name stays the same in every state.                                  | Swapping the label to "Copied", which is announced twice and moves the layout.                               |
| C4  | `text` is synchronous.                                                   | Accepting a promise, which needs a second way of writing (`ClipboardItem`) with its own browser differences. |
| C5  | A changed `text` resets the feedback.                                    | Leaving "Copied" on a reused row.                                                                            |

## Test plan

| Invariant                                                          | A violation                                                   | Evidence                                               |
| ------------------------------------------------------------------ | ------------------------------------------------------------- | ------------------------------------------------------ |
| The clipboard holds exactly `text`.                                | Trimmed or re-encoded whitespace, line breaks or emoji.       | Browser test that reads the clipboard back.            |
| Focus stays on the button, and one announcement is made per press. | Focus on the status, or a second press that is silent.        | Browser test with `Enter` and `Space`.                 |
| A rejected write shows `failed`, and the next press can succeed.   | A disabled or stuck button.                                   | Unit and browser tests with a rejecting clipboard.     |
| An older write or timer cannot change newer feedback.              | The first press's timer clearing the second press's `copied`. | Unit test with out-of-order writes and fake timers.    |
| A changed `text` never shows `copied`.                             | "Copied" on a reused row.                                     | Unit test, before and after a pending write settles.   |
| An icon-only button is never silently called "Copy".               | Fifty rows with the same name and no warning.                 | Themed unit test for the missing `aria-label` warning. |

Also: SSR and hydration, attribute forwarding, `preventDefault`, a throwing
function, type tests for `text`, axe in each state, themed contrast and forced
colors. Manual NVDA and VoiceOver checks of the announcement are needed before
`stable`.

## Documentation plan

`docs/components/copy-button.md` with an invite link, an icon-only button in a
table row, and a failure that selects the text. The clipboard section of the
code block page links to it, and `copy-invite-link.vue` stays as the
composable's example.

## Compatibility and release impact

Additive. A minor Changeset for `@ghostvue/vue` and `@ghostvue/themes`.
`useGhostClipboard` and `GhostCodeBlock` do not change. Ships as `experimental`.
