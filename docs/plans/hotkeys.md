# Application hotkeys: `useGhostHotkeys`

**Status:** Approved by @zprue743 on 2026-12-25 as merged in
[PR #1098](https://github.com/zprue743/ghostvue/pull/1098). Built as
[`useGhostHotkeys`](../hotkeys.md).

## Problem

`GhostKbd` shows a shortcut, and nothing in GhostVue listens for one. Each
application adds its own `keydown` listener and meets the same bugs: the
shortcut fires while someone types, it fires behind an open dialog, two views
both answer, or `Ctrl` is hard-coded on a Mac.

`useGhostHotkeys` registers application shortcuts and lets **exactly one**
handler answer a key press. Keys that belong to a component, such as arrows in a
menu, stay where they are.

## Existing coverage

| Need                                     | Today                                                                         |
| ---------------------------------------- | ----------------------------------------------------------------------------- |
| Show the platform's modifier             | `GhostKbd` and `useGhostKbd`, with the tokens `mod`, `shift`, `alt` and so on |
| Know which dialog is on top              | The focus-scope stack ([focus architecture](../architecture/focus.md))        |
| Close the top layer with Escape          | The dismissable layer stack. Hotkeys do not replace it.                       |
| Open the command palette with a shortcut | The application's own listener                                                |

The gap is the listener and the choice of handler. A new composable is needed;
a new component is not.

## Contract

```ts
export interface GhostHotkey {
  /** One shortcut in GhostKbd tokens: 'n', '?', ['mod', 'k']. */
  keys: string | readonly string[]
  handler: (event: KeyboardEvent) => void
  /** Also answer while focus is in a text field. Default `false`. */
  allowInEditable?: boolean
  /** Skip this shortcut. It does not block another one with the same keys. */
  disabled?: MaybeRefOrGetter<boolean | undefined>
}

export interface UseGhostHotkeysOptions {
  /** Answer only while focus is inside this element. */
  within?: MaybeRefOrGetter<HTMLElement | null | undefined>
  /** Turn off the whole group. */
  disabled?: MaybeRefOrGetter<boolean | undefined>
}

export function useGhostHotkeys(
  hotkeys: MaybeRefOrGetter<readonly GhostHotkey[]>,
  options?: UseGhostHotkeysOptions,
): void
```

```ts
useGhostHotkeys([
  { keys: ['mod', 'k'], handler: openPalette, allowInEditable: true },
  { keys: 'n', handler: newIssue },
])
```

It is called in `setup()` and returns nothing. The application owns the
handlers, the list of shortcuts, any help screen and any user remapping.

### Reading `keys`

- Tokens, aliases and the platform rule for `mod` are those of `GhostKbd`, so the
  same value can be shown and registered. The two must share one parser.
- A string is one key and an array is a combination, exactly as in `GhostKbd`.
  `'mod+k'` is one unknown key there, so here it reports a diagnostic that shows the
  array to write.
- One shortcut has any number of modifiers and one other key. Anything else
  reports a development diagnostic and is ignored.

### Matching a key press

- Modifiers match exactly. Mod+K does not answer Mod+Shift+K.
- The key compares with `event.key`, without case.
- For a symbol such as `?`, Shift is ignored, because layouts differ in whether
  they need it.
- A letter in the shortcut compares with the physical key (`event.code`) only when
  Alt is held or `event.key` is a letter of a non-Latin script. Mod+K therefore
  works on a Cyrillic layout and Alt+N on a Mac, while Mod+comma on a French
  keyboard does not trigger Mod+M.
- A digit compares with the physical digit key when `event.key` is not a digit, as
  on a French keyboard.
- `AltGraph` never counts as Ctrl+Alt.

### Presses that are ignored

A press is ignored when any of these is true:

- something already called `preventDefault()`, for example the menu that has
  focus;
- an input method is composing text;
- the key is repeating because it is held down;
- focus is in a text field, `<select>` or editable element, and the shortcut does
  not set `allowInEditable`;
- the shortcut is a single character without a modifier and focus is inside a
  menu, menubar, listbox, tree, combobox or grid, where typing moves the
  selection or starts an edit. `allowInEditable` does not change this;
- the shortcut is Enter or Space without a modifier and focus is on something that
  they activate: a button, link, `summary`, checkbox or an element with such a
  role;
- the shortcut has no command modifier and the browser uses the key to move the
  focused native input: arrow keys on a radio button, and arrow keys, Home, End,
  Page Up and Page Down on a slider;
- the key is Escape without a modifier and a dismissable layer is open. That layer
  closes, whichever listener was added first.

### Which handler answers {#one-handler}

The library removes every shortcut that is disabled, that does not match, or
whose `within` element does not contain focus. Then:

1. **An open modal blocks what is behind it.** While a focus scope is trapped,
   only shortcuts registered inside the top one remain. "Inside" follows the
   component tree, so it includes content the dialog teleports. A shortcut whose
   `within` element is inside the scope also remains. The scope starts at the
   dialog's content, so the call belongs in a component rendered inside
   `GhostDialogContent`. In the component that renders the dialog itself it counts
   as behind the dialog; pass `within` there.
2. **The most specific one wins.** First the innermost `within` element, then the
   deepest focus scope, then the one registered last.
3. The library calls `preventDefault()` and then that one handler. No other
   shortcut sees the press, even when the handler does nothing.

When two shortcuts tie on everything except registration order, development
builds report it once.

```ts
// Page: 's' saves the list. A form component inside the dialog's content:
// 's' saves the form.
// With the dialog open, only the dialog answers. If the dialog has no 's',
// nothing answers, because the list is behind it.
```

A non-modal popover does not trap focus, so page shortcuts keep working while it is open. A shortcut that opens a modal
command palette cannot close it again from the page; the palette registers its own,
or the reader presses Escape.

`within` follows the DOM. Content that teleports out of the element is not inside
it.

### Lifecycle

- One `keydown` listener on `document`, in the bubble phase, shared by all calls.
  It is added with the first registration and removed with the last.
- Registration starts on mount and ends on unmount. A component inside
  `KeepAlive` registers only while it is active.
- `hotkeys` can be a getter. Handlers are read at the time of the press, so a
  changed list needs no new registration and keeps its place in the order.
- On the server it does nothing.
- Presses inside an iframe do not reach the page. Inside an open shadow root the
  real target is used for the text-field check.

## Accessibility guidance

- WCAG 2.1.4 requires that a single-character shortcut can be turned off, can be
  remapped, or works only while its component has focus. The documentation shows
  `disabled` bound to a user setting, and `within`.
- The visible control stays. A shortcut is never the only way to do something.
- To tell assistive technology about a shortcut, the application puts
  `aria-keyshortcuts` on that control. The composable does not know which control
  it is.
- Handlers that move focus follow the same rules as a click on the control.
- The documentation warns about keys that browsers and screen readers reserve,
  such as Mod+W, Mod+T and plain letters in browse mode. The library does not
  block them.

## Behavior and evidence

| Invariant                                     | Violating example                                                                    | Evidence the implementation supplies                                                                          |
| --------------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| One press runs at most one handler.           | Page and nested panel both save on Mod+S.                                            | Vue test with three nested registrations, in every mount order.                                               |
| Nothing behind an open modal answers.         | `n` creates an issue behind a confirm dialog.                                        | Browser test with a dialog, a nested dialog and its teleported select; closing one restores the outer.        |
| `mod` is Command on Apple and Ctrl elsewhere. | Ctrl+K answers on a Mac.                                                             | Unit test over both platforms that also checks the `GhostKbd` output for the same value.                      |
| Typing is never intercepted.                  | `n` in a comment field opens a dialog; confirming a Japanese word triggers Enter.    | Browser test in input, textarea, select, contenteditable and a shadow root; unit test for composition.        |
| Buttons and layers keep their keys.           | A page shortcut on Enter stops a focused button; one on Escape keeps a popover open. | Browser test with a button, link and checkbox, and with a popover opened after registration.                  |
| `within` and `disabled` limit a shortcut.     | A disabled inner shortcut blocks the outer one.                                      | Vue test that moves focus in and out and toggles both `disabled` options, including the diagnostic for a tie. |
| Component keys win.                           | `d` deletes a record while a user types ahead in a menu.                             | Browser test with open menu, select, tree and data grid.                                                      |
| Holding a key runs the handler once.          | Holding Mod+Enter submits ten times.                                                 | Unit test with `repeat: true`.                                                                                |
| Other layouts work.                           | Mod+K does nothing on a Cyrillic layout.                                             | Table test of `key` and `code` pairs: US, German, French, Dvorak, Russian, Mac Option.                        |
| Nothing stays behind.                         | A cached route still answers.                                                        | Vue test that counts document listeners after unmount and `KeepAlive` deactivation.                           |
| Server rendering has no effect.               | Access to `document` in `setup()` throws.                                            | SSR test.                                                                                                     |

Manual check: NVDA with Firefox and VoiceOver with Safari, one `mod` shortcut and
one single-character shortcut, in and out of browse mode. Recorded as not
reviewed until a person does it.

## Compatibility

Additive minor release for `@ghostvue/vue`. Existing listeners keep working: the
composable ignores a press they already handled, and calls `preventDefault()` on
the ones it handles, so a page can move over one shortcut at a time. No GhostVue
component registers a hotkey by itself.

`GhostKbd` keeps its output. Sharing its parser is an internal change.

## Declined

| Capability                            | Reason                                                                                  |
| ------------------------------------- | --------------------------------------------------------------------------------------- |
| Key sequences such as `g i`           | Needs a timeout and visible feedback. No consumer has asked for it. Can be added later. |
| `keyup` and mouse shortcuts           | No use case.                                                                            |
| Listing registered shortcuts, help UI | The application already has the list that it passes in.                                 |
| Stored user remapping                 | Belongs to the application. A getter for `keys` supports it.                            |
| A `<GhostHotkeys>` component          | There is nothing to render.                                                             |

## Implementation

One task: the composable, the shared parser, its tests and a documentation page
with a command palette example. No dependency is added.
