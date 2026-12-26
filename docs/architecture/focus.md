# Focus scope and roving focus

Overlays and composite widgets share two primitives from `@ghostvue/vue`:
`useFocusScope` and `useRovingFocus`. They are named ESM exports.
`@ghostvue/vue` must not import `@ghostvue/themes`.

Component composables stay `useGhost*` (`useGhostDialog`) per ADR 0003. These two
are not a component contract, so they do not take that prefix — the same
rule as `useControllableState` in [component-state.md](./component-state.md).

Do not add `focus-trap`, `tabbable`, or similar runtime dependencies. A small
internal `getTabbableElements(root)` helper is the tab-sequence query.

Current consumers:

- `useFocusScope` with `trapped: false` (non-modal entry and restoration):
  `GhostPopover`, `GhostDropdownMenu`, `GhostContextMenu`, `GhostMenubar`,
  `GhostSelect`, and `GhostCombobox` content.
- `useFocusScope` trapped while modal: `GhostDialog`, `GhostDrawer`, and
  `GhostCommandPalette` content, through the shared dialog content part.
- `useRovingFocus`: `GhostTabsList`, `GhostToggleGroup`,
  `GhostSegmentedControl`, `GhostToolbar`, and the `GhostSelect` listbox.

SSR setup must not touch the document. Both composables register listeners in
`onMounted` (and in the handlers those listeners call) and remove them on
unmount or when the container becomes `null`.

### Tabbable query (`getTabbableElements`)

`getTabbableElements(root)` models platform Tab stops without external runtime
dependencies:

- **Native radio groups:** Named `<input type="radio">` elements are grouped by
  `(radio.form ?? radio.getRootNode(), radio.name)`. Each group contributes at
  most one Tab stop: the checked tabbable radio if one exists (including a
  non-inert checked radio in the same form/root outside `root`), or the first
  tabbable radio when none is checked. Disabled, hidden, and `tabindex="-1"`
  checked radios do not suppress enabled siblings. Unnamed radios remain
  independent Tab stops, and `useFocusScope` treats same-group radios as a
  single edge for `Tab` / `Shift+Tab` wrapping.
- **Visibility memoization:** Within a single query, ancestor `[hidden]`,
  `[inert]`, `[aria-hidden="true"]`, and computed `display: none` / `visibility`
  checks are memoized per element to avoid repeated `getComputedStyle` walks.
- **Open-shadow-root boundary:** `getTabbableElements(root)` queries light-DOM
  candidates under `root` via `querySelectorAll` (or the direct tree of `root`
  when `root` itself is a `ShadowRoot`). It does not traverse into nested open
  shadow roots on light-DOM descendants, and closed shadow roots are never
  supported. Extending traversal into nested open shadow roots is gated on a
  concrete failing supported use case and must not add a runtime dependency.

## `useFocusScope(container, options?)`

Activates when `container` resolves to an element. Deactivates when it becomes
`null` or the owner unmounts.

| Option         | Default | Behavior                                                                                                             |
| -------------- | ------- | -------------------------------------------------------------------------------------------------------------------- |
| `trapped`      | `false` | Tab/Shift+Tab cannot leave the container, and a `focusin` guard pulls focus back inside if it moves out another way. |
| `loop`         | `true`  | When trapped, wrap last → first and first → last. `false` keeps focus on the edge item.                              |
| `autoFocus`    | `true`  | Focus `[data-autofocus]` if it is focusable, else the first tabbable, else the container.                            |
| `restoreFocus` | `true`  | Focus the previously focused node on deactivate if it is still connected.                                            |
| `initialFocus` | none    | Preferred autofocus target. Used only when `autoFocus` is on and the element is connected, focusable, and in scope.  |
| `returnFocus`  | none    | Preferred restore target. Used only when `restoreFocus` is on and the element is connected and focusable.            |

Each option is a `MaybeRefOrGetter`. `container` is too.

`initialFocus` and `returnFocus` are resolved lazily: once when the scope
activates and once when it deactivates, both after mount, never during setup
or SSR. Pass a getter so a target registered later by a descendant (for
example a calendar grid cell) is read at activation time. An omitted, `null`,
or invalid target keeps the default order above, so a disabled or removed
preferred target never drops focus to `<body>`. A valid `initialFocus` target that
is out of view is scrolled into view inside the container; the page does not
scroll.

When nothing can take focus back (the opener was removed or disabled, or focus
was on `<body>`), a trapped scope that is still active around the closing one
recovers it, as described next.

