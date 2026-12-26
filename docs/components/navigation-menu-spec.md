---
schemaVersion: 1.0.0
component: GhostNavigationMenu
components:
  - GhostNavigationMenu
  - GhostNavigationMenuList
  - GhostNavigationMenuItem
  - GhostNavigationMenuTrigger
  - GhostNavigationMenuContent
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved this specification on 2026-12-25, accepting its decisions as written, after an independent review whose changes were applied. The specification was merged in PR #1086: https://github.com/zprue743/ghostvue/pull/1086. Design approval only; not merge approval of any implementation or release inclusion.'
manifests:
  - packages/vue/manifests/ghost-navigation-menu.manifest.json
  - packages/vue/manifests/ghost-navigation-menu-list.manifest.json
  - packages/vue/manifests/ghost-navigation-menu-item.manifest.json
  - packages/vue/manifests/ghost-navigation-menu-trigger.manifest.json
  - packages/vue/manifests/ghost-navigation-menu-content.manifest.json
  - packages/themes/manifests/ghost-navigation-menu.manifest.json
  - packages/themes/manifests/ghost-navigation-menu-list.manifest.json
  - packages/themes/manifests/ghost-navigation-menu-item.manifest.json
  - packages/themes/manifests/ghost-navigation-menu-trigger.manifest.json
  - packages/themes/manifests/ghost-navigation-menu-content.manifest.json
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

# GhostNavigationMenu specification

