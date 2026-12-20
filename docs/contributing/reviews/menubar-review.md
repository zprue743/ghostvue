# Review script: GhostMenubar

Covers `GhostMenubar` (`@ghostvue/vue`, `beta`), including nested menus built
from `GhostSubmenuTrigger` and `GhostSubmenuContent`. Source contracts: the
[menubar specification](/specs/menubar), the item behavior shared with the
[dropdown menu specification](/specs/dropdown-menu), the
[nested-menu specification](/specs/submenu), and the
[APG menubar pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/). The
automated record is `tests/e2e/ghost-menubar-keyboard.spec.ts`.

::: warning No review has run
This is a script, not a record. Nothing below has been tested by a person.
:::

## Setup

- **Revision:** record the commit SHA under review.
- **Playground:** run `pnpm dev` and open the routes below on
  `http://localhost:4173`.
- **Docs site (alternative):** run `pnpm docs:dev` and use the docs routes.

| Example          | Playground route                   | Docs route                                                         |
| ---------------- | ---------------------------------- | ------------------------------------------------------------------ |
| `menubar/basic`  | `/examples.html?id=menubar/basic`  | [Basic use](../../components/menubar.md#basic-use)                 |
| `menubar/themed` | `/examples.html?id=menubar/themed` | [Run editor commands](../../components/menubar.md#editor-commands) |

`menubar/basic` contents: triggers **File** and **Edit**. The **File** menu has
label **File** and items **New** and **Archive (disabled)**. The **Edit** menu
has checkbox **Show hidden files** and radio items **Sort by name** and **Sort
by date** (**Sort by name** starts checked). The bar has no accessible name,
because the specification gives it no default.

`menubar/themed` contents: a bar named **Document actions** with triggers
**File**, **Edit**, and **View**. The **File** menu has **New draft**,
**Duplicate**, child trigger **Export** (child: **PDF**, and grandchild trigger
**Text formats**, portaled, with **Markdown** and **Plain text**), and the
disabled **Publish (read-only)**. The **Edit** menu starts with **Undo**. A
status line below the editor reports the last action.

**Tab destinations.** Before scenarios that press Tab or Shift+Tab, note the
focusable stops before and after the bar. The automated test inserts **Before
bar** and **After bar** buttons for the same purpose.

## Key coverage

| Key          | Scenarios      |
| ------------ | -------------- |
| `Tab`        | A1, A5, N5     |
| `Shift+Tab`  | A1, A6, N5     |
| `ArrowRight` | A2, A3, A4, N1 |
| `ArrowLeft`  | A2, A3, N2, N6 |
| `ArrowDown`  | A5, A6, A7     |
| `ArrowUp`    | A4, A5         |
| `Home`       | A2, A4         |
| `End`        | A2, A4         |
| `Enter`      | A3, A5, N4     |
| `Space`      | A4             |
| `a-z`        | A4             |
| `Escape`     | A3, A4, N3     |

The nested scenarios N1 to N7 also press the submenu keys. The
[dropdown menu script](./dropdown-menu-review.md) lists those keys in full.

## Part A: manual keyboard review

Run with no screen reader. Use a desktop browser with a visible focus
indicator. Every expected result includes "the focus indicator is visible on
the focused element".

### Bar and menus (`menubar/basic`)

**A1. One tab stop.** Focus the stop before the bar. Press `Tab`, `Tab`,
`Shift+Tab`.
Expected: the first `Tab` focuses **File**. The second leaves the bar for the
stop after it. `Shift+Tab` returns to **File**.

**A2. Move along a closed bar.** Press `ArrowLeft`, `ArrowRight`, `End`, `Home`.
Expected focus after each key: **Edit** (wraps), **File** (wraps), **Edit**,
**File**. No menu opens.

**A3. Open and switch menus.** On **File**, press `Enter`. Then `ArrowRight`,
`ArrowLeft`, and `Escape`.
Expected: **File** opens on **New**. `ArrowRight` closes it and opens **Edit**
on **Show hidden files**. `ArrowLeft` returns to the **File** menu on **New**.
`Escape` closes the menu and focuses **File**.

**A4. Open with Space and move inside a menu.** Press `ArrowRight` to reach
**Edit**, then `Space`. Press `Space`, `ArrowUp`, `Home`, `End`, then type `s`.
Then press `Escape`.
Expected: `Space` on the trigger opens **Edit** on **Show hidden files**. The
next `Space` checks it and the menu stays open. Focus then moves to **Sort by
date** (wraps), **Show hidden files**, **Sort by date**, **Show hidden files**.
`Escape` closes the menu and focuses **Edit**.

**A5. Open on the last or first item; Tab out.** On **Edit**, press `ArrowUp`,
then `Enter`. Press `ArrowDown`, then `Tab`.
Expected: `ArrowUp` opens the menu on **Sort by date**. `Enter` selects it,
closes the menu, and focuses **Edit**. `ArrowDown` opens the menu on **Show
hidden files**, and **Sort by date** is checked. `Tab` closes the menu and
moves focus to the stop after the bar.

**A6. Shift+Tab out.** Return to **Edit** (`Shift+Tab` into the bar, then the
arrows if needed). Press `ArrowDown`, then `Shift+Tab`.
Expected: the menu opens on **Show hidden files**. `Shift+Tab` closes it and
moves focus to the stop before the bar.

**A7. Disabled items.** Open **File** with `Enter` and press `ArrowDown`.
Expected: focus stays on **New**, because **Archive (disabled)** is skipped and
**New** is the only enabled item.

**A8. Outside press.** Open a menu, then click an empty, non-focusable area of
the page.
Expected: the menu closes and focus returns to its trigger.

**A9. Pointer switch.** Click **File** to open it, then move the pointer over
**Edit**.
Expected: the **Edit** menu replaces **File** and **Show hidden files** has
focus. Clicking **Edit** afterwards does not close it again.

### Nested menus (`menubar/themed`)

**N1. Forward arrow on a leaf switches menus.** `Tab` into the bar on **File**
and press `Enter`. Press `ArrowDown` twice, `ArrowRight`, then `ArrowRight`
again.
Expected: the menu opens on **New draft**. `ArrowDown` moves to **Duplicate**,
then **Export**. `ArrowRight` opens the **Export** child on **PDF**. The second
`ArrowRight`, on the leaf **PDF**, closes the **File** branch and opens **Edit**
on **Undo**.

**N2. Back arrow from root content switches back.** In the **Edit** menu, press
`ArrowLeft`.
Expected: the **Edit** menu closes and the **File** menu opens on its first
item.

**N3. Escape one level at a time.** Move to **Export**, press `ArrowRight`,
`ArrowDown` to **Text formats**, and `ArrowRight`. Press `Escape` three times.
Expected: the portaled grandchild opens on **Markdown**. Focus then moves to
**Text formats**, then **Export**, then **File** with every menu closed.

**N4. Act from a portaled grandchild.** Open the grandchild again and press
`Enter` on **Markdown**.
Expected: every level closes, focus returns to **File**, and the status line
starts with "Exported Markdown".

**N5. Tab from a portaled grandchild.** Open the grandchild again and press
`Tab`. Repeat and press `Shift+Tab`.
Expected: each key closes every level and leaves the bar for the stop after or
before it.

**N6. Back arrow in a child.** Open **Export** with `ArrowRight` and press
`ArrowLeft`.
Expected: only the child closes and focus returns to **Export**.

**N7. Right-to-left.** In the browser's developer tools, set `dir="rtl"` on the
element with `data-testid="ghost-example-preview"`. Repeat A2, A3, N1, and N2
with the arrows swapped.
Expected: `ArrowLeft` moves to the next trigger and opens children, and
`ArrowRight` moves to the previous trigger and closes children.

## Part B: screen-reader sessions

Run every scenario once per required pairing: **NVDA + Firefox** (Windows) and
**VoiceOver + Safari** (macOS). Start each scenario with the screen reader in
its default reading mode. Record what is announced in your own words. A
scenario passes when the listed information is announced, in any order.

**B1. Bar entry.** On `menubar/themed`, `Tab` into the bar.
Expected: a menubar named "Document actions" is announced, then **File** as a
menu item with a menu popup, collapsed. On `menubar/basic`, the bar is
announced without a name, as the specification allows.

**B2. Move along the bar.** Press `ArrowRight` and `ArrowLeft`.
Expected: each trigger is announced with its name and collapsed state. NVDA
stays in focus mode while focus is in the bar.

**B3. Open a menu.** On `menubar/basic`, open **File** with `Enter`.
Expected: a menu named "File" is announced and focus lands on **New**,
announced as a menu item. **Archive (disabled)** is not reached by arrows, and
the **File** label is not announced as an item.

**B4. Switch menus.** Press `ArrowRight`.
Expected: the **Edit** menu is announced with its name, and **Show hidden
files** is announced as a checkable menu item with its state.

**B5. State changes.** Toggle **Show hidden files**, then choose **Sort by
date** and reopen the menu.
Expected: the new checked state is announced after the toggle without moving
focus. After reopening, **Sort by date** is announced as checked.

**B6. Close and leave.** Press `Escape`, then reopen and press `Tab`.
Expected: after `Escape`, focus is on the trigger, announced as collapsed.
After `Tab`, the next control after the bar is announced and nothing from the
closed menu is read.

**B7. Nested menus.** On `menubar/themed`, repeat N1, N3, and N4.
Expected: **Export** and **Text formats** are announced as menu items that open
a submenu, with collapsed or expanded state. Each child menu is announced with
its trigger's name. The leaf forward arrow on **PDF** announces the **Edit**
menu and **Undo**. After choosing **Markdown**, the status message is announced
without moving focus, and focus is on **File**.

**B8. Portaled grandchild traversal.** With **Text formats** open, use
`ArrowLeft`, `Escape`, and `Tab`. Then open it again and read past the end of
the **Export** child with the screen reader's reading commands.
Expected: focus returns to **Text formats** after `ArrowLeft` and `Escape`.
Record where the reading commands find the portaled grandchild.

### Conditional pairings

All three conditional pairings in the matrix have a trigger that applies to a
menubar. No exclusion is suggested. The reviewer and zprue743 make the final
call and record it in the review record.

- **JAWS + Chrome.** The matrix requires it for virtual-cursor and forms-mode
  interactions. Focus moves from the virtual cursor into a `role="menubar"`
  widget and then into each menu. Run B1, B2, B6, and B8.
- **VoiceOver + Safari (iOS).** The matrix requires it for mobile overlay and
  focus behavior. Each menu renders in an overlay and focus moves into it.
- **TalkBack + Chrome.** The matrix requires it for overlay dismissal. An
  outside press closes the open menu, and the specification covers touch
  presses.

Touch steps for both mobile pairings: double-tap **File** to open its menu;
swipe through the items; double-tap **Edit** while **File** is open and confirm
the menus switch; double-tap **Show hidden files** and confirm the state change
is announced and the menu stays open; tap outside the menu to close it. On
`menubar/themed`, double-tap **Export** and then **Text formats** and swipe
through the portaled grandchild. Record what the screen reader's dismiss
gesture (VoiceOver two-finger scrub, TalkBack back) does, because the
specification does not define it.

## Review record template

Copy this block into a new file in this directory, for example
`menubar-review-<YYYY-MM-DD>.md`, and fill in the placeholders. Leave this
script unchanged.

```markdown
# Assistive-technology review: GhostMenubar

- **Component:** `GhostMenubar` (`@ghostvue/vue`), with `GhostSubmenuTrigger` and `GhostSubmenuContent` inside it
- **Revision:** `<git-sha-or-package-version>`
- **Review date:** `<YYYY-MM-DD>`
- **Tester:** `<actual tester name / handle>`
- **Coordinator & final sign-off:** zprue743 (`<pending | approved YYYY-MM-DD>`)
- **Script:** docs/contributing/reviews/menubar-review.md

## Manual keyboard review (no screen reader)

| Platform                 | Browser              | Outcome         | Notes                    |
| ------------------------ | -------------------- | --------------- | ------------------------ |
| `<e.g. Windows 11 24H2>` | `<e.g. Firefox 140>` | `<pass / fail>` | `<A1–A9, N1–N7 results>` |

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
- [ ] B1 Bar name and role; first trigger role, popup, and state
- [ ] B2 Trigger names and states along the bar
- [ ] B3 Menu name; focus on the first item; disabled item and label not items
- [ ] B4 Menu switch announced
- [ ] B5 Checkbox and radio state changes announced
- [ ] B6 Escape returns to the trigger; Tab leaves the bar
- [ ] B7 Nested menus, leaf forward switch, status message
- [ ] B8 Portaled grandchild traversal (record where reading commands find it)

## Results and findings

- **Overall outcome:** `<pass / fail>`
- **Summary:** `<Concise summary of what was verified, defects found, and conditional exclusions>`
- **Follow-up issues:** `<None or links to GitHub issues>`
```