Nested trapped scopes stack. Only the **innermost currently trapped** scope
handles `Tab` and `focusin` recovery. If focus leaves the container via a
pointer click, script `.focus()`, or screen-reader navigation, `focusin` returns
focus to the last focused focusable element inside the container (or falls back
to initial focus if that element is gone or disabled). An untrapped inner scope
does not steal trap ownership from an ancestor, so a non-modal popover inside a
dialog does not disable the dialog trap.

When a dismissable layer from `useDismissableLayer` (such as a portaled
`GhostPopover`) is stacked **above** the trapped scope's own layer and focus sits
inside that upper layer (and outside the trapped scope's container), the trapped
scope ignores both `Tab` and `focusin` recovery so focus can move freely inside
the popover instead of being pulled back to the dialog. Inline layers contained
inside the scope (`portal=false`) and dismissable layers stacked below the scope
do not bypass the trap.

### Why `trappedStack` is module-level

`trappedStack` is intentionally a module-level stack (per loaded copy of
`@ghostvue/vue`) rather than an isolated per-app `provide`/`inject` context:

- **Document-global focus:** A browser document has one `document.activeElement`.
  If separate Vue apps on the same page held independent stacks, concurrent
  trapped scopes would both treat themselves as topmost and fight over focus.
- **Zero-provider contract:** Standalone `useFocusScope` calls and components
  coordinate automatically without requiring `app.use(GhostVue)` or a root
  provider component, matching `layerStack` in [ADR 0011](../adr/0011-overlay-primitives.md)
  and scroll-lock / inert ref-counting in [ADR 0012](../adr/0012-modal-overlays.md).

To prevent common global-stack failure modes:

- **Nesting order across portals:** `useFocusScope` pairs DOM `contains()` checks
  with Vue `provide`/`inject` ancestor IDs so child trapped scopes stay above
  parents even when both teleport into `document.body` during the same mount.
- **Out-of-order deactivation:** Cleanup removes each scope entry by object
  identity rather than popping from the top, preserving whichever active scope
  remains innermost.
- **Stale disconnected roots (HMR / DOM removal):** Before dispatching `Tab` or
  `focusin`, connected scopes whose root element left the document without Vue
  cleanup are pruned from the top of the stack so an orphaned node cannot wedge
  lower traps, and `document` listeners detach completely once the stack empties.

```ts
const content = useTemplateRef<HTMLElement>('content')

useFocusScope(content, {
  trapped: () => props.modal,
  loop: true,
  autoFocus: true,
  restoreFocus: true,
})
```

## When a surface closes {#closing-surfaces}

Focus follows the logical close, not the end of an exit animation. Dialog, Drawer,
Popover, HoverCard, CommandPalette and DatePicker surfaces can stay in the document
for a moment after they close, while [`GhostPresence`](/specs/presence) lets their
exit motion finish.

1. **Release at the close.** `useFocusScope` and the dismissable layer get a
   container that becomes `null` when the overlay closes, not when its element is
   removed. The next `Escape` or `Tab` then belongs to what is below.
2. **Restore focus in the same update** that makes the exiting surface `inert`,
   never a frame later. If nothing can take it, focus goes to `<body>` in that same
   update, so an app that checks after `nextTick()` does not find it in a surface
   that is only fading out.
3. **Removing the element never moves focus.** The user may be somewhere else by
   then.
4. **Reopening before the exit ends is a new activation.** The scope records the
   focused element again and moves focus in, as on any opening. The exit that was
   interrupted may not move focus or remove the element later.

HoverCard follows the same timing without `useFocusScope`: it never moves focus in,
and returns focus itself if it was inside.

Menus, submenus, selects and comboboxes follow the same rules
([Exits for menus and lists](/specs/presence#menu-list-exits)).

Toasts follow it too, without `useFocusScope`. The viewport returns focus itself when
the toast that holds it is dismissed ([Exit motion](/specs/toast#toast-exit)).

## `useRovingFocus(container, options?)`

APG roving tabindex for one-dimensional composites (tabs, toggle groups,
menus). Descendants that can receive focus become items. The current item has
`tabindex="0"`; the others have `tabindex="-1"`. That DOM mutation is the
widget contract, not a consumer-data leak.

| Option        | Default        | Behavior                                                                            |
| ------------- | -------------- | ----------------------------------------------------------------------------------- |
| `orientation` | `'horizontal'` | `horizontal` uses Left/Right, `vertical` uses Up/Down, `both` uses all four.        |
| `loop`        | `true`         | Wrap at the ends. `false` stays on the edge item.                                   |
| `dir`         | inferred       | `ltr` / `rtl`. When omitted, the container's [computed direction](#text-direction). |

Home and End move to the first and last **enabled** item. Disabled and
`aria-disabled="true"` items are skipped. Horizontal arrows flip in RTL.
Arrow keys inside an input, textarea, select, or contenteditable host are
left to that field.

Arrow, Home, and End keys pressed with Alt, Ctrl, or Meta (Command) are not
handled: focus, tab stops, and `defaultPrevented` stay unchanged so browser,
operating-system, assistive-technology, and application shortcuts (for example
Alt+Left history back or Cmd+Left) keep working. Keys that belong to an IME
composition (`isComposing`, or `keyCode` 229) are ignored the same way. Shift is
not a bail-out: Shift+Arrow, Shift+Home, and Shift+End move like the unmodified
key.

Tab is not handled: the browser already stops once on the `tabindex="0"` item.

```ts
const list = useTemplateRef<HTMLElement>('list')

useRovingFocus(list, {
  orientation: 'vertical',
  loop: true,
  dir: () => props.dir,
})
```

### Text direction {#text-direction}

One rule decides which way horizontal arrow keys go, here and in every
composite whose arrows follow direction:

1. An explicit `dir` prop or option wins when it is `ltr` or `rtl`.
2. Otherwise the keys follow the computed CSS `direction` of the composite's
   root element, read when the key is pressed.

The computed value is what the browser lays out from, so arrows match the
rendered order for a `dir` attribute on the root or any ancestor, for CSS
`direction` with no `dir` attribute, for `dir="auto"`, and for an LTR region
nested in an RTL page. Where CSS `direction` disagrees with the nearest `dir`
attribute, the keys follow CSS. Unless a component renders its `dir` prop as an
attribute, an explicit value changes its keys and not its layout.

Server rendering has no computed direction. It uses an explicit `dir`, then the
`dir` of the nearest [config provider](../components/config-provider.md), then
`ltr`, and so does the first client render. A root that is not in the document has none either, so only its
nearest `dir` attribute is read.

Tree and Slider also render from direction (`data-dir`, thumb centering). They
re-read it after mount, when a `dir` attribute changes on the root or an
ancestor, and on each key press; Slider also re-reads it on pointer input. No
event reports a stylesheet or class change, or new text under `dir="auto"`, so
after one of those the rendered hook updates on the next key press or pointer
input. It never disagrees with the input just handled.

Drawer resolves its side separately, because its content is portaled; see the
[drawer specification](/specs/drawer).

### Items outside the window of a long list {#windowed-items}

**Status:** approved by @zprue743 on 2026-12-25 as merged in
[PR #1098](https://github.com/zprue743/ghostvue/pull/1098).

A list that keeps only part of its items in the DOM must not lose keyboard focus
when the reader scrolls or the data changes. The
[shared contract for long lists](../plans/shared-row-virtualization.md#shared-contract)
owns the rules. For focus they come down to this:

- With roving focus, the active item stays mounted even while focus is outside the
  list, because it is the only Tab stop. With `aria-activedescendant` it stays
  mounted because the attribute must name an element that exists.
- Movement finds its target in the data, mounts it and then focuses it with
  `preventScroll`, in one key press.
- When the active item is removed, focus moves to the next surviving item, or
  else the previous one, but only if the removed item had focus.
- An item that leaves the window is not removed: nothing changes and nothing is
  emitted.

### Menu families keep their own collection policy

DropdownMenu, ContextMenu, and Menubar content do not use `useRovingFocus`.
They share the internal `use-ghost-menu-collection.ts` instead, because menus
add policies a generic roving list must not have: typeahead, Enter/Space item
activation, and Tab dismissal without focus restoration. Folding those into
`useRovingFocus` options would make every tabs/toolbar consumer carry menu
behavior, so the two stay separate even though arrow/Home/End movement looks
alike.

Menu item parts (`*Item`, `*CheckboxItem`, `*RadioItem`) in all three families
share the internal `menu-item-activation.ts` helpers for the steps that are
identical: the consumer `onClick` is never bound natively, disabled items cancel
the click before consumer listeners run, enabled items run the consumer
listener (function or array) first, and checkbox items route Enter/Space through
`click()`. What follows that prefix stays explicit in each part: ordinary and
radio items emit `select` before checking cancellation, radio items commit the
value even when the click is cancelled, and checkbox items toggle only when it
is not. `menu-item-shared-behavior.test.ts` pins this contract for every family.