> [!IMPORTANT]
> **Status:** Approved for `0.9.0` by zprue743 on 2026-12-25, with the
> [decisions](#navigation-menu-decisions) as written. Design approval only.

## Purpose and user problems

`GhostNavigationMenu` is a row of site links in which some items open a panel with
more links, as in the header of a product or documentation site.

Neither existing answer fits. [`GhostMenubar`](/specs/menubar) is for commands:
its items have menu roles, so a screen reader stops reading them as links and `Tab`
leaves the menu. Links in a `GhostPopover` each open on their own, know nothing of
each other, and do not open on hover. Apps that write their own usually open on
hover only, or close the panel while the pointer is on its way to it.

## Non-goals

- **Commands.** Use `GhostMenubar` or `GhostDropdownMenu`.
- **App navigation in a sidebar.** Use the
  [navigation shell](/specs/navigation-shell).
- **Panels inside panels.**
- **A link part, or knowing the current page.** Links are the app's own, such as
  `RouterLink`, which sets `aria-current` itself.
- **A panel that morphs** from one item's size to the next.
- **Switching to a mobile layout by itself.**

## Public API

Exports from `@ghostvue/vue` and, styled, from `@ghostvue/themes`:
`GhostNavigationMenu`, `GhostNavigationMenuList`, `GhostNavigationMenuItem`,
`GhostNavigationMenuTrigger`, `GhostNavigationMenuContent`. Types: each part's
`Props`, and `GhostNavigationMenuEmits`.

```vue
<GhostNavigationMenu aria-label="Main">
  <GhostNavigationMenuList>
    <GhostNavigationMenuItem value="products">
      <GhostNavigationMenuTrigger>Products</GhostNavigationMenuTrigger>
      <GhostNavigationMenuContent>
        <ul>
          <li><RouterLink to="/billing">Billing</RouterLink></li>
        </ul>
      </GhostNavigationMenuContent>
    </GhostNavigationMenuItem>
    <GhostNavigationMenuItem>
      <RouterLink to="/pricing">Pricing</RouterLink>
    </GhostNavigationMenuItem>
  </GhostNavigationMenuList>
</GhostNavigationMenu>
```

### Props and configuration

`GhostNavigationMenu`:

| Prop              | Type                         | Default        | Contract                                                                                                                                           |
| ----------------- | ---------------------------- | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `modelValue`      | `string \| undefined`        | `undefined`    | The `value` of the open item. `undefined` means none.                                                                                              |
| `defaultValue`    | `string \| undefined`        | `undefined`    | The item that is open at first when uncontrolled.                                                                                                  |
| `orientation`     | `'horizontal' \| 'vertical'` | `'horizontal'` | `vertical` opens panels in place, below their trigger, by click only.                                                                              |
| `openOnHover`     | `boolean`                    | `true`         | Whether a mouse opens panels by hovering. No effect when `vertical`.                                                                               |
| `openDelay`       | `number`                     | `100`          | Milliseconds the pointer rests on a trigger before its panel opens, also when another panel is open.                                               |
| `closeDelay`      | `number`                     | `300`          | Milliseconds after the pointer has left the trigger and panel before it closes.                                                                    |
| `closeOnNavigate` | `boolean`                    | `true`         | Closes the open panel when the user follows a link in the menu or goes back or forward, by the [navigation shell's rule](/specs/navigation-shell). |

| Part      | Prop       | Type      | Contract                                                  |
| --------- | ---------- | --------- | --------------------------------------------------------- |
| `Item`    | `value`    | `string`  | Required when the item has a trigger. Unique in the menu. |
| `Trigger` | `disabled` | `boolean` | Default `false`. A native disabled button.                |

### v-model contracts

`v-model` holds the open item. Once it has held a value, `undefined` means none.
A `v-model` that starts `undefined` is adopted on the first change, without the
warning about switching modes. Moving from one item to another emits once, with
the new value.

### Events, callbacks, slots, and exposed methods

`update:modelValue` only. Each part has a default slot; the trigger's slot receives
`{ open: boolean }`. Each part exposes `element`.

## State model

One item is open at a time, or none.

- **Hover** opens after `openDelay`. **A click** toggles at once.
- **The first click on a panel that hover opened keeps it open**, whenever it
  comes, and it then stays open when the pointer leaves. Without this, a user
  who points and clicks closes what they wanted to open. The next click closes
  it, and hover does not open it again until the pointer has left the trigger.
- **Hover never replaces a panel that contains focus**, and counts only after the
  pointer has moved, so content that moves under a still pointer opens nothing.
- **Keyboard and click openings** ignore pointer leave. They close by the rules
  in [Focus behavior](#navigation-menu-focus), by a press outside the menu, or
  when another item opens.
- **In `vertical`, a press outside and leaving with focus do not close a
  panel.** It is in the page's flow, and closing it on press would move the next
  trigger away from under the finger. It closes by its trigger, `Escape`,
  another item or navigation.
- **An open item that is removed or disabled** closes, and the menu emits
  `undefined`.
- **A `modelValue` that names no item** shows nothing open and emits nothing.

### Moving to the panel

A panel is often wider than its trigger, so the straight way to it crosses the next
trigger. A pointer that is moving toward the open panel does not switch items,
even over another trigger. Resting on that trigger for `openDelay` does.

### Loading, empty, disabled, read-only, and error states

A trigger without content, or with a duplicate `value`, is reported in development.

### Async behavior

None. Timers are cleared on unmount.

## Consumer data

None. Every link must exist somewhere without the panel as well, because panels are
not in the server's HTML while closed.

## Accessibility contract

The APG [Disclosure Navigation
example](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/),
not the menubar pattern.

### Semantics and relationships

- `<nav>` with a list inside. A page with more than one `<nav>` names each with
  `aria-label`; a missing name is reported in development.
- The trigger is a `<button type="button">` with `aria-expanded`, and with
  `aria-controls` while its panel exists.
- The panel is a plain `<div>` right after its trigger. It has no role and no
  `aria-haspopup`. Its links stay links.

### Keyboard interaction

| Key                 | Where            | Behavior                                                                                        |
| ------------------- | ---------------- | ----------------------------------------------------------------------------------------------- |
| `Enter` / `Space`   | Trigger          | Toggles its panel. Focus stays on the trigger.                                                  |
| `Tab` / `Shift+Tab` | Anywhere         | The document's order: trigger, the links of its open panel, next item.                          |
| `Escape`            | Trigger or panel | Closes the panel and puts focus on its trigger. Handled once, so a dialog around it stays open. |

There are no arrow keys. APG calls them optional for this pattern, and they would
suggest a menu.

### Focus behavior {#navigation-menu-focus}

- Focus alone never opens a panel.
- When `horizontal` and focus moves to an element outside an open item, its
  panel closes. Focus stays where the user put it. Losing focus to nothing does
  not count, such as a press on text, on a link in a browser that does not focus
  links, or a switch to another window. A press on another trigger does not
  count either: its click makes the switch, in one update.
- When a panel that contains focus closes for any other reason, focus goes to
  its trigger. If the trigger was removed or disabled, focus goes to the next
  enabled trigger, else the previous one, else the root, which has
  `tabindex="-1"`. This includes following a link inside the app, so focus is not lost with
  the panel. An app that moves focus to the new page's heading does so after
  navigation, and that wins.
- `Escape` also closes a panel opened by hover while focus is elsewhere in the page,
  and then does not move focus (WCAG 2.2 SC 1.4.13).

### Assistive technology expectations

"Main, navigation. List, 2 items. Products, button, collapsed." After opening,
"expanded", and the links are next in reading order.

## Rendering and customization

`data-part="root | list | item | trigger | content"`,
`data-state="open | closed"` on item, trigger and content, and `data-orientation`.

Panels are not in a portal: their place after the trigger is what makes `Tab`
and reading order right. The headless parts set no position. The themed content
uses the same positioning as the popover, in place and without a portal, to put
a panel under its trigger, or across the whole menu with `data-width="full"` on
the content. It keeps it inside the viewport, scrolls it when it is taller than
the space below, and rotates a chevron. A header with `overflow: hidden` would
cut panels off; the guide says so. Motion follows the presence and
reduced-motion rules of other overlays, and moves toward the reading direction
in RTL.

## Environment behavior

### SSR and hydration

A closed panel is not rendered. An item open by default is.

### Mobile and touch

- Touch and pen never open by hover. A tap toggles, and a press outside closes.
- For a narrow screen, an app renders the menu with `orientation="vertical"` in a
  [`GhostDrawer`](/specs/drawer). The guide has the full example.

## Performance

Closed panels cost nothing. One set of document listeners while a panel is open.

## Composition

It uses `useControllableState`, `useGhostPresence`, the dismissable layer for
`Escape` and outside presses, and the navigation shell's link rule. Content
takes any markup: groups with headings, cards, a featured link.

## Decisions {#navigation-menu-decisions}

| Id  | Decision                                                                     | Alternative not taken                                                                        |
| --- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| N1  | Buttons that show links, not menu roles.                                     | `GhostMenubar` for links, which hides that they are links.                                   |
| N2  | Hover helps, and click and keyboard do everything.                           | Hover only, or no hover, which readers of large sites expect.                                |
| N3  | Moving toward the panel does not switch items.                               | Only a longer delay, which makes every switch slow.                                          |
| N4  | Panels stay next to their trigger in the document.                           | One shared viewport or a portal, which breaks `Tab` order and needs focus code to repair it. |
| N5  | A trigger is only a button. A section's own page is a link inside its panel. | A link and an arrow button side by side, which doubles the stops in the row.                 |

## Test plan

| Invariant                              | A violation                                                                                 | Evidence                                                                                     |
| -------------------------------------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| One panel at most is open.             | Two overlapping panels after moving quickly.                                                | Browser test that crosses all triggers at several speeds.                                    |
| Switching items emits once.            | `undefined`, then the new item.                                                             | Unit and browser tests by mouse, touch and keyboard.                                         |
| The panel can be reached diagonally.   | It switches to the neighbor on the way.                                                     | Browser pointer paths to each corner of the panel, in LTR and RTL.                           |
| Point and click leaves the panel open. | Hover opens it and the click closes it.                                                     | Browser click at 0, `openDelay`, twice that and two seconds after entering.                  |
| Every press reaches what was pressed.  | A tap on the next trigger in a drawer does nothing, or a link press closes the panel first. | Browser test with touch in `vertical`, and link presses in WebKit after opening by keyboard. |
| Everything works without hover.        | A panel that only a mouse can open.                                                         | The same tasks by keyboard and by touch.                                                     |
| Focus is never lost with a panel.      | Focus on `<body>` after following a link.                                                   | Browser test with a client-side router, `Escape`, and an item that is removed or disabled.   |

Also: controlled and uncontrolled state, disabled triggers, modified clicks and
links in a new tab, leaving the window with the pointer, a menu in a dialog and in a
drawer, SSR, 320 pixel width, and axe open and closed. Manual NVDA and VoiceOver
checks before `stable`.

## Documentation plan

`docs/components/navigation-menu.md` with a site header, a full-width panel, the
narrow-screen version, and "Navigation menu or menubar?". The menubar page links to
it.

## Compatibility and release impact

Additive. A minor Changeset for `@ghostvue/vue` and `@ghostvue/themes`. Menus and
menubars do not change. Ships as `experimental`.
