---
schemaVersion: 1.0.0
component: GhostNavigationShell
components:
  - GhostNavigationShell
  - GhostNavigationShellTrigger
  - GhostNavigationShellPanel
  - GhostNavigationShellContent
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved this specification on 2026-12-24, with the changes from an independent review applied. The specification was merged in PR #967: https://github.com/zprue743/ghostvue/pull/967. Design approval only; not merge approval of any implementation or release inclusion. zprue743 approved the 0.9.0 amendment on 2026-12-26, as written in PR #1212: https://github.com/zprue743/ghostvue/pull/1212. Design approval only. zprue743 approved the own close button amendment on 2026-12-27, as written in PR #1327: https://github.com/zprue743/ghostvue/pull/1327. Design approval only.'
manifests:
  - packages/vue/manifests/ghost-navigation-shell.manifest.json
  - packages/vue/manifests/ghost-navigation-shell-trigger.manifest.json
  - packages/vue/manifests/ghost-navigation-shell-panel.manifest.json
  - packages/vue/manifests/ghost-navigation-shell-content.manifest.json
  - packages/themes/manifests/ghost-navigation-shell.manifest.json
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

# GhostNavigationShell specification

> [!IMPORTANT] **Status:** Approved for `0.8.0`. On 2026-12-24 zprue743 approved
> building a navigation shell for that release, as an exception to the direction
> that no new components ship before 1.0, and then approved this contract with
> [decisions](#navigation-shell-decisions) N1 to N8.

> **Amendment (approved 2026-12-26 and implemented):** `defaultOpen` and a recipe for an icon rail are
> specified in the
> [Default open state and rail recipe amendment](#default-open-amendment).

> **Amendment (approved 2026-12-27, not implemented):** `closeAs` makes the drawer's close
> button the app's own button. See [Own close button](#close-as-amendment).

## Purpose and user problems

Most applications have the same frame: a side rail of links beside the page on a
wide screen, and a menu button that opens those links in a drawer on a narrow
one. `GhostNavigationShell` provides that frame. The app writes its navigation
once and the shell decides where it goes.

Today an app builds this from [`GhostDrawer`](/specs/drawer) and its own CSS. A
team building on GhostVue 0.7.0 reported what that costs:

- The navigation is rendered twice, in an `aside` hidden by a media query and
  again inside the drawer, so the two copies must be kept in step.
- The drawer has to be closed by hand when the route changes.
- The breakpoint is chosen and repeated by every app.

Three more problems only show up in use. Widening the window while the drawer is
open leaves a modal over the wide layout. Focus is lost when the rail or the
menu button disappears. A layout chosen in JavaScript flashes on a
server-rendered page.

The shell owns the switch between rail and drawer, the drawer's dialog behavior,
closing after navigation, and focus across the switch. The app owns the links,
which one is current, routing, and everything in the page.

## Non-goals

- **Routing.** The shell does not import a router, read the current route or
  mark the current link. The app sets `aria-current="page"`, which Vue Router
  and Nuxt links already do.
- **Navigation items.** No link, group or badge part, and no data-driven `items`
  prop. The panel takes any content.
- **An icon-only, collapsible or resizable rail**, a rail on the end side, and a
  second rail.
- **A general breakpoint system.** The shell has two named widths for its own
  switch. It adds no viewport composable, responsive props, or breakpoint
  tokens. CSS custom properties cannot be used in a media query, so a token
  could not drive the layout.
- **A `closeOnNavigate` option on `GhostDrawer`.** The behavior belongs to
  navigation, and the shell supplies it.
- **A header, footer or skip link.** These are the app's markup, inside or
  outside the shell.
- **Switching on the size of a container** instead of the viewport.

## Public API

### Parts and exports

Headless exports from `@ghostvue/vue`:

- `GhostNavigationShell`: the frame and its state.
- `GhostNavigationShellTrigger`: the menu button. Rendered only in the narrow
  layout.
- `GhostNavigationShellPanel`: the navigation. A rail in the wide layout, a
  drawer in the narrow one.
- `GhostNavigationShellContent`: the page beside the rail.
- `ghostNavigationShellBreakpoints`: `{ md: '48rem', lg: '64rem' }`, so an app
  can use the same widths in its own code.
- Types: `GhostNavigationShellBreakpoint`, `GhostNavigationShellLayout`, and the
  `Props`, `SlotProps` and `Exposed` types of each part.

Themed exports from `@ghostvue/themes`: the same four components, styled by
`ghost-navigation-shell.css`, which is part of `default.css` and published as
`@ghostvue/themes/recipes/navigation-shell.css`.

```vue
<GhostNavigationShell>
  <GhostNavigationShellPanel label="Main">
    <ul>
      <li><RouterLink to="/repos">Repositories</RouterLink></li>
      <li><RouterLink to="/reports">Reports</RouterLink></li>
    </ul>
  </GhostNavigationShellPanel>
  <GhostNavigationShellContent>
    <header>
      <GhostNavigationShellTrigger>Menu</GhostNavigationShellTrigger>
    </header>
    <main><RouterView /></main>
  </GhostNavigationShellContent>
</GhostNavigationShell>
```

### Types

```ts
/** Named widths, or a CSS length in `px`, `rem` or `em` such as `'900px'`. */
export type GhostNavigationShellBreakpoint =
  'md' | 'lg' | `${number}px` | `${number}rem` | `${number}em`

/** `wide` shows the rail. `narrow` shows the menu button and drawer. */
export type GhostNavigationShellLayout = 'wide' | 'narrow'
```

### Props

#### `GhostNavigationShell`

| Prop              | Type                                    | Default     | Contract                                                                                                                                                                                    |
| ----------------- | --------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `open`            | `boolean \| undefined`                  | `undefined` | Controlled state of the drawer. Omit it and the shell keeps its own state, starting closed.                                                                                                 |
| `defaultOpen`     | `boolean`                               | `false`     | Initial state of the drawer when `open` is omitted. Read once, see [the rules](#navigation-shell-default-open).                                                                             |
| `breakpoint`      | `GhostNavigationShellBreakpoint`        | `'md'`      | Viewport width from which the layout is wide. `md` is `48rem` and `lg` is `64rem`. See [Custom breakpoints](#navigation-shell-custom) for lengths.                                          |
| `closeOnNavigate` | `boolean`                               | `true`      | Closes the drawer when the user follows a link in it or goes back or forward in history.                                                                                                    |
| `messages`        | `Partial<GhostNavigationShellMessages>` | omitted     | Built-in text of the parts: `label`, `menu` and `close`, by the [messages convention](../standards/public-api.md#convention-messages). `label` and `closeLabel` on the panel win over them. |

#### `GhostNavigationShellTrigger`

| Prop       | Type                  | Default    | Contract                                                           |
| ---------- | --------------------- | ---------- | ------------------------------------------------------------------ |
| `as`       | `Component \| string` | `'button'` | Element or component, for example `GhostButton`. As on the drawer. |
| `disabled` | `boolean`             | `false`    | Prevents opening. As on the drawer.                                |

The default slot falls back to `messages.menu`, `Menu`.

#### `GhostNavigationShellPanel`

| Prop         | Type                | Default             | Contract                                                                          |
| ------------ | ------------------- | ------------------- | --------------------------------------------------------------------------------- |
| `label`      | `string`            | `'Main navigation'` | Names the navigation landmark, and the dialog that holds it in the narrow layout. |
| `closeLabel` | `string`            | `'Close'`           | Text of the drawer's close button.                                                |
| `portalTo`   | `GhostPortalTarget` | `'body'`            | Where the drawer is teleported. As on `GhostDrawerContent`. Unused by the rail.   |

Attributes and listeners on the panel go to its `nav` element in both layouts,
so one `class` styles both. A consumer `class` and its `<style scoped>` id reach
the `nav` and the trigger before mount, in the rail and in the drawer.

#### `GhostNavigationShellContent`

| Prop | Type                  | Default | Contract                                                                         |
| ---- | --------------------- | ------- | -------------------------------------------------------------------------------- |
| `as` | `Component \| string` | `'div'` | The element. It is not `main` by default, because it usually holds a header too. |

### Events, slots, and exposed methods

- `GhostNavigationShell` emits `update:open` with `[open: boolean]`, so
  `v-model:open` works.
- `GhostNavigationShellPanel` `close` slot: the content of the drawer's close
  button, for example an icon with visually hidden text. It falls back to
  `closeLabel`, then `messages.close`.
- `GhostNavigationShell` default slot:
  `{ layout: GhostNavigationShellLayout | null, open: boolean, close: () => void }`.
  `layout` is `null` until the shell has mounted. `open` says whether the drawer
  is shown, so it is always `false` in the wide layout.
- `GhostNavigationShellPanel` default slot:
  `{ layout: GhostNavigationShellLayout, close: () => void }`. `layout` says
  which form this content is in and is never `null`.
- Every part exposes `{ element, focus(options?), blur() }`, as drawer parts do.
  `element` is `null` while the part is not rendered.

## State model

The shell has a **layout**, which is not known until it mounts, and an **open**
state that only matters in the narrow layout.

| Layout           | Rail                   | Trigger                | Drawer       |
| ---------------- | ---------------------- | ---------------------- | ------------ |
| Not known yet    | Rendered, shown by CSS | Rendered, shown by CSS | Not rendered |
| `wide`           | Rendered               | Not rendered           | Not rendered |
| `narrow`, closed | Not rendered           | Rendered               | Not rendered |
| `narrow`, open   | Not rendered           | Rendered               | Rendered     |

So once the shell has mounted, the panel's content exists at most once. That
rules out duplicate `id`s and two landmarks with the same name.

- **Open in the wide layout.** There is no drawer to open. When `open` is `true`
  in the wide layout, or the layout becomes wide while the drawer is open, the
  shell sets it to `false` and emits `update:open`. A later switch to narrow
  therefore never opens a drawer the user did not ask for. A controlled parent
  that ignores the event keeps `open` as `true`, and the drawer then shows in
  the narrow layout.
- **Becoming wide while open.** The drawer goes away at once, without its exit
  motion, and releases the scroll lock and background `inert`.
- **State inside the panel.** The rail and the drawer are separate instances of
  the slot content, and the drawer's is new each time it opens. Component state
  in the panel, such as which group is expanded or a filter's text, does not
  carry over. The app keeps that state above the shell if it should. For the
  same reason, a component in the panel mounts and unmounts once on every narrow
  page load, and again each time the drawer opens, so data fetching and
  analytics belong above the shell too.
- **Changing `breakpoint`** re-evaluates the layout.
- **Printing** does not switch the layout, although the page width used by print
  media can cross the breakpoint. The shell ignores changes while print media
  applies.

### Closing on navigation {#navigation-shell-navigate}

With `closeOnNavigate`, the drawer closes when either of these happens while it
is open:

1. A click inside the panel's `nav` reaches a link (`a[href]` or `area[href]`)
   that navigates this page: the primary button or a keyboard activation, no
   `Ctrl`, `Meta`, `Shift` or `Alt`, no `download` attribute, and a `target`
   that is absent, empty or `_self`.
2. The window fires `popstate`, which covers the browser's Back and Forward.

The rule reads the click, not the route, so it needs no router and also closes
when the user picks the page they are already on. Router links call
`preventDefault()` to handle the click themselves, so a prevented click still
counts. That includes `<a href="#" @click.prevent>` used as a toggle, so a
control that expands a group is a `button`. Navigation from code, such as a
button that calls `router.push()`, is not seen: that handler calls `close` from
the slot. The same goes for a link in a menu, select or dialog opened from the
panel and rendered in a portal, because its click never passes through the
`nav`. If a navigation guard cancels the move, the drawer has already closed. An
app that needs different rules sets `closeOnNavigate` to `false` and drives
`v-model:open`.

### Loading, empty, disabled, read-only, and error states

`GhostNavigationShellTrigger` supports `disabled`. A shell without a trigger is
valid: an app may open the drawer through `v-model:open`. An invalid
`breakpoint` string falls back to `md` and logs a development warning. There are
no loading, empty or read-only states.

### Async behavior

None. The shell closes on the click, before an asynchronous route resolves.

## Consumer data

None. The shell takes no collection and does not read the slot content beyond
the link a click landed on.

## Accessibility contract

The drawer follows the APG modal dialog pattern through the drawer's shared
mechanics. The rail is a navigation landmark.

### Semantics and relationships

Wide:

```html
<div
  class="ghost-navigation-shell"
  data-breakpoint="md"
  data-shell-layout="wide"
>
  <nav
    class="ghost-navigation-shell-panel"
    aria-label="Main navigation"
    tabindex="-1"
    data-part="panel"
    data-shell-layout="wide"
  >
    …
  </nav>
  <div class="ghost-navigation-shell-content" data-part="content">…</div>
</div>
```

Narrow and open, with the dialog in the portal:

```html
<div
  role="dialog"
  aria-modal="true"
  aria-label="Main navigation"
  data-side="start"
>
  <button type="button" data-part="close">Close</button>
  <nav
    class="ghost-navigation-shell-panel"
    aria-label="Main navigation"
    data-part="panel"
    data-shell-layout="narrow"
  >
    …
  </nav>
</div>
```

- The trigger has the drawer trigger's semantics: `aria-haspopup="dialog"`,
  `aria-expanded` and `aria-controls`.
- The close button is always rendered, because a touch screen reader user has no
  `Escape` key and may not find the backdrop.
- The rail and the drawer are never both exposed. Before mount, the CSS that
  hides one of them uses `display: none`, which also hides it from assistive
  technology.
- The app adds `aria-current="page"` to the current link.

### Keyboard interaction

| Key                 | Where          | Behavior                                                   |
| ------------------- | -------------- | ---------------------------------------------------------- |
| `Enter` / `Space`   | Trigger        | Opens the drawer.                                          |
| `Escape`            | Drawer         | Closes the topmost layer and returns focus to the trigger. |
| `Tab` / `Shift+Tab` | Drawer         | Loops inside the drawer.                                   |
| `Enter`             | Link in drawer | Follows the link, closes the drawer.                       |
| `Enter` / `Space`   | Close button   | Closes the drawer and returns focus to the trigger.        |

Links in the rail are ordinary Tab stops. There is no arrow-key navigation, as
in any list of links, so writing direction does not change the keyboard.

### Focus behavior

- **Opening** moves focus into the drawer: to `[data-autofocus]` when the app
  sets it, otherwise to the close button, which is first.
- **Closing** returns focus to the trigger, including after a link is followed.
  With several triggers, that is the one that was pressed.
  An app that moves focus to the new page after its route resolves does so later
  and wins.
- **When the layout changes** and the switch removes the element that has focus,
  focus moves to the rail's `nav` in the wide layout, or to the trigger, when
  there is one, in the narrow layout. The `nav` has `tabindex="-1"`, so the next
  `Tab` reaches the first link. This covers focus in the drawer, on the trigger,
  in the rail, and in a menu, select or dialog opened from any of them, wherever
  it is rendered. Focus anywhere else does not move.

### Assistive technology expectations

Opening announces "Main navigation, dialog", then the close button. The rail is
listed as the "Main navigation" landmark. Neither has been recorded with a
screen reader yet. The manifests ship as `experimental` with the
assistive-technology status `not-reviewed`.

## Rendering and customization

- Classes: `ghost-navigation-shell`, `ghost-navigation-shell-trigger`,
  `ghost-navigation-shell-panel`, `ghost-navigation-shell-content` and
  `ghost-navigation-shell-close`. The dialog and backdrop carry
  `ghost-navigation-shell-drawer` and `ghost-navigation-shell-overlay` beside
  the drawer's own classes, `ghost-drawer-content` and `ghost-drawer-overlay`.
  An app that already styles its drawers gets the same surface, and can restyle
  this one alone.
- `data-part` hooks: `root`, `trigger`, `panel`, `content`, `close`.
- `data-shell-layout="wide | narrow"` on the root (absent until mounted) and on
  the panel (always present). It is not called `data-layout`, because that is
  the attribute of the [layout utilities](../themes/layout.md), which an app may
  put on the same element.
- `data-breakpoint="md | lg | custom"` on the root.
- `data-state="open | closed"` on the trigger, as on the drawer.

The themed recipe is a two-column grid in the wide layout and one column in the
narrow one. A direct child of the shell that is neither the panel nor the
content, such as a banner, spans both columns. One custom property, set on the
shell, changes the width of the rail: `--ghost-navigation-shell-rail-size`,
`16rem` by default.

The rail is sticky, as tall as the viewport, and scrolls on its own. It uses
surface, border and spacing tokens and adds none. In print the panel and the
trigger are hidden and the content takes the full width. The drawer keeps the
themed drawer's look, motion, reduced-motion and forced-colors rules.

## Environment behavior

### SSR and hydration {#navigation-shell-ssr}

The server cannot know the width, so it renders both the rail and the trigger,
with no `data-shell-layout`, and CSS shows the right one from the first paint.
On mount the shell reads the media query and removes the one that is not in use.
The first client render matches the server, so there is no hydration mismatch
and no layout shift.

The themed recipe carries that CSS for `md` and `lg`. **A headless app supplies
it**, at the width it passes as `breakpoint`:

```css
.ghost-navigation-shell-panel[data-shell-layout='wide'] {
  display: none;
}
@media (min-width: 900px) {
  .ghost-navigation-shell-panel[data-shell-layout='wide'] {
    display: block;
  }
  .ghost-navigation-shell-trigger {
    display: none;
  }
}
```

Without it, a server-rendered page shows both until the shell mounts. A
client-only app does not need it.

Where `matchMedia` does not exist, the layout is `wide`.

### Custom breakpoints {#navigation-shell-custom}

A stylesheet cannot read a prop in a media query, so the themed recipe cannot
know a custom length before the shell mounts. With one, the recipe starts in the
narrow layout and switches on mount. On a server-rendered page that is visible
on wide screens as a layout shift, so the usage page tells server-rendered apps
to use `md` or `lg`. A themed app that needs another width there writes the
recipe's wide rules, grid columns included, in its own media query.

### Mobile and touch

The trigger and the close button take their height from `control.size.*` tokens,
which already grow on a coarse pointer. There is no swipe gesture, as on the
drawer.

## Performance

One `matchMedia` listener per shell. The `popstate` listener exists only while
the drawer is open. The panel's content is rendered at most once after mount.
The drawer's code is loaded with the shell, whichever layout is in use.

## Composition

The shell reuses the drawer's state (`useGhostDrawer`), its trigger mechanics,
`GhostDrawerOverlay`, `GhostDrawerContent` and `GhostDrawerClose`, with
`side="start"` and modal behavior. It adds no focus, dismissal, scroll-lock or
`inert` code, and does not change the drawer's API.

The drawer's context is provided only inside the panel. A `GhostDrawerClose` in
the panel closes the navigation. Drawer parts elsewhere in the page still need
their own `GhostDrawer` and never bind to the shell. The drawer's direction is
the shell root's computed direction, so it opens from the correct edge with or
without a trigger.

This is a narrow change to the
[layout primitives decision](../plans/layout-primitives.md#decisions), which
kept the app shell as a recipe because it had no behavior to own. The switch,
the drawer and the focus rules are behavior. The stack, inline, grid and
three-pane decisions stand, and the app shell recipe stays for apps that want
only CSS.

## Decisions {#navigation-shell-decisions}

| Id  | Decision                                                                                                         | Alternative not taken                                                                                                      |
| --- | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| N1  | Four compound parts, so the menu button can sit in the app's own header.                                         | One component with slots, which would fix where the header goes.                                                           |
| N2  | The navigation is one slot. After mount it is rendered once, as the rail or in the drawer.                       | One element restyled as both, which keeps component state but needs a second copy of the drawer's modal and exit behavior. |
| N3  | CSS picks the first layout, JavaScript takes over on mount.                                                      | JavaScript only, which flashes on server-rendered pages.                                                                   |
| N4  | Two named breakpoints, `md` and `lg`, plus a custom length with the documented limit.                            | A breakpoint API or tokens, which cannot work in a media query.                                                            |
| N5  | Closing follows the link click and browser history, with no router dependency. On by default.                    | Watching the route, which needs a router and misses a click on the current page.                                           |
| N6  | Widening closes the drawer, and focus moves to the rail. Narrowing moves focus from the rail to the menu button. | Leaving both to the app.                                                                                                   |
| N7  | The drawer always has a visible close button.                                                                    | Leaving it to the app, which is easy to forget.                                                                            |
| N8  | A content part that only marks the second column.                                                                | Styling "every child but the panel", which breaks as soon as the app adds a banner.                                        |

## Test plan

- **Unit** (`packages/vue/src/GhostNavigationShell.test.ts`, with a fake
  `matchMedia`): what each layout renders, the panel's content rendered once,
  `open` controlled and uncontrolled, `open` reset in the wide layout, a
  controlled parent that ignores the reset, breakpoint resolution and the
  invalid-value warning, breakpoint changes, print, listener cleanup, every
  condition of the link rule, `popstate`, `closeOnNavigate` off, slot props,
  attribute and scoped-style forwarding in every state, the `close` slot,
  exposed members, parts used outside the shell, and drawer parts outside the
  panel not binding to it.
- **SSR**: the markup before mount, and hydration without a mismatch in both
  layouts.
- **Themes**: the wrappers, the recipe's tokens, full-width print, and that its
  media queries match `ghostNavigationShellBreakpoints`.
- **Browser** (`tests/e2e/navigation-shell.spec.ts`), at 390 and 1280 pixels:
  every key above with real focus, a followed link closing the drawer, a link
  opened in a new tab leaving it open, browser Back, an in-page link that
  scrolls to its target, resizing in both directions with focus in each place,
  including a menu opened from the panel, no leftover scroll lock or `inert`
  after widening, an RTL page and an RTL subtree without a trigger, the
  server-like state before mount, and axe with the drawer open and closed.
- **Types**: the breakpoint type and slot props.
- **Manual, not part of this delivery**: NVDA with Firefox and VoiceOver with
  Safari, needed before the component can become stable.

## Documentation plan

`docs/components/navigation-shell.md` with a themed example, a headless example
at a custom breakpoint with its media rule, and short sections on Vue Router and
Nuxt, server rendering, links in menus, and keeping panel state. The app shell
recipe in `docs/themes/layout.md` and the drawer page link to it.

## Compatibility and release impact

Additive. A minor Changeset for `@ghostvue/vue` and `@ghostvue/themes`.
`GhostDrawer` is unchanged. Apps that import `default.css` receive the new
recipe's rules.

## Default open state and rail recipe amendment {#default-open-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-26 for `0.9.0`**, as written in [PR #1212](https://github.com/zprue743/ghostvue/pull/1212). Implemented for 0.9.0. One small prop and one guide recipe.

### `defaultOpen` {#navigation-shell-default-open}

| Part                   | Prop          | Type      | Default | Contract                                                |
| ---------------------- | ------------- | --------- | ------- | ------------------------------------------------------- |
| `GhostNavigationShell` | `defaultOpen` | `boolean` | `false` | Initial drawer state when `open` is omitted. Read once. |

The [shared conventions](../standards/public-api.md#convention-models), approved after this
specification, say that every model has a default and list this one as a gap to close. The
prop closes it and does no more than `open` starting as `true` does today:

- In the narrow layout the drawer opens after mount, with the usual focus move. The server
  renders it closed.
- In the wide layout it is reset without showing anything, so narrowing the window later does
  not open a drawer, and `update:open` emits `false` once, as for a controlled `open`.

It suits a demo or a test more than an app, since a page that starts under its menu is rarely
wanted.

### A narrow rail with icons {#navigation-shell-icon-rail}

The guide gets an example of a rail that the user can collapse to icons, with what ships:

- a button in the panel, shown only while the slot's `layout` is `'wide'`, with a fixed name
  such as "Collapse navigation" and `aria-pressed`;
- `--ghost-navigation-shell-rail-size` switched between `16rem` and `4rem`;
- link text that stays in the page and is hidden visually with `GhostVisuallyHidden`, so every
  link keeps its name;
- a `GhostTooltip` on each collapsed link, for people who see only the icon. It repeats the
  link's name, so the example checks that a screen reader does not say it twice;
- full text in the drawer, whatever the rail does.

Where the choice is stored is up to the app. To avoid a jump on a server-rendered page it has
to be known to the server, for example in a cookie. Tried in Chromium, Firefox and WebKit.

### Not now {#navigation-shell-not-now}

| Request                   | Why not, and what to use                                                                                                                                                                |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A rail mode as a prop     | The shell does not know which part of a link is its icon. A prop could set only the width, which one CSS variable already does.                                                         |
| Header and footer slots   | The panel and the page take any content, and an element placed directly in the shell spans both columns.                                                                                |
| A rail on the end side    | No app has asked. It also moves the drawer and the reading order, so it waits for a real case.                                                                                          |
| Resizing with the pointer | It needs a separator with keys, limits and storage. That is `GhostSplitter`, approved for `0.9.0`. An app that needs it now can put a splitter in place of the rail in its wide layout. |

### Tests {#default-open-tests}

| Must hold                                      | Broken if                                                 | Evidence                                                                |
| ---------------------------------------------- | --------------------------------------------------------- | ----------------------------------------------------------------------- |
| `defaultOpen` equals `open` starting as `true` | Layout, focus or emitted events differ                    | Vue tests for both, narrow and wide, and a later `open` from the parent |
| It never opens anything in the wide layout     | Narrowing the window later shows the drawer               | Browser test that resizes                                               |
| Server markup does not change                  | Hydration mismatch                                        | SSR test                                                                |
| Collapsed links keep their names               | A link is announced without a name, or as its icon's name | Browser test of the example, both directions and in the drawer; axe     |

### Compatibility and size {#default-open-compatibility}

A minor Changeset for `@ghostvue/vue` and `@ghostvue/themes`. Estimate: 15 B gzip.

## Own close button (approved) {#close-as-amendment}

> [!NOTE]
> **Approved by @zprue743 on 2026-12-27 for `0.10.0`**, as written in
> [PR #1327](https://github.com/zprue743/ghostvue/pull/1327). Design approval only. Not implemented yet: until it is,
> the text above describes the component.

**Problem.** The panel renders the drawer's close button itself. An app can change its
content, but not use its own button component, so it looks unlike the rest of the app or
needs overrides of the recipe. The trigger already has `as` for this.

**Contract.** One prop on `GhostNavigationShellPanel`, headless and themed:

| Prop      | Type                  | Default    | Contract                                                                                     |
| --------- | --------------------- | ---------- | -------------------------------------------------------------------------------------------- |
| `closeAs` | `Component \| string` | `'button'` | Element or component of the drawer's close button. Passed to `GhostDrawerClose` as its `as`. |

```vue
<GhostNavigationShellPanel :close-as="GhostButton">
  <template #close><CloseIcon /><span class="visually-hidden">Close</span></template>
</GhostNavigationShellPanel>
```

- **The component** has one root that can take focus, and passes attributes and
  listeners on to it. That is what [`GhostDrawerClose`](/specs/drawer) asks for today.
- **For a class of its own,** an app writes a component of one line, whose template is
  `<button type="button" class="btn"><slot /></button>`. There is no `closeClass` and no object of
  attributes, by the [shared conventions](../standards/public-api.md). It has to be a component with a
  template: a function component without declared props would pass on only the class,
  the style and the listeners.
- **Content and name** still come from the `close` slot, `closeLabel` or
  `messages.close`.
- **Look.** With `closeAs` the shell recipe only places the button, at the end of its
  row. Color, border, padding, size, hover and focus ring come from the app's component. The
  button gets `data-custom`, which the recipe uses for that. The class
  `ghost-navigation-shell-close` stays on it.
- **Keyboard and screen reader.** Nothing changes. The button is the first Tab stop of the drawer
  and gets focus when it opens. Enter, Space and a press close the drawer, and focus
  returns to the menu button.

**Not added.** A way to leave the button out: a touch screen reader user needs a visible
way to close the drawer. A second component for the button, which every shell would have to place.

**Size.** Measured on a prototype: 10,785 to 10,799 bytes with gzip, plus a few for
`data-custom`. The limit goes from 10,800 to 10,850. The recipe has room.

| Must hold                                      | Broken if                                    | Evidence                                                                          |
| ---------------------------------------------- | -------------------------------------------- | --------------------------------------------------------------------------------- |
| The app's button opens and closes like today's | Focus starts elsewhere, or does not return   | Browser test with `GhostButton` and a wrapper with a class, narrow, three engines |
| It looks as it does outside the shell          | The recipe's padding or color is on it       | Browser test that compares computed styles with the same button beside the shell  |
| Without the prop nothing changes               | The markup or a screenshot differs           | Existing tests and screenshots                                                    |
| It works from the themed panel                 | `closeAs` lands on the `nav` as an attribute | Test of the themed export                                                         |

**Compatibility.** Minor Changesets for both packages.
