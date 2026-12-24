---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Add `GhostNavigationShell`, the frame around an application: a side rail of links on a wide screen, and a menu button that opens the same links in a drawer on a narrow one. The navigation is written once, in `GhostNavigationShellPanel`; `GhostNavigationShellTrigger` is the menu button and `GhostNavigationShellContent` the page beside the rail.

- The switch is at `md` (48rem) by default, `lg` (64rem), or a length such as `900px`, set with `breakpoint`. In a server-rendered app, the themed stylesheet shows the right layout before the shell mounts for `md` and `lg`.
- Following a link in the drawer, or going back or forward, closes it. This needs no router setup. Turn it off with `:close-on-navigate="false"`.
- Resizing past the breakpoint closes the drawer, frees the page behind it, and moves focus to the rail or the menu button when the focused element goes away.

The components are `experimental`. See the [navigation shell guide](https://ghostvue.dev/components/navigation-shell).
