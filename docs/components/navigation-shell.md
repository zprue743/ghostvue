# GhostNavigationShell

`GhostNavigationShell` is the frame around an application: a side rail of links
beside the page on a wide screen, and a menu button that opens those links in a
drawer on a narrow one. You write the navigation once, and the shell decides
where it goes. Import it from `@ghostvue/themes` for a styled shell.

Teams that bring their own design system can use the same parts from
`@ghostvue/vue`; see
[Advanced: headless composition](#advanced-headless-composition).

<GhostExample id="navigation-shell/themed" />

Try it:

- **Make the window narrow.** Below 48rem (768px) the rail goes away and
  **Menu** appears.
- **Open the menu and pick a page.** The drawer closes and focus returns to
  **Menu**.
- **Open the menu and widen the window.** The drawer gives way to the rail, and
  focus moves there with it.

The example sits inside this page, so it turns off the full-height rail. In an
app the shell fills the window, and the rail stays in view and scrolls on its
own.

## Put it in an app

The shell has four parts:

| Part                          | What it is                                                                                            |
| ----------------------------- | ----------------------------------------------------------------------------------------------------- |
| `GhostNavigationShell`        | The frame. It picks the layout and holds the drawer's state.                                          |
| `GhostNavigationShellPanel`   | The navigation: a rail on a wide screen, a drawer on a narrow one.                                    |
| `GhostNavigationShellTrigger` | The menu button. Put it anywhere in the shell, usually in your header. It is absent on a wide screen. |
| `GhostNavigationShellContent` | The page beside the rail.                                                                             |

```vue
<script setup lang="ts">
import {
  GhostButton,
  GhostNavigationShell,
  GhostNavigationShellContent,
  GhostNavigationShellPanel,
  GhostNavigationShellTrigger,
} from '@ghostvue/themes'
</script>

<template>
  <GhostNavigationShell>
    <GhostNavigationShellPanel>
      <ul>
        <li><RouterLink to="/repos">Repositories</RouterLink></li>
        <li><RouterLink to="/reports">Reports</RouterLink></li>
      </ul>
    </GhostNavigationShellPanel>
    <GhostNavigationShellContent>
      <header>
        <GhostNavigationShellTrigger :as="GhostButton" variant="outline">
          Menu
        </GhostNavigationShellTrigger>
      </header>
      <main><RouterView /></main>
    </GhostNavigationShellContent>
  </GhostNavigationShell>
</template>
```

`label` on the panel names the navigation for assistive technology. It defaults
to `Main navigation`. `messages` on the shell translates that name (`label`), the
menu button (`menu`) and the drawer's close button (`close`). `--ghost-navigation-shell-rail-size` on the shell sets the
width of the rail, `16rem` by default. An element placed directly in the shell,
such as a banner, spans both columns.

If you import from `@ghostvue/themes/components`, load
`@ghostvue/themes/recipes/drawer.css` as well as `navigation-shell.css`. Without
it, the narrow layout's drawer has no styles and opens at the end of the page
instead of over it. See
[opt-in theme CSS](../themes/default.md#opt-in-theme-css).

## Vue Router and Nuxt {#routers}

The shell needs no router setup. In Nuxt, put it in a layout and use `NuxtLink`
and `<slot />` in place of `RouterLink` and `RouterView`. While the drawer is
open it closes when:

- a click or `Enter` follows a link in the panel, including the link to the page
  the user is already on;
- the user goes back or forward in the browser.

It stays open for a link that does not replace this page: one opened in a new
tab with `Ctrl`, `Cmd` or `target="_blank"`, or a download.

`RouterLink` and `NuxtLink` also set `aria-current="page"` on the current link,
so style that attribute to mark it. With plain links, set it yourself.

Some moves do not go through a link in the panel. For these, call `close` from
the panel's slot:

```vue
<GhostNavigationShellPanel v-slot="{ close }">
  <button type="button" @click="signOut().then(close)">Sign out</button>
</GhostNavigationShellPanel>
```

That covers a button that calls `router.push()`, and a link inside a menu,
select or dialog opened from the panel, because those render outside it. A
control that only expands a group should be a `button`. An `<a href="#">` counts
as a link and closes the drawer.

Set `:close-on-navigate="false"` to turn all of this off and drive the drawer
with `v-model:open`.

## Your own close button {#close-as}

`closeAs` on `GhostNavigationShellPanel` renders the drawer's close button with
your element or component. It stays the first Tab stop, gets focus when the
drawer opens, and closes it with Enter, Space or a press. Its text still comes
from the `close` slot, `closeLabel` or `messages.close`.

A solid `GhostButton` is the loudest thing in a drawer. To give it a quieter
look, wrap it in a small component file and pass that to `closeAs`:

```vue
<!-- QuietCloseButton.vue -->
<script setup lang="ts">
import { GhostButton } from '@ghostvue/themes'
</script>

<template>
  <GhostButton variant="ghost" tone="neutral"><slot /></GhostButton>
</template>
```

```vue
<GhostNavigationShellPanel :close-as="QuietCloseButton">
  <!-- links -->
</GhostNavigationShellPanel>
```

Make it a file, not an inline function component: a function component without
declared props passes on only `class`, `style` and the listeners, so the button
would lose the other attributes the shell sets.

The component needs one root that can take focus, and has to pass attributes and
listeners on to it. For a class of your own, write a component whose template is
`<button type="button" class="btn"><slot /></button>`. The themed shell then
only places the button at the end of its row and marks it `data-custom`. There
is no way to leave the button out, because a touch screen reader user needs one.

## Collapse the rail to icons {#icon-rail}

<GhostExample id="navigation-shell/icon-rail" />

The shell does not know which part of a link is its icon, so this is a recipe:

- **A button in the panel** switches the rail. Show it only while the panel's
  slot reports `layout` as `wide`. Its name stays "Collapse navigation" and
  `aria-pressed` says whether it is on.
- **`--ghost-navigation-shell-rail-size`** goes from `16rem` to `4rem`.
- **The link text stays in the page**, inside `GhostVisuallyHidden`, so every
  link keeps its name.
- **A tooltip** shows the name to people who see only the icon. It repeats what
  the link already says, so its text is hidden from screen readers, which would
  otherwise read it twice.
- **The drawer shows full text**, whatever the rail does.

Where you store the choice is up to you. On a server-rendered page the server
has to know it, or the rail jumps after loading: keep it in a cookie, not in
`localStorage`.

## Choose a breakpoint {#choose-a-breakpoint}

`breakpoint` is the window width from which the rail shows:

| Value            | Rail from                                               |
| ---------------- | ------------------------------------------------------- |
| `md` (default)   | `48rem` (768px)                                         |
| `lg`             | `64rem` (1024px)                                        |
| `900px`, `60rem` | That width. Any positive number in `px`, `rem` or `em`. |

The same widths are exported as `ghostNavigationShellBreakpoints`. Any other
value falls back to `md` and logs [GHOST140](../warnings.md#ghost140) in
development.

## Start with the drawer open {#default-open}

`default-open` opens the drawer once, after the shell mounts in the narrow
layout. In the wide layout it does nothing you can see, and narrowing the window
later does not open the drawer. It suits a demo or a test: people rarely want a
page that starts under its menu. Use `v-model:open` to control the drawer.

## Server rendering {#server-rendering}

The server cannot know how wide the window is. It sends both the rail and the
menu button, and the stylesheet shows the right one from the first paint. When
the shell mounts, it removes the other.

The themed stylesheet can do this for `md` and `lg`. It cannot know a custom
width, because CSS cannot read a prop in a media query. With one, a
server-rendered page starts in the narrow layout and jumps to the rail on a wide
screen. Use `md` or `lg` there, or add the wide layout at your own width:

```css
@media (min-width: 900px) {
  .app-shell:not([data-shell-layout]) {
    grid-template-columns: 16rem minmax(0, 1fr);
  }
  .app-shell:not([data-shell-layout]) > .ghost-navigation-shell-panel {
    display: block;
  }
  .app-shell:not([data-shell-layout]) .ghost-navigation-shell-trigger {
    display: none;
  }
}
```

`data-shell-layout` appears when the shell mounts, so these rules stop applying
then. An app that renders only in the browser needs none of this.

## Keep state in the panel {#panel-state}

The rail and the drawer are separate copies of your slot content, created when
they appear and removed when they go away. The drawer's copy is new each time it
opens. Anything the panel should remember, such as which group is expanded or
the text in a filter, belongs in a parent of the shell or a store. So does data
fetching, or it repeats every time the drawer opens.

The panel's slot receives `layout`, either `wide` or `narrow`, when the two
forms should differ.

## Advanced: headless composition

### Basic use

<GhostExample id="navigation-shell/basic" />

The parts from `@ghostvue/vue` bring the behavior and no styles. The example
switches at `900px`, and its style block does three things to copy:

- It lays out the two columns from the same width as `breakpoint`.
- It hides the menu button above that width and the rail below it, so a
  server-rendered page is right before the shell mounts.
- It places the drawer and its backdrop. The shell renders these itself, with
  the classes `ghost-navigation-shell-drawer`, `ghost-navigation-shell-overlay`
  and `ghost-navigation-shell-close`. They also carry the
  [drawer's](./drawer.md) own classes, so an app that already styles its drawers
  gets the same surface. Your `<style scoped>` rules reach all of them.

### Styling hooks

<!-- @generated docs-api:styling/ghost-navigation-shell begin -->

<!-- Source: styling in packages/vue/manifests/ghost-navigation-shell.manifest.json, packages/vue/manifests/ghost-navigation-shell-content.manifest.json, packages/vue/manifests/ghost-navigation-shell-panel.manifest.json, packages/vue/manifests/ghost-navigation-shell-trigger.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component                     | Hook                                    | Description                                                               |
| ----------------------------- | --------------------------------------- | ------------------------------------------------------------------------- |
| `GhostNavigationShell`        | `data-part="root"`                      | The frame around the panel and the content.                               |
| `GhostNavigationShell`        | `data-shell-layout`: `wide`, `narrow`   | Current layout. Absent until the shell has mounted.                       |
| `GhostNavigationShell`        | `data-breakpoint`: `md`, `lg`, `custom` | Which breakpoint the shell uses; custom for a CSS length. Always present. |
| `GhostNavigationShellContent` | `data-part="content"`                   | The page beside the rail.                                                 |
| `GhostNavigationShellPanel`   | `data-part="panel"`                     | The nav element, in the rail and in the drawer.                           |
| `GhostNavigationShellPanel`   | `data-part="close"`                     | The drawer's close button.                                                |
| `GhostNavigationShellPanel`   | `data-shell-layout`: `wide`, `narrow`   | Which form the panel is in. Always present on the nav element.            |
| `GhostNavigationShellTrigger` | `data-part="trigger"`                   | The menu button.                                                          |
| `GhostNavigationShellTrigger` | `data-state="open"`                     | The drawer is open.                                                       |
| `GhostNavigationShellTrigger` | `data-state="closed"`                   | The drawer is closed.                                                     |
| `GhostNavigationShellTrigger` | `data-side`: `start`                    | Edge the drawer opens from. Always start.                                 |

The components on this page also set `[aria-expanded]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-navigation-shell end -->

## API

Inside a [config provider](./config-provider.md), an unset `portalTo` follows the provider, and a teleported
surface carries the provider's `dir`.

<!-- @generated docs-api:vue/ghost-navigation-shell begin -->

<!-- Source: packages/vue/manifests/ghost-navigation-shell.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop              | Type                                    | Default | Description                                                                                                                      |
| ----------------- | --------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `breakpoint`      | `GhostNavigationShellBreakpoint`        | `"md"`  | Viewport width from which the layout is wide: `md` (48rem), `lg` (64rem), or a CSS length in `px`, `rem` or `em`.                |
| `closeOnNavigate` | `boolean`                               | `true`  | Closes the drawer when the user follows a link in it, or goes back or forward in history.                                        |
| `defaultOpen`     | `boolean`                               | `false` | Initial state of the drawer when `open` is omitted. The wide layout has no drawer and resets it.                                 |
| `messages`        | `Partial<GhostNavigationShellMessages>` | —       | Built-in text of the shell's parts. Members you leave out come from the nearest `GhostConfigProvider`, then keep their defaults. |
| `open`            | `boolean`                               | —       | Controlled state of the drawer. Omit for uncontrolled mode.                                                                      |

| Slot      | Slot props                                                                         | Description                                                           |
| --------- | ---------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `default` | `close: () => void`, `layout: GhostNavigationShellLayout \| null`, `open: boolean` | The panel, the content part, and any full-width row such as a banner. |

<!-- @generated docs-api:vue/ghost-navigation-shell end -->

<!-- @generated docs-api:themes/ghost-navigation-shell begin -->

<!-- Source: packages/themes/manifests/ghost-navigation-shell.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostNavigationShell` API, which it forwards.

<!-- @generated docs-api:themes/ghost-navigation-shell end -->

### `GhostNavigationShellTrigger`

<!-- @generated docs-api:vue/ghost-navigation-shell-trigger begin -->

<!-- Source: packages/vue/manifests/ghost-navigation-shell-trigger.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop       | Type                                            | Default    | Description                                         |
| ---------- | ----------------------------------------------- | ---------- | --------------------------------------------------- |
| `as`       | `GhostNavigationShellTriggerElement \| TTarget` | `"button"` | Tag name or component rendered for the menu button. |
| `disabled` | `boolean`                                       | `false`    | Prevents opening the drawer.                        |

| Slot      | Slot props | Description                                  |
| --------- | ---------- | -------------------------------------------- |
| `default` | —          | Button content. Falls back to the text Menu. |

<!-- @generated docs-api:vue/ghost-navigation-shell-trigger end -->

### `GhostNavigationShellPanel`

<!-- @generated docs-api:vue/ghost-navigation-shell-panel begin -->

<!-- Source: packages/vue/manifests/ghost-navigation-shell-panel.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop         | Type                  | Default    | Description                                                                                                                                                                             |
| ------------ | --------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `closeAs`    | `Component \| string` | `"button"` | Element or component of the drawer's close button. A component needs one root that can take focus and passes attributes and listeners on. The themed shell then only places the button. |
| `closeLabel` | `string`              | —          | Text of the drawer's close button. Wins over the shell's `messages.close`. Falls back to 'Close'.                                                                                       |
| `label`      | `string`              | —          | Names the navigation landmark, and the dialog that holds it in the narrow layout. Wins over the shell's `messages.label`. Falls back to 'Main navigation'.                              |
| `portalTo`   | `GhostPortalTarget`   | —          | Where the drawer is teleported. Unused by the rail. When not set, the nearest `GhostConfigProvider` decides, then `'body'`.                                                             |

| Slot      | Slot props                                                | Description                                                                              |
| --------- | --------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `close`   | —                                                         | Content of the drawer's close button. Falls back to `closeLabel`, then `messages.close`. |
| `default` | `close: () => void`, `layout: GhostNavigationShellLayout` | The navigation links and anything else that belongs beside them.                         |

<!-- @generated docs-api:vue/ghost-navigation-shell-panel end -->

### `GhostNavigationShellContent`

<!-- @generated docs-api:vue/ghost-navigation-shell-content begin -->

<!-- Source: packages/vue/manifests/ghost-navigation-shell-content.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop | Type                                            | Default | Description                                                  |
| ---- | ----------------------------------------------- | ------- | ------------------------------------------------------------ |
| `as` | `GhostNavigationShellContentElement \| TTarget` | `"div"` | Tag name or component rendered for the page beside the rail. |

| Slot      | Slot props | Description                                                         |
| --------- | ---------- | ------------------------------------------------------------------- |
| `default` | —          | The page, usually a header with the menu button and a main element. |

<!-- @generated docs-api:vue/ghost-navigation-shell-content end -->

Every part exposes `{ element, focus, blur }`. `element` is `null` while the
part is not rendered.

## Accessibility

- The panel is a navigation landmark. In the drawer it sits inside a modal
  dialog with the same name, which traps focus, makes the page behind it inert,
  and closes with `Escape`.
- The drawer always has a close button, because a touch screen reader user has
  no `Escape` key. Set its text with `messages.close`, or its content with the
  `close` slot.
- Opening the drawer focuses the close button. Mark another element with
  `data-autofocus` to focus that instead.
- Closing returns focus to the menu button, also when your app opened the drawer
  itself with `v-model:open`. If your app moves focus to the new
  page after a route change, that happens later and wins.
- When a resize removes the element that has focus, focus moves to the rail or
  to the menu button. Focus elsewhere in the page does not move.
- Links in the panel are ordinary `Tab` stops, in both layouts.

Screen reader checks with NVDA and VoiceOver have not been recorded yet.

## Specification

See the [GhostNavigationShell specification](/specs/navigation-shell) and
[GhostDrawer](./drawer.md). For a shell that is only CSS, see the
[app shell recipe](../themes/layout.md#app-shell).
