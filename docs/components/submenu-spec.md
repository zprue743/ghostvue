---
schemaVersion: 1.0.0
component: GhostSubmenu
components:
  - GhostSubmenu
  - GhostSubmenuTrigger
  - GhostSubmenuContent
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'Maintainer design approval on 2026-11-28: https://github.com/zprue743/ghostvue/pull/511#issuecomment-7242865701. zprue743 approved the 0.9.0 additions on 2026-12-26, as written in PR #1214: https://github.com/zprue743/ghostvue/pull/1214. Design approval only.'
manifests:
  - packages/vue/manifests/ghost-submenu.manifest.json
  - packages/vue/manifests/ghost-submenu-trigger.manifest.json
  - packages/vue/manifests/ghost-submenu-content.manifest.json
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
    applicable: false
    reason: Consumers compose Vue slots and keep ownership of action data.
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

# Component specification for nested menus

This specification records the shared interaction contract for
[#413](https://github.com/zprue743/ghostvue/issues/413).

> **Amendment (approved 2026-12-24):** submenus longer than the window, and
> submenus of a menu that scrolls, are specified in the shared
> [Long menus amendment](/specs/dropdown-menu#long-menus-amendment).

> **Amendment (approved 2026-12-25, implemented):** a submenu stays open while
> the mouse is on its way to it, however slow or diagonal the path; see
> [Pointer travel](#submenu-pointer-travel).

> **Amendment (approved 2026-12-25):** submenus have the exit motion specified in
> [Exits for menus and lists](/specs/presence#menu-list-exits).

> **Approved on 2026-12-26 for 0.9.0, implemented:** themed submenu triggers show a chevron,
> and checked items inside a submenu show their mark.
> See [Additions for 0.9.0](/specs/dropdown-menu#additions-0-9-0) in the
> dropdown menu specification.

## Purpose and user problems

An application can group related commands, such as export formats, into a
child menu. The same composition works inside
[DropdownMenu](/specs/dropdown-menu),
[ContextMenu](/specs/context-menu), or [Menubar](/specs/menubar) while
each host retains its own entry point and focus destination.

## Non-goals

This proposal covers vertical action menus inside the three hosts. Navigation
links that also open a child, arbitrary focusable widgets inside menus, and
consumer-configurable hover timing are outside its scope.

## Public API

- `GhostSubmenu` is a renderless wrapper for one trigger and one content in
  the nearest open menu. It accepts `open?: boolean` for `v-model:open` and
  `defaultOpen?: boolean` (default `false`). It emits
  `update:open(next: boolean)` when an interaction requests a state change.
- `GhostSubmenuTrigger` renders a `button[type="button"]` with
  `role="menuitem"`. Its default slot supplies the label. It accepts
  `disabled?: boolean` (default `false`). A trigger opens its child and has
  no separate selection event.
- `GhostSubmenuContent` renders the vertical `role="menu"` and accepts
  `portal?: boolean` (default `false`) and
  `portalTo?: GhostPortalTarget` (default `'body'` when portaled).
  Its default slot contains the host's existing item, checkbox, radio, group,
  label, and separator parts, or another `GhostSubmenu`. These items keep
  their existing payloads and cancellation rules and act in the nearest menu.

DropdownMenu places the wrapper inside `GhostDropdownMenuContent`.
ContextMenu places it inside `GhostContextMenuContent` and uses
`GhostContextMenuItem` for child commands. Menubar places it inside
`GhostMenubarContent` and uses `GhostMenubarItem` for child commands.

```vue
<GhostDropdownMenu>
  <GhostDropdownMenuTrigger>File actions</GhostDropdownMenuTrigger>
  <GhostDropdownMenuContent>
    <GhostDropdownMenuItem @select="rename">Rename</GhostDropdownMenuItem>
    <GhostSubmenu>
      <GhostSubmenuTrigger>Export</GhostSubmenuTrigger>
      <GhostSubmenuContent>
        <GhostDropdownMenuItem @select="exportPdf">PDF</GhostDropdownMenuItem>
        <GhostDropdownMenuItem @select="exportCsv">CSV</GhostDropdownMenuItem>
      </GhostSubmenuContent>
    </GhostSubmenu>
  </GhostDropdownMenuContent>
</GhostDropdownMenu>
```

## State model

At each level, one child can be visible. Opening a sibling first requests the
current child close. If its controlled owner keeps it open, the sibling does
not take focus or become visible. If several children request an initial
open state together, the first enabled child in parent item order is visible.
The effective state drives ARIA and rendering.

A committed ancestor close removes all descendant surfaces, clears pending
pointer and focus work, and requests any open child models close once.
An uncontrolled child starts closed when that ancestor next opens after a
close. A controlled child may reopen when its ancestor reopens if the owner
still supplies `true`. A programmatically opened child does not move focus.
Keyboard and press entry move focus after the open state commits and the
surface is ready. If the owner declines the request, focus stays on the
trigger. Closing while placement is pending discards the pending focus move.

A disabled trigger has `aria-disabled="true"`, cannot open, and is skipped
by roving and typeahead, matching the existing host items. A child with no
enabled items focuses the named menu surface on keyboard or press entry.
It remains dismissible with the same commands.

## Accessibility contract

The trigger gets a stable ID and `aria-haspopup="menu"`. Set
`aria-expanded` to the effective visibility and `aria-controls` to the child
ID while that target is rendered. The child's `aria-labelledby` points to
the trigger even across a portal. Use visible trigger text or supply an
accessible name for icon-only content. The inline menu follows its trigger
in the same parent menu. A portaled menu is separately named, with the same
focus entry and return. Verify traversal with assistive technology before
approving the portal contract for release. The
[WAI-ARIA APG menu and menubar pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/)
describes inline ownership and the implications of using `aria-owns` for
reading order. Event ownership comes from Vue registration independently of
ARIA relationships.

Each level roves focus among its own enabled items. Only the active level's
current item is eligible as a menu Tab stop while the branch is open.
Menubar has a single top-level Tab stop. Vertical arrows wrap locally,
Home and End move to the first or last eligible item, and typeahead searches
the current level. An active IME composition owns its keys as in the flat menus.

| Interaction                                                              | Focus and visibility                                                                                                                                                                                                                    |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Enter, Space, or forward arrow on an enabled child trigger               | Open the child and focus its first enabled item, or its menu surface if none.                                                                                                                                                           |
| Back arrow in any nested child                                           | Close only that child and focus its trigger.                                                                                                                                                                                            |
| Escape inside a child                                                    | Close the menu containing focus and its descendants. Focus its trigger and leave the parent open.                                                                                                                                       |
| Escape at the host root menu                                             | Close the whole branch. Focus the DropdownMenu trigger, the ContextMenu invoking element, or the owning Menubar trigger.                                                                                                                |
| Tab or Shift+Tab from a menu at any depth                                | Close the branch. Move to the next or previous sequential stop relative to the host trigger or invoking context. A portal target's DOM position does not determine the destination.                                                     |
| Activate a leaf action or radio item                                     | Preserve the host's selection event. If the event is accepted, close the full branch and return focus to the host unless the action moved it to another live control. A prevented selection or a checkbox toggle keeps the branch open. |
| Pointer interaction within an ancestor but outside its open child branch | Close the departed branch. Leave the ancestor open and let the interacted item receive focus or activate normally.                                                                                                                      |
| Pointer interaction outside the whole branch                             | Close all levels. A focusable outside target keeps focus. Otherwise use the host's existing focus restoration policy.                                                                                                                   |

Forward means Right in LTR and Left in RTL. Back is the opposite.
Direction follows the host's effective direction, including across portals
and after collision flips. In DropdownMenu and ContextMenu, forward on a leaf
and back in the root menu have no menu action. In Menubar, forward on a
trigger with a child opens that child first. Forward on a leaf at any depth
switches to the next top-level menu, closes the old branch, and focuses the
new menu's first enabled item. Back inside a child closes that child.
Back from the root content switches to the previous top-level menu.
Horizontal arrows on the bar retain its existing wrap and open-menu switch
behavior. With the branch closed, top-level triggers keep their existing
key bindings.

## Rendering and customization

Place the child at the trigger's inline end and align the block start.
Use the existing floating positioner for viewport collision and flipping.
When neither side has room, as on a phone, the child moves over its parent
menu instead of leaving the screen.
Expose `sub-trigger` and `sub-content` part hooks for the new surfaces
and follow the existing class and style merge conventions. The trigger's
visible indicator can be supplied in the default slot with decorative
graphics hidden from assistive technology.

Mouse hover can open a child without transferring keyboard focus. A short
pointer grace period covers the travel from trigger to child, including a
flipped child and a portal gap. Keep the branch open when the pointer reaches
either surface. Leaving the branch or settling on a sibling closes the old
branch, and a delayed hover cannot reopen it after Escape, outside dismissal,
or a later explicit action. Hover must leave a branch open while focus is
inside it. Pressing the trigger or moving keyboard focus to a sibling still
supports an intentional branch switch.

## Environment behavior

SSR emits stable relationships for rendered content without reading the DOM.
Measure placement and register portal surfaces after mount. On hydration,
unmount, retargeting, or rapid open/close, discard stale registrations
and deferred focus work. Touch and pen can open by pressing the trigger.
Opening a child in ContextMenu does not require a second long press.

## Performance

Item discovery and typeahead operate at the current level. Track open
surfaces for the active path and release references and pointer timers when
that path closes. The implementation must support nesting without a
hard-coded depth limit. Approve behavior against a root, child, and grandchild.

## Composition

Reuse `useGhostMenuCollection` for local roving, activation, and typeahead.
Its current descendant query and event listeners assume flat menus. For
inline children, scope item queries and key/focus processing to the nearest
menu so a bubbled command is handled once. Route existing item actions to
that menu while preserving the host's action behavior.

Use the host's menu context and existing floating, portal, dismissal, and
focus primitives. A child registers its parent menu, trigger element, and
open content element through Vue context. On outside pointer dismissal,
the parent checks the event's composed path against the registered
descendant surfaces as well as its own surface. That keeps a portaled child
inside its branch, lets a click back in a parent close only the departing
child, and leaves unrelated overlays to the existing topmost-layer rules.
An Escape handled inside the branch is consumed once. The contract has no
dependency on overlay motion. An exit effect can keep a surface painted
after close, but the closing menu is already out of navigation and dismissal
routing.

## Test plan

- **All hosts:** Press Enter, Space, both horizontal arrows in LTR and RTL,
  Up/Down, Home/End, a typeahead sequence, and Escape from the child and
  grandchild. Use `toBeFocused()` for each destination and assert
  `aria-expanded`, menu roles and accessible names, and visible ancestor
  and sibling state. Exercise an IME-owned key with the branch open.
  Test Tab and Shift+Tab to real neighboring controls in inline and portaled
  fixtures with the portal at a different document position. Verify an
  enabled sibling remains reachable when the child trigger is disabled.
- **DropdownMenu:** Open from its button, enter the child, Escape twice and
  check the two restoration targets. Toggle a child checkbox, select a
  radio or leaf, and repeat with prevented selection. Assert that clicking
  in portaled child content does not dismiss the root.
- **ContextMenu:** Open by right click, the ContextMenu key, Shift+F10,
  and touch long press. Assert child positioning uses its trigger and
  Escape from the root restores the invoking target. Reopen on another
  context target while a child is open and verify the old branch is gone.
- **Menubar:** Tab into the bar once, open a top-level menu, and use the
  forward key to enter a child. Assert leaf-forward switches to the next
  top-level menu, child-back returns to the parent item, and root-back
  switches top-level menus. Repeat with mirrored arrows in RTL and check
  Tab in both directions from a portaled grandchild.
- **Pointer, races, and rendering:** Cross the gap to a flipped child
  and grandchild. Cross back into the parent, move across competing triggers,
  click an outside focusable target, and dismiss while a hover is pending.
  Assert final focus and visibility after a delayed controlled acceptance
  arrives out of order, after trigger reorder/insertion, and after removing
  the focused item or changing a portal target. Cover SSR hydration and
  unmount with an open branch.
- **Accessibility:** Run axe with all menus closed, root only, root and
  child, and root through grandchild for each host. Exercise inline and
  portaled arrangements. Run the portal and RTL keyboard paths in Chromium,
  Firefox, and WebKit. Check menu and trigger announcements, reading order
  and Escape restoration with NVDA and Firefox, and VoiceOver and Safari.
- **Types and Vue behavior:** Assert the three typed exports and
  `v-model:open` payload. Test uncontrolled reset and controlled refusal,
  disabled and empty branches, sibling competition, item event routing,
  and cleanup without relying on DOM implementation details.

## Documentation plan

Lead each participating host's docs with an executable example of its entry
point and a child action. Document the shared parts once and link to them
from each host. Cover direction, Tab, controlled state and portaling using
complete examples. Keep the existing flat-menu examples usable.

## Compatibility and release impact

The proposal requires an additive Vue API and a Changeset when implementation
ships. Flat menus preserve their item behavior, entry keys and focus
restoration. The first implementation is DropdownMenu in
[#418](https://github.com/zprue743/ghostvue/issues/418), followed by the
remaining hosts in [#419](https://github.com/zprue743/ghostvue/issues/419).
This specification leaves the current runtime and published exports intact.

## Open architectural questions

Reviewers should confirm the shared parts and portal contract, including the
inline default and the Menubar boundary between child navigation and
top-level switching. The proposal selects behavior for each case above.

## Pointer travel (approved) {#submenu-pointer-travel}

> **Approved by @zprue743 on 2026-12-25, implemented.** The text merged in
> [PR #1104](https://github.com/zprue743/ghostvue/pull/1104) is accepted as
> written.

"Rendering and customization" asks for a short grace period that covers the travel
from trigger to child. Today that is a fixed 220 ms. It fails in two cases:

- **A slow hand.** Someone with a tremor, a trackpad or a screen magnifier takes
  longer than 220 ms to cross a gap or the rest of the parent menu. The child
  closes before they reach it.
- **A diagonal path.** The straight line to a child's lower items crosses the
  triggers below its own. Resting 90 ms on another submenu's trigger opens that
  one instead.

### Behavior {#submenu-pointer-travel-rules}

1. **Safe area.** When the mouse leaves the trigger of an open child, the area is
   the triangle between the point where it left and the two ends of the child's
   facing edge. When it leaves the child, the area is the triangle between that
   point and the trigger's facing edge. It uses where both are on screen now, so
   flipped, shifted, scrolled and right-to-left menus need no rule of their own.
2. **On the way, nothing changes.** While the pointer is inside the area and has
   come closer to the facing edge within the last 300 ms, the child and its
   ancestors stay open, and triggers it crosses do not open. The journey as a whole
   has no time limit.
3. **Off the way, today's rules apply.** When the pointer leaves the area, or goes
   300 ms without coming closer, whatever is under it counts as entered at that
   moment. Another submenu's trigger opens after its usual 90 ms delay. Anywhere
   else, the child closes after its usual 220 ms. If the pointer comes back into the
   area, closer to the edge, before that happens, the journey goes on and the pending
   change is dropped. So a hand that slips off the line for a moment loses nothing.
4. **Arrival.** Reaching the child, or its trigger on the way back, ends the
   journey with the child open. It does not close and open again.
5. **Explicit actions win at once.** Escape, a menu key, a press, an outside
   dismissal or an owner that closes the menu ends the journey. Nothing opens or
   closes later because of it.
6. **Mouse only.** Touch and pen open by pressing, as today. Keyboard focus never
   moves because of pointer travel, and a branch that contains focus still stays
   open.
7. **No room.** If the child overlaps its trigger, so that there is no edge ahead of
   the pointer, the 220 ms grace period applies alone.

There is no new prop, event or attribute, and the timing cannot be configured, as
the non-goals say. Movement is tracked only between leaving one surface and the end
of the journey. A menu that is closed or at rest adds no listener or timer.

### Tests {#submenu-pointer-travel-tests}

Playwright moves a real mouse in steps and advances a controlled clock, so no test
sleeps. Each case runs in DropdownMenu, ContextMenu and Menubar, and the first three
also with a flipped child, a portaled child and in RTL.

| Must hold                                      | Broken if                                                                          | Test                                                                                                                                                                 |
| ---------------------------------------------- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A slow crossing reaches the child              | The child closes 220 ms after the pointer leaves the trigger                       | Cross in steps of 2 pixels every 100 ms for at least a second. `aria-expanded` stays `true` at every step                                                            |
| So does the way back                           | The child closes in the gap and opens again on the trigger                         | The same path reversed, with a portal gap. `update:open` is not emitted                                                                                              |
| A diagonal path crosses other triggers         | A trigger on the line opens its own child                                          | Aim at the child's last item across two sibling triggers, spending more than 90 ms on each                                                                           |
| Leaving the path switches promptly             | The area holds the old child open while the user wants a sibling                   | Leave the area onto a sibling trigger. After 90 ms only the sibling's child is open                                                                                  |
| Stopping on the path is a choice               | A pointer resting on a sibling inside the area waits forever                       | Stop on a sibling trigger inside the area. After 390 ms its child is open                                                                                            |
| Escape ends the journey                        | A late timer opens or closes a menu afterwards                                     | Child opened by hover, Escape mid-gap: the whole menu closes and the host trigger has focus, because focus never left the root menu. Advance a second: nothing opens |
| Escape inside the child still closes one level | The journey closes the parent too                                                  | Child opened by a press, pointer in the gap, Escape: only the child closes and its trigger has focus                                                                 |
| A slip off the path is forgiven                | The sibling's timer survives the return                                            | Leave the area onto a sibling for 20 ms, come back and go on: the first child stays open. Repeat right after leaving the trigger, where the area is narrowest        |
| Changes on the way are respected               | A sibling that was disabled or removed mid-journey still opens, or the page errors | Disable, then remove, the crossed trigger and the open trigger mid-journey                                                                                           |
| Nothing is left running                        | A listener or timer outlives the menu                                              | Unmount mid-journey and count document listeners and pending timers                                                                                                  |

The existing hover, keyboard, touch, focus and controlled-refusal tests stay
unchanged and must pass.

### Compatibility {#submenu-pointer-travel-compatibility}

A patch Changeset for `@ghostvue/vue`. Two timings change. A child stays open longer
while the mouse moves toward it. And a mouse that stops inside the safe area switches
or closes up to 300 ms later than today: up to 390 ms instead of 90 on a sibling's
trigger, and up to 520 ms instead of 220 elsewhere. Outside the area nothing changes.

**Alternatives considered.** A longer fixed delay also helps a slow hand, but it
makes every sibling switch slow and still fails for a slower one. A prop for the
delay moves that problem to each app.
