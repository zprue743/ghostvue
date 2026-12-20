# Review script: GhostDropdownMenu and GhostSubmenu

Covers `GhostDropdownMenu` (`@ghostvue/vue`, `beta`) and the nested-menu parts
`GhostSubmenuTrigger` and `GhostSubmenuContent` used inside it. Source
contracts: the [dropdown menu specification](/specs/dropdown-menu),
the [nested-menu specification](/specs/submenu), and the
[APG menu button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menubutton/).
The automated record is `tests/e2e/ghost-dropdown-menu-keyboard.spec.ts`.

::: warning No review has run
This is a script, not a record. Nothing below has been tested by a person.
:::

`GhostSubmenu` is still `experimental` and its root manifest declares no keys.
Its keys live on the trigger and content parts, so this script covers them
here. Record submenu results in the same review, under their own scenario
numbers.

## Setup

- **Revision:** record the commit SHA under review.
- **Playground:** run `pnpm dev` and open the routes below on
  `http://localhost:4173`.
- **Docs site (alternative):** run `pnpm docs:dev` and use the docs routes.

| Example                       | Playground route                                | Docs route                                                                        |
| ----------------------------- | ----------------------------------------------- | --------------------------------------------------------------------------------- |
| `dropdown-menu/basic`         | `/examples.html?id=dropdown-menu/basic`         | [Basic use](../../components/dropdown-menu.md#basic-use)                          |
| `dropdown-menu/nested-export` | `/examples.html?id=dropdown-menu/nested-export` | [Nested actions](../../components/dropdown-menu.md#nested-actions)                |
| `submenu/basic`               | `/examples.html?id=submenu/basic`               | [Headless composition](../../components/submenu.md#advanced-headless-composition) |

`dropdown-menu/basic` contents: trigger **File actions**; label **Actions**;
items **Edit**, **Archive (disabled)**; checkbox **Show hidden files**; radio
items **Sort by name** and **Sort by date** (**Sort by name** starts checked).

`dropdown-menu/nested-export` contents: trigger **Report actions**; item
**Copy report**; child trigger **Export**, whose portaled child holds checkbox
**Include notes** and items **PDF** and **CSV**. A status line below the menu
reports the last action.

`submenu/basic` contents: trigger **Share file**; item **Copy link**; child
trigger **Send to** (child: **Email**, and grandchild trigger **Team** with
**Design** and **Support**); disabled child trigger **Publish to**.

**Tab destinations.** Before scenarios that press Tab or Shift+Tab, close every
menu, focus the trigger, and press Tab and then Shift+Tab to note the stops
after and before it. The automated test inserts **Before menu** and **After
menu** buttons for the same purpose.

## Key coverage

| Manifest | Key          | Scenarios          |
| -------- | ------------ | ------------------ |
| Root     | `Enter`      | A1, A4, A7, A8, B2 |
| Root     | `Space`      | A6, A8             |
| Root     | `ArrowDown`  | A2, A6, A7         |
| Root     | `ArrowUp`    | A2, A8             |
| Root     | `Home`       | A2                 |
| Root     | `End`        | A2                 |
| Root     | `a-z`        | A3                 |
| Root     | `Escape`     | A5, A6             |
| Root     | `Tab`        | A9                 |
| Root     | `Shift+Tab`  | A9                 |
| Trigger  | `Enter`      | S3                 |
| Trigger  | `Space`      | S4                 |
| Trigger  | `ArrowRight` | S1, S6             |
| Trigger  | `ArrowLeft`  | S8 (RTL)           |
| Content  | `ArrowDown`  | S1, S6             |
| Content  | `ArrowUp`    | S1                 |
| Content  | `Home`       | S1                 |
| Content  | `End`        | S1                 |
| Content  | `ArrowLeft`  | S2                 |
| Content  | `ArrowRight` | S8 (RTL)           |
| Content  | `Escape`     | S3, S6             |
| Content  | `Tab`        | S5                 |
| Content  | `Shift+Tab`  | S5                 |

"Trigger" is `ghost-submenu-trigger` and "Content" is `ghost-submenu-content`.

## Part A: manual keyboard review

Run with no screen reader. Use a desktop browser with a visible focus
indicator. Every expected result includes "the focus indicator is visible on
the focused element".

### Root menu (`dropdown-menu/basic`)

**A1. Open with Enter.** Focus **File actions**. Press `Enter`.
Expected: the menu opens below the trigger and **Edit** has focus.

**A2. Rove and wrap.** With the menu open on **Edit**, press `ArrowDown`,
`ArrowUp`, `ArrowUp`, `ArrowDown`, `End`, `Home`.
Expected focus after each key: **Show hidden files** (the disabled
**Archive (disabled)** is skipped), **Edit**, **Sort by date** (wraps),
**Edit** (wraps), **Sort by date**, **Edit**.

**A3. Typeahead.** From **Edit**, type `s`. Wait a second, type `s` again, wait,
and type `s` a third time. Then type `a`.
Expected: **Show hidden files**, then **Sort by name**, then **Sort by date**.
`a` leaves focus where it is, because the only match is disabled.

**A4. Checkbox with Enter.** Move to **Show hidden files** and press `Enter`.
Expected: the item shows as checked, the menu stays open, and focus stays on
the item.

**A5. Escape.** Press `Escape`.
Expected: the menu closes and focus returns to **File actions**.

**A6. Open with Space, checkbox with Space.** Press `Space`. Then `ArrowDown`
and `Space`. Then `Escape`.
Expected: `Space` opens the menu on **Edit**. The second `Space` unchecks
**Show hidden files** and the menu stays open. `Escape` closes it and focus
returns to the trigger.

**A7. Open on the first item and activate.** With the menu closed and the
trigger focused, press `ArrowDown`, then `Enter`.
Expected: the menu opens on **Edit**. `Enter` closes it and focus returns to
**File actions**.

**A8. Open on the last item and choose a radio.** Press `ArrowUp`, then
`Space`. Then press `Enter` to reopen.
Expected: the menu opens on **Sort by date**. `Space` selects it, closes the
menu, and returns focus to the trigger. After reopening, **Sort by date** is
checked and **Sort by name** is not.

**A9. Tab and Shift+Tab leave the menu.** With the menu open, press `Tab`.
Refocus the trigger, press `Enter`, then press `Shift+Tab`.
Expected: each key closes the menu. `Tab` moves focus to the stop after the
trigger and `Shift+Tab` to the stop before it, as noted in setup, even though
the menu content renders at the end of the page.

**A10. Outside press.** Open the menu, then click an empty, non-focusable area
of the page.
Expected: the menu closes and focus returns to **File actions**.

**A11. Modifier keys do not activate.** Open the menu on **Edit**. Press
`Ctrl+Enter` (`Control+Return` on macOS).
Expected: the menu stays open and focus stays on **Edit**.

### Nested menus (`dropdown-menu/nested-export` and `submenu/basic`)

**S1. Open a child with the forward arrow.** On `dropdown-menu/nested-export`,
focus **Report actions** and press `Enter`, then `ArrowDown` to **Export**, then
`ArrowRight`. In the child, press `ArrowDown`, `ArrowDown`, `ArrowDown`,
`ArrowUp`, `End`, `Home`.
Expected: the child opens beside **Export** and **Include notes** has focus.
Focus then moves to **PDF**, **CSV**, **Include notes** (wraps),
**CSV** (wraps), **CSV**, **Include notes**. The parent menu stays open.

**S2. Close a child with the back arrow.** In the child, press `ArrowLeft`.
Expected: only the child closes and focus returns to **Export**.

**S3. Open with Enter, close one level with Escape.** On **Export**, press
`Enter`, then `Escape`, then `Escape` again.
Expected: `Enter` opens the child on **Include notes**. The first `Escape`
closes only the child and focuses **Export**. The second closes the root menu
and focuses **Report actions**.

**S4. Open with Space, toggle, and activate a leaf.** Reopen the root menu, move
to **Export**, and press `Space`. Press `Space` on **Include notes**, then
`ArrowDown` and `Enter`.
Expected: `Space` opens the child. **Include notes** toggles and the child
stays open. `Enter` on **PDF** closes every level, focus returns to **Report
actions**, and the status line reads "Prepared PDF with notes." (or "Prepared
PDF." if notes are off).

**S5. Tab from a portaled child.** Note the stops around **Report actions**.
Open the child again, then press `Tab`. Repeat and press `Shift+Tab`.
Expected: each key closes every level. Focus moves to the stop after or before
**Report actions**, not to a position near the child in the page.

**S6. Deeper levels and a disabled child trigger.** On `submenu/basic`, focus
**Share file** and press `Enter`. Press `ArrowDown` three times. On **Send to**,
press `ArrowRight`, then `ArrowDown` and `ArrowRight`. Press `Escape` three
times.
Expected: the menu opens on **Copy link**. `ArrowDown` moves to **Send to**,
then wraps to **Copy link** (the disabled **Publish to** is skipped), then
**Send to**. `ArrowRight` opens its child on **Email**, `ArrowDown` moves to
**Team**, and `ArrowRight` opens its child on **Design**. Each `Escape` closes
one level: focus moves to **Team**, then **Send to**, then **Share file** with
every menu closed.

**S7. Arrows with no menu action.** On `dropdown-menu/nested-export`, open the
root menu on **Copy report**. Press `ArrowRight`, then `ArrowLeft`.
Expected: nothing opens or closes and focus stays on **Copy report**.

**S8. Right-to-left.** In the browser's developer tools, set `dir="rtl"` on the
element with `data-testid="ghost-example-preview"`. No route renders this
example right-to-left, and the automated test sets the same attribute. Repeat
S1 and S2 with the arrows swapped.
Expected: `ArrowLeft` on **Export** opens the child on the trigger's inline
end (now the left), and `ArrowRight` in the child closes it and focuses
**Export**.

## Part B: screen-reader sessions

Run every scenario once per required pairing: **NVDA + Firefox** (Windows) and
**VoiceOver + Safari** (macOS). Start each scenario with the screen reader in
its default reading mode (NVDA browse mode, VoiceOver cursor following focus).
Record what is announced in your own words. The wording differs between
screen readers. A scenario passes when the listed information is announced,
in any order.

**B1. Trigger.** Move to **File actions** with the screen reader's reading
commands, then with `Tab`.
Expected: name "File actions", role button, collapsed, and an indication that it
opens a menu.

**B2. Open from the screen reader.** Activate the trigger with the screen
reader's own command (NVDA: `Enter` in browse mode; VoiceOver: `VO+Space`).
Expected: a menu named "File actions" is announced and focus lands on **Edit**,
announced as a menu item. NVDA switches to focus mode without a manual
`NVDA+Space`.

**B3. Items, states, and structure.** Arrow through the menu.
Expected: **Show hidden files** is a checkable menu item with its checked
state. **Sort by name** and **Sort by date** are radio menu items with checked
state. **Archive (disabled)** is not reached by arrows. The **Actions** label
and the separators are not announced as menu items.

**B4. State changes.** Toggle **Show hidden files** with `Enter` and `Space`.
Choose **Sort by date**, then reopen the menu.
Expected: the new checked state is announced after each toggle without moving
focus. After reopening, **Sort by date** is announced as checked.

**B5. Close and return.** Press `Escape`. Reopen, then choose **Edit**.
Expected: after each close, focus is on **File actions**, announced as
collapsed. NVDA returns to browse mode on its own.

**B6. Tab out.** Open the menu and press `Tab`, then repeat with `Shift+Tab`.
Expected: the next or previous control is announced, and nothing from the
closed menu is read afterwards.

**B7. Reading order of a closed menu.** With the menu closed, read the page
from the trigger with the screen reader's reading commands.
Expected: no menu items are announced, because closed menus are not rendered.

**B8. Child trigger and child menu.** On `dropdown-menu/nested-export`, open
**Report actions** and move to **Export**. Open it with `ArrowRight`.
Expected: **Export** is announced as a menu item that opens a submenu, with its
collapsed or expanded state. The child is announced as a menu named "Export",
and **Include notes** is announced as a checkable item with its state.

**B9. Portaled child traversal.** With the portaled **Export** child open, use
`ArrowLeft`, `Escape`, and `Tab` as in S2, S3, and S5. Then open the child
again and use the screen reader's reading commands (NVDA browse mode after
`NVDA+Space`, or VoiceOver `VO+Right Arrow`) to read past the end of the parent
menu.
Expected: focus returns to **Export** after `ArrowLeft` and `Escape`, and
**Export** is announced as collapsed. Record where the reading commands find
the child: the child renders at the end of the page, and the nested-menu
specification asks for this traversal to be verified before the portal
contract is approved for release.

**B10. Status message.** Choose **PDF**.
Expected: the status line ("Prepared PDF.", with or without "with notes") is
announced without moving focus, and focus is on **Report actions**.

**B11. Deeper levels.** Repeat S6 on `submenu/basic`.
Expected: each child menu is announced with its trigger's name ("Send to",
"Team"). **Publish to** is not reached by arrows. If reading commands reach it,
it is announced as unavailable.

### Conditional pairings

All three conditional pairings in the matrix have a trigger that applies to
dropdown menus. No exclusion is suggested. The reviewer and zprue743 make the
final call and record it in the review record.

- **JAWS + Chrome.** The matrix requires it for virtual-cursor and forms-mode
  interactions. Every menu here moves focus from a page the screen reader reads
  with its virtual cursor into a `role="menu"` widget, and back again on close.
  Run B2, B5, B6, and B9.
- **VoiceOver + Safari (iOS).** The matrix requires it for mobile overlay and
  focus behavior. The menu content renders in an overlay at the end of the page
  and focus moves into it on open. Use the touch steps below.
- **TalkBack + Chrome.** The matrix requires it for overlay dismissal. An
  outside press closes the menu, and the specification covers touch presses.
  Use the touch steps below.

Touch steps for both mobile pairings: double-tap **File actions** to open the
menu; swipe through the items; double-tap **Show hidden files** and confirm the
state change is announced and the menu stays open; double-tap **Sort by date**
and confirm the menu closes; reopen and tap outside the menu to close it; on
`dropdown-menu/nested-export`, double-tap **Export** and swipe through the
portaled child. The specification does not define what the screen reader's
dismiss gesture (VoiceOver two-finger scrub, TalkBack back) does, so record
what happens rather than marking it pass or fail.

## Review record template

Copy this block into a new file in this directory, for example
`dropdown-menu-review-<YYYY-MM-DD>.md`, and fill in the placeholders. Leave this
script unchanged.

```markdown
# Assistive-technology review: GhostDropdownMenu

- **Component:** `GhostDropdownMenu` (`@ghostvue/vue`), with `GhostSubmenuTrigger` and `GhostSubmenuContent` inside it
- **Revision:** `<git-sha-or-package-version>`
- **Review date:** `<YYYY-MM-DD>`
- **Tester:** `<actual tester name / handle>`
- **Coordinator & final sign-off:** zprue743 (`<pending | approved YYYY-MM-DD>`)
- **Script:** docs/contributing/reviews/dropdown-menu-review.md

## Manual keyboard review (no screen reader)

| Platform                 | Browser              | Outcome         | Notes                     |
| ------------------------ | -------------------- | --------------- | ------------------------- |
| `<e.g. Windows 11 24H2>` | `<e.g. Firefox 140>` | `<pass / fail>` | `<A1–A11, S1–S8 results>` |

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
- [ ] B1 Trigger name, role, collapsed state, and menu popup
- [ ] B2 Open from the screen reader; menu name; focus on the first item
- [ ] B3 Item roles, checked states, disabled item skipped, label and separators not items
- [ ] B4 Checkbox and radio state changes announced
- [ ] B5 Escape and selection return focus to the trigger
- [ ] B6 Tab and Shift+Tab leave the menu
- [ ] B7 Closed menu absent from reading order
- [ ] B8 Child trigger state and child menu name
- [ ] B9 Portaled child traversal (record where reading commands find the child)
- [ ] B10 Status message announced after an action
- [ ] B11 Deeper levels and disabled child trigger

## Results and findings

- **Overall outcome:** `<pass / fail>`
- **Summary:** `<Concise summary of what was verified, defects found, and conditional exclusions>`
- **Follow-up issues:** `<None or links to GitHub issues>`
```
