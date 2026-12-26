# useGhostHotkeys

`useGhostHotkeys` registers application keyboard shortcuts and lets exactly one
handler answer a key press. It leaves a key alone while someone types, while a
component uses it, and behind an open dialog. It renders nothing. Show the
shortcut with [`GhostKbd`](./components/kbd.md), which takes the same `keys`.

## A command palette and a page shortcut {#command-palette}

<GhostExample id="hotkeys/command-palette" />

- **Mod+J** opens the palette from anywhere, also from the comment field,
  because it sets `allowInEditable`. Mod+K is the usual choice; this site's
  search uses it.
- **N** adds an issue. In the comment field it types an "n".
- With the palette open, neither answers. Press `Escape` to close it.
- The switch turns the single key off.

```ts
useGhostHotkeys([
  { keys: ['mod', 'k'], handler: openPalette, allowInEditable: true },
  { keys: 'n', handler: newIssue },
])
```

Call it in `setup()`. The shortcuts work from mount to unmount, and not while
`KeepAlive` holds the component. On the server it does nothing.

## Keys {#keys}

A string is one key. An array is a combination: any number of modifiers and one
other key.

| Write                                                                                                      | For                              |
| ---------------------------------------------------------------------------------------------------------- | -------------------------------- |
| `'n'`, `'7'`, `'?'`                                                                                        | A letter, a digit or a symbol    |
| `'mod'`                                                                                                    | Command on Apple, Ctrl elsewhere |
| `'shift'`, `'alt'`, `'ctrl'`, `'meta'`                                                                     | One exact modifier               |
| `'enter'`, `'esc'`, `'space'`, `'tab'`, `'backspace'`, `'delete'`, `'insert'`                              | A named key                      |
| `'up'`, `'down'`, `'left'`, `'right'`, `'home'`, `'end'`, `'pageup'`, `'pagedown'`, `'f1'` through `'f24'` | A navigation or function key     |

`'mod+k'` is one unknown key. Development builds report it with the array to
write.

- Modifiers match exactly, so Mod+K does not answer Mod+Shift+K. For a symbol,
  Shift does not matter, because layouts differ in whether `?` needs it.
- The letter that the layout types decides, not its place on the keyboard. On a
  layout without Latin letters, and with Option on a Mac, the place decides, so
  Mod+K works on a Cyrillic layout too.

## Which handler answers {#one-handler}

Shortcuts that are disabled or whose `within` element does not contain focus do
not take part. Of the others:

1. While a modal is open, only shortcuts from inside it answer. Without one,
   nothing does.
2. The innermost `within` element wins, then the innermost dialog or popover,
   then the last call. A child component calls after its parent, so the child
   wins.
3. The library calls `preventDefault()` and that one handler.

When only the order of the calls decides, development builds report it once.

### In a dialog {#dialog}

Call `useGhostHotkeys` from a component inside the dialog's content:

```vue
<GhostDialog>
  <GhostDialogTrigger>Edit</GhostDialogTrigger>
  <GhostDialogContent>
    <GhostDialogTitle>Edit issue</GhostDialogTitle>
    <!-- Calls useGhostHotkeys([{ keys: ['mod', 's'], handler: save }]) -->
    <IssueForm />
  </GhostDialogContent>
</GhostDialog>
```

The component that renders `GhostDialog` is behind the dialog. If the shortcut
must live there, pass an element inside the dialog as `within`.

### For one part of the page {#within}

```ts
const list = useTemplateRef<HTMLElement>('list')

useGhostHotkeys([{ keys: 'e', handler: archive }], { within: list })
```

The shortcut answers only while focus is inside the element. Content that
teleports out of it, such as a menu, does not count.

## Presses it leaves alone {#ignored}

- A press that something already handled with `preventDefault()`.
- Text composed with an input method, and repeats of a held key.
- Any press in a text field, `<select>` or editable element, unless the shortcut
  sets `allowInEditable`.
- A single character in a menu, listbox, tree, combobox or grid, where typing
  moves the selection or starts an edit. `allowInEditable` does not change this.
- Enter and Space on a button, link, checkbox or similar control.
- Arrow keys on a native radio button, and arrow keys, Home, End, Page Up and
  Page Down on a native slider.
- Escape while a dialog, popover or other layer is open. The layer closes.

Existing listeners keep working next to it, so you can move one shortcut at a
time.

## API

```ts
function useGhostHotkeys(
  hotkeys: MaybeRefOrGetter<readonly GhostHotkey[]>,
  options?: UseGhostHotkeysOptions,
): void
```

| `GhostHotkey`     | Type                                     | Default | Description                                                           |
| ----------------- | ---------------------------------------- | ------- | --------------------------------------------------------------------- |
| `keys`            | `string \| readonly string[]`            | —       | One shortcut in `GhostKbd` tokens.                                    |
| `handler`         | `(event: KeyboardEvent) => void`         | —       | Runs after `preventDefault()`.                                        |
| `allowInEditable` | `boolean`                                | `false` | Also answer while focus is in a text field.                           |
| `disabled`        | `MaybeRefOrGetter<boolean \| undefined>` | —       | Skip this shortcut. It does not block another one with the same keys. |

| `UseGhostHotkeysOptions` | Type                                                 | Default | Description                           |
| ------------------------ | ---------------------------------------------------- | ------- | ------------------------------------- |
| `within`                 | `MaybeRefOrGetter<HTMLElement \| null \| undefined>` | —       | Answer only while focus is inside it. |
| `disabled`               | `MaybeRefOrGetter<boolean \| undefined>`             | —       | Turn off the whole group.             |

Pass a getter or a ref for a list that changes, for example one that a user can
remap.

## Accessibility

- **Single characters need a way out.** WCAG 2.1.4 asks that a shortcut without
  a modifier can be turned off, can be remapped, or works only while its
  component has focus. Bind `disabled` to a setting, as the example does, or
  use `within`.
- **Keep the visible control.** A shortcut is never the only way to do
  something.
- **Announce it on the control.** Put `aria-keyshortcuts` on the button, such as
  `aria-keyshortcuts="Control+K Meta+K"`. The composable does not know which
  control belongs to a shortcut.
- **Avoid reserved keys.** Browsers keep Mod+W and Mod+T, and screen readers use
  plain letters to move through a page.

Checks with NVDA and VoiceOver have not been done yet.
