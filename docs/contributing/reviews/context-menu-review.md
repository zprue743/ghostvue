# Review script: GhostContextMenu

Covers `GhostContextMenu` (`@ghostvue/vue`, `beta`), including nested menus
built from `GhostSubmenuTrigger` and `GhostSubmenuContent`. Source contracts:
the [context menu specification](/specs/context-menu), the item behavior shared
with the [dropdown menu specification](/specs/dropdown-menu), the
[nested-menu specification](/specs/submenu), and the
[APG menu pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/). The
automated record is `tests/e2e/ghost-context-menu-keyboard.spec.ts`.

::: warning No review has run
This is a script, not a record. Nothing below has been tested by a person.
:::

## Setup

- **Revision:** record the commit SHA under review.
- **Playground:** run `pnpm dev` and open the routes below on
  `http://localhost:4173`.
- **Docs site (alternative):** run `pnpm docs:dev` and use the docs routes.
- **Keyboard:** `ContextMenu` is the dedicated menu key found on many Windows
  keyboards. Mac keyboards have none, and `Shift+F10` may need the `fn` key.
  Run the `ContextMenu` steps on a keyboard that has the key, or record why
  they were skipped.

| Example               | Playground route                        | Docs route                                                     |
| --------------------- | --------------------------------------- | -------------------------------------------------------------- |
| `context-menu/basic`  | `/examples.html?id=context-menu/basic`  | [Basic use](../../components/context-menu.md#basic-use)        |
| `context-menu/themed` | `/examples.html?id=context-menu/themed` | [Act on a file](../../components/context-menu.md#file-actions) |

`context-menu/basic` contents: a focusable region **Right-click this row for
actions** opens a menu named **Row actions** with label **Row actions**; items
**Edit** and **Archive (disabled)**; checkbox **Show hidden rows**; radio items
**Sort by name** and **Sort by date** (**Sort by name** starts checked).

`context-menu/themed` contents: three focusable file rows (**Q3 launch
brief.md**, **Token audit.csv**, **Release checklist.md**). Each opens a menu
named "Actions for" the file, with a label showing the file name, child trigger
**Open with** (**Preview**, **Editor**), item **Duplicate**, checkbox **Pin to
top**, and child trigger **View**, whose portaled child holds grandchild trigger
**Row density** with radio items **Compact** and **Comfortable**. A status line
below the list reports the last action.

**Tab destinations.** Before scenarios that press Tab or Shift+Tab, close every
menu, focus the trigger, and press Tab and then Shift+Tab to note the stops
after and before it. The automated test inserts **Before menu** and **After
menu** buttons for the same purpose.

## Key coverage

| Key           | Scenarios      |
| ------------- | -------------- |
| `ContextMenu` | A6             |
| `Shift+F10`   | A1, A7, A8, N1 |
| `ArrowDown`   | A2, A6         |
| `ArrowUp`     | A2             |
| `Home`        | A2             |
| `End`         | A2, A6, N2     |
| `a-z`         | A3             |
| `Enter`       | A4, N1, N2     |
| `Space`       | A6             |
| `Escape`      | A5, N3         |
| `Tab`         | A7, N4         |
| `Shift+Tab`   | A8, N4         |

The nested scenarios N1 to N6 also press the submenu keys. The
[dropdown menu script](./dropdown-menu-review.md) lists those keys in full.

## Part A: manual keyboard review

Run with no screen reader. Use a desktop browser with a visible focus
indicator. Every expected result includes "the focus indicator is visible on
the focused element".

### Root menu (`context-menu/basic`)

**A1. Open with Shift+F10.** Focus **Right-click this row for actions** with
`Tab`. Press `Shift+F10`.
Expected: the menu opens at the center of the trigger and **Edit** has focus.

**A2. Rove and wrap.** Press `ArrowDown`, `ArrowUp`, `ArrowUp`, `ArrowDown`,
`End`, `Home`.
Expected focus after each key: **Show hidden rows** (the disabled
**Archive (disabled)** is skipped), **Edit**, **Sort by date** (wraps),
**Edit** (wraps), **Sort by date**, **Edit**.

**A3. Typeahead.** From **Edit**, type `s`. Wait a second, type `s` again, wait,
and type `s` a third time. Then type `a`.
Expected: **Show hidden rows**, then **Sort by name**, then **Sort by date**.
`a` leaves focus where it is, because the only match is disabled.

**A4. Checkbox with Enter.** Move to **Show hidden rows** and press `Enter`.
Expected: the item shows as checked, the menu stays open, and focus stays on
the item.

**A5. Escape.** Press `Escape`.
Expected: the menu closes and focus returns to the trigger.

**A6. Open with the ContextMenu key, toggle and choose with Space.** Press
`ContextMenu`. Press `ArrowDown` and `Space`. Then press `End` and `Space`.
Expected: the menu opens on **Edit**. The first `Space` unchecks **Show hidden
rows** and the menu stays open. The second `Space` selects **Sort by date**,
closes the menu, and returns focus to the trigger.

**A7. Tab leaves the menu.** Press `Shift+F10`, then `Tab`.
Expected: the menu opens on **Edit** with **Sort by date** checked. `Tab`
closes it and moves focus to the stop after the trigger.

**A8. Shift+Tab leaves the menu.** Refocus the trigger, press `Shift+F10`, then
`Shift+Tab`.
Expected: the menu closes and focus moves to the stop before the trigger.

**A9. Pointer open and reopen.** Right-click inside the trigger. Then
right-click at another point inside it, and press `ArrowDown`. Then click the
trigger with the primary button.
Expected: the first right-click opens the menu at the pointer with **Edit**
focused. The second reopens it at the new point and keeps focus in the menu,
so `ArrowDown` moves to **Show hidden rows**. The primary click closes the menu
and focuses the trigger.

**A10. Outside press.** Open the menu, then click an empty, non-focusable area
outside the trigger.
Expected: the menu closes and focus returns to the trigger.

### Nested menus (`context-menu/themed`)

**N1. Open a child and act on the row.** `Tab` to the **Q3 launch brief.md**
row and press `Shift+F10`. Press `ArrowRight`, then `Enter`.
Expected: the menu opens on **Open with**. `ArrowRight` opens its child on
**Preview**. `Enter` closes every level, focus returns to the row, and the
status line reads: Opened "Q3 launch brief.md" in Preview.

**N2. Choose in a portaled grandchild.** Press `Shift+F10`, `End`,
`ArrowRight`, `ArrowRight`, `Enter`.
Expected: `End` moves to **View**. The first `ArrowRight` opens the portaled
child on **Row density**, the second opens the grandchild on **Compact**.
`Enter` selects it, closes every level, and returns focus to the row. The rows
become compact and the status line reads "Row density set to compact."

**N3. Escape one level at a time.** Open the grandchild again as in N2. Press
`Escape` three times.
Expected: focus moves to **Row density**, then **View**, then the row with
every menu closed.

**N4. Tab from a portaled grandchild.** Note the stops around the row. Open the
grandchild again and press `Tab`. Repeat and press `Shift+Tab`.
Expected: each key closes every level. `Tab` moves to the stop after the row
and `Shift+Tab` to the stop before it, not to a position near the menus in the
page.

**N5. Back arrow and arrows with no action.** Open the menu, then press
`ArrowRight` on **Open with**, `ArrowLeft`, `ArrowLeft`, `ArrowDown`, and
`ArrowRight`.
Expected: the child opens, the first `ArrowLeft` closes it and focuses **Open
with**, and the second does nothing in the root menu. `ArrowDown` moves to
**Duplicate**, and `ArrowRight` on that leaf does nothing.

**N6. Right-to-left.** In the browser's developer tools, set `dir="rtl"` on the
element with `data-testid="ghost-example-preview"`. Repeat N1 and N5 with the
arrows swapped.
Expected: `ArrowLeft` opens **Open with** on the left side, and `ArrowRight`
in the child closes it.

## Part B: screen-reader sessions

Run every scenario once per required pairing: **NVDA + Firefox** (Windows) and
**VoiceOver + Safari** (macOS). Start each scenario with the screen reader in
its default reading mode. Record what is announced in your own words. A
scenario passes when the listed information is announced, in any order.

**B1. Trigger.** Move to **Right-click this row for actions** with reading
commands, then with `Tab`.
Expected: the trigger text is announced and it is reachable with `Tab`. The
trigger has no role of its own and carries a menu popup attribute. Whether a
roleless element should carry it is an open question in the specification, so
record whether the screen reader announces a popup.

**B2. Open from the keyboard.** With the trigger focused, press `Shift+F10`. If
the screen reader keeps the key for itself, pass it through (NVDA: `NVDA+F2`,
then `Shift+F10`) and record that. On VoiceOver, also try `VO+Shift+M` and
record what it does.
Expected: a menu named "Row actions" is announced and focus lands on **Edit**,
announced as a menu item. NVDA switches to focus mode on its own.

**B3. Items, states, and structure.** Arrow through the menu.
Expected: **Show hidden rows** is a checkable menu item with its state. **Sort
by name** and **Sort by date** are radio menu items with checked state.
**Archive (disabled)** is not reached by arrows. The **Row actions** label and
the separators are not announced as menu items.

**B4. State changes and close.** Toggle **Show hidden rows**, then choose
**Sort by date**, then press `Escape` after reopening.
Expected: the new checked state is announced after the toggle without moving
focus. After choosing and after `Escape`, focus is back on the trigger and is
announced.

**B5. Tab out.** Open the menu and press `Tab`, then repeat with `Shift+Tab`.
Expected: the next or previous control is announced, and nothing from the
closed menu is read afterwards.

**B6. Pointer open with a screen reader running.** Right-click inside the
trigger.
Expected: the menu and **Edit** are announced as in B2.

**B7. Nested menus.** On `context-menu/themed`, open the menu on **Q3 launch
brief.md** and repeat N1 and N2.
Expected: the menu is named "Actions for Q3 launch brief.md". **Open with**,
**View**, and **Row density** are announced as menu items that open a submenu,
with collapsed or expanded state. Each child menu is announced with its
trigger's name. **Pin to top** is announced as checked (the row starts
pinned). After each choice, the status message is announced without moving
focus, and focus is back on the row.

**B8. Portaled child traversal.** With the portaled **View** child open, use
`ArrowLeft`, `Escape`, and `Tab` as in N3 to N5. Then open it again and read
past the end of the root menu with the screen reader's reading commands.
Expected: focus returns to the right trigger after `ArrowLeft` and `Escape`.
Record where the reading commands find the portaled child.

### Conditional pairings

All three conditional pairings in the matrix have a trigger that applies to
context menus. No exclusion is suggested. The reviewer and zprue743 make the
final call and record it in the review record.

- **JAWS + Chrome.** The matrix requires it for virtual-cursor and forms-mode
  interactions. Opening the menu moves focus from a region read with the
  virtual cursor into a `role="menu"` widget, and `Shift+F10` is a key the
  screen reader may intercept. Run B2, B4, B5, and B8.
- **VoiceOver + Safari (iOS).** The matrix requires it for touch exploration
  and mobile overlay behavior. On touch, the menu opens by long press, renders
  in an overlay, and moves focus into it.
- **TalkBack + Chrome.** The matrix requires it for touch and overlay
  dismissal. The menu opens by long press and closes on an outside press.

Touch steps for both mobile pairings: on `context-menu/basic`, double-tap and
hold the trigger to long-press it and confirm the menu opens once (the
specification suppresses the platform's echo of the same gesture); swipe
through the items; double-tap **Show hidden rows** and confirm the state change
is announced and the menu stays open; tap outside the menu to close it. On
`context-menu/themed`, long-press a row and double-tap **View** to open the
portaled child without a second long press. Record what the screen reader's
dismiss gesture (VoiceOver two-finger scrub, TalkBack back) does, because the
specification does not define it.

## Review record template

Copy this block into a new file in this directory, for example
`context-menu-review-<YYYY-MM-DD>.md`, and fill in the placeholders. Leave this
script unchanged.

```markdown
# Assistive-technology review: GhostContextMenu

- **Component:** `GhostContextMenu` (`@ghostvue/vue`), with `GhostSubmenuTrigger` and `GhostSubmenuContent` inside it
- **Revision:** `<git-sha-or-package-version>`
- **Review date:** `<YYYY-MM-DD>`
- **Tester:** `<actual tester name / handle>`
- **Coordinator & final sign-off:** zprue743 (`<pending | approved YYYY-MM-DD>`)
- **Script:** docs/contributing/reviews/context-menu-review.md

## Manual keyboard review (no screen reader)

| Platform                 | Browser              | Outcome         | Notes                     |
| ------------------------ | -------------------- | --------------- | ------------------------- |
| `<e.g. Windows 11 24H2>` | `<e.g. Firefox 140>` | `<pass / fail>` | `<A1–A10, N1–N6 results>` |

## Environment matrix

| Pairing                  | Requirement | OS version                 | Browser version           | AT version               | Outcome                    | Exclusion rationale / notes |
| ------------------------ | ----------- | -------------------------- | ------------------------- | ------------------------ | -------------------------- | --------------------------- |
| NVDA + Firefox           | Required    | `<e.g. Windows 11 24H2>`   | `<e.g. Firefox 140>`      | `<e.g. NVDA 2025.1>`     | `<pass / fail>`            | `—`                         |
| VoiceOver + Safari       | Required    | `<e.g. macOS 15.4>`        | `<e.g. Safari 18.4>`      | `<e.g. VoiceOver>`       | `<pass / fail>`            | `—`                         |
| JAWS + Chrome            | Conditional | `<OS or N/A>`              | `<Browser or N/A>`        | `<AT or N/A>`            | `<pass / fail / excluded>` | `<Required if excluded>`    |
| VoiceOver + Safari (iOS) | Conditional | `<iOS version or N/A>`     | `<Safari iOS or N/A>`     | `<VoiceOver iOS or N/A>` | `<pass / fail / excluded>` | `<Required if excluded>`    |
| TalkBack + Chrome        | Conditional | `<Android version or N/A>` | `<Chrome Android or N/A>` | `<TalkBack or N/A>`      | `<pass / fail / excluded>` | `<Required if excluded>`    |

## Scenarios tested

- [ ] Name, role, value, and state announcements match the component specification and APG pattern.
- [ ] Keyboard navigation, focus entry, focus trapping (if modal), and focus restoration work with the virtual cursor / screen reader active.
- [ ] Disabled, read-only, invalid/error, loading, and expanded/selected state changes announce as expected.
- [ ] B1 Trigger text and tab stop (record whether a popup is announced)
- [ ] B2 Open with Shift+F10; menu name; focus on the first item
- [ ] B3 Item roles, checked states, disabled item skipped, label and separators not items
- [ ] B4 State changes announced; focus returns to the trigger
- [ ] B5 Tab and Shift+Tab leave the menu
- [ ] B6 Pointer open announced
- [ ] B7 Nested menus, child names, status messages
- [ ] B8 Portaled child traversal (record where reading commands find the child)

## Results and findings

- **Overall outcome:** `<pass / fail>`
- **Summary:** `<Concise summary of what was verified, defects found, and conditional exclusions>`
- **Follow-up issues:** `<None or links to GitHub issues>`
```
