# GhostInlineAlert

`GhostInlineAlert` is inline contextual feedback for errors, warnings, and
recoverable failures near the content they describe. Import it from
`@ghostvue/themes` for the default visual treatment. For headless markup with
your own styles, see
[Advanced: headless composition](#advanced-headless-composition).

## Surface an actionable notice {#workspace-billing-status}

<GhostExample id="inline-alert/billing-notices" />

The billing status card stacks `solid`, `soft`, and `outline` `GhostInlineAlert`
variants from `@ghostvue/themes`, each next to the controls it affects. Actions
sit in `#actions`, so **Retry charge** and **Dismiss** stay in the tab order.
Outline and ghost buttons in a solid notice, and in `danger`, `success` and
`warning` notices of every variant, use the alert's foreground for
their label and focus ring. Outline buttons also use it for the border.
The notices are on the page from first paint, so they keep the default
`announce="off"`. The footer's `role="status"` line reports what each action
did ("Payment retry queued.", "Usage notice dismissed.").
Dismissing the usage notice moves focus to **Restore dismissed**, and
restoring moves it back to **Dismiss**, because each press removes the button
that was pressed.

## Put text in the named slots {#named-slots}

```vue
<GhostInlineAlert tone="danger">
  <template #title>Not possible</template>
  <template #message>The booking already started.</template>
</GhostInlineAlert>
```

Use `#title`, `#message` or both. The alert does not show text that you write
directly between its tags, and `title="…"` is the native tooltip, not a heading.
Development builds log [GHOST290](../warnings.md#ghost290) for text outside the
slots and [GHOST291](../warnings.md#ghost291) for an alert with neither slot. An
alert with `announce="status"` or `"alert"` may start without them, because a
live region has to exist before its text changes. With a `title` attribute they
log GHOST291 too.

## Announce changes in place {#live-regions}

Set `announce` to `status` or `alert` only when copy **appears or changes after
mount** — for example after a failed save or a delayed load error. Do not use
live semantics for copy that is present in the initial HTML with no later
change unless you intentionally want a mount announcement.

| `announce` | Role on root | Typical use                                       |
| ---------- | ------------ | ------------------------------------------------- |
| `off`      | (none)       | Static contextual feedback present on first paint |
| `status`   | `status`     | Recoverable or informational updates              |
| `alert`    | `alert`      | Urgent errors needing immediate attention         |

<GhostExample id="inline-alert/feed-status" />

Three coastal feeds refresh in parallel. One alert with `announce="status"`
stays mounted for the whole refresh, and its title and message change in place:
"Checking 3 feeds…", then "Harbor buoy is unavailable" when one feed fails, then
"Retrying harbor buoy…" and "All 3 feeds are up to date". Press the footer
button to walk each response. Because the live region exists before its text
changes, each update is announced politely; mounting a new alert per phase can
drop announcements. Changing `tone` on the same alert keeps the region.

The saved buoy reading stays visible while its feed is down, and the other
feeds update beside it. Each reading's age ("Updated just now", "Saved 18 min
ago") sits outside the alert, so routine age changes are not announced. For an
urgent failure that needs immediate attention, use `announce="alert"` instead.

## Tones and variants {#themed-use}

<GhostExample id="inline-alert/themed" />

<!-- @generated docs-api:themes/ghost-inline-alert begin -->

<!-- Source: packages/themes/manifests/ghost-inline-alert.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostInlineAlert` API, which it forwards:

| Prop      | Type                                                          | Default     | Description                                                                                                                                                                           |
| --------- | ------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `variant` | `'solid' \| 'soft' \| 'outline' \| 'ghost'`                   | `"soft"`    | Visual treatment. The default omits data-variant.                                                                                                                                     |
| `tone`    | `'accent' \| 'neutral' \| 'danger' \| 'success' \| 'warning'` | `"neutral"` | Semantic color intent, independent of variant and not a status enum. success and warning use the status tokens, as on GhostBadge; there is no info tone. The default omits data-tone. |

<!-- @generated docs-api:themes/ghost-inline-alert end -->

Behavioral props (`announce`, `headingLevel`, `as`) pass through to the unstyled
component. Defaults omit `data-variant` and `data-tone` so CSS treats missing
hooks as `soft` / `neutral`.

### Status tones {#status-tones}

<GhostExample id="inline-alert/status-tones" />

`tone` picks a color, not a status. The title and message say what happened,
and `announce` still decides live-region semantics; `tone` never sets a
`role`. Choose the tone that matches the copy:

- `neutral` for informational notices, such as a planned maintenance window.
- `success` for healthy or completed states.
- `warning` for degraded states, or ones that need attention soon.
- `danger` for failures.
- `accent` for brand emphasis only.

Do not use `accent` to mean success. It follows the brand color, so it turns
purple in Vibrant and is close to `neutral` in Mono. `success` and `warning`
take their colors from the `--ghost-status-success-*` and
`--ghost-status-warning-*` tokens, the same mapping as
[`GhostBadge`](./badge.md#themed-use), so an alert and a badge beside it match.
The title and message both use the status foreground. The `solid` variant
swaps the status foreground and background and has no gradient. Outline and
ghost buttons in `#actions` take the alert's text color, as they do in a
danger alert. There is no `info` tone; use `neutral`.

## Icon and close button {#icon-and-close}

<GhostExample id="inline-alert/icon-and-close" />

Put artwork in `#icon` to give it its own column. The title, the message and the
actions line up beside it, and long text does not wrap under it. The icon is
always hidden from assistive technology, even when it has a name of its own, so
the title or the message has to say what it means. No tone has a default icon.

For a close button in the corner, add `data-part="close"` to a button in
`#actions`:

```vue
<GhostButton
  data-part="close"
  icon-only
  variant="ghost"
  size="sm"
  aria-label="Dismiss storage notice"
  @click="dismiss"
>
  <GhostIcon :path="close" />
</GhostButton>
```

- The themed recipe places it and keeps the text clear of it. Write it as the last
  action, so it also comes last in reading and Tab order.
- The corner has room for an icon-only button of size `sm` or `md`. Leave a button
  with a text label in the row with the other actions.
- The alert hides nothing by itself and emits no event. Hide it with your own
  `v-if`, and move focus to an element that stays before the button is gone, as
  the example does with **Show all notices**.

## Table and mutation failures

Use above or inside a table region for load and mutation failures. Keep actions
in `#actions` so retry controls stay keyboard reachable.

<GhostExample id="inline-alert/table-error" />

## When not to use it

- **Global or transient feedback.** Use [`GhostToast`](./toast.md) with
  `GhostToastProvider` and `useGhostToast`.
- **Field validation errors.** Use `GhostFieldError` inside `GhostField`.
- **Always-on page chrome with `announce="alert"`.** That spuriously announces
  on every visit. Keep `announce="off"` for static copy.

## Accessibility

- Prefer `announce="off"` for copy present on first paint.
- Use `announce="alert"` when an error appears after an async action.
- Use `announce="status"` for recoverable informational updates after load.
- Interactive controls belong in `#actions`; the root is not focusable.

Specification: [GhostInlineAlert specification](/specs/inline-alert).

## Advanced: headless composition {#advanced-headless-composition}

For teams that bring their own design system, the headless `GhostInlineAlert`
from `@ghostvue/vue` renders the same parts and live-region roles with no
styles.

### Basic use {#basic-use}

<GhostExample id="inline-alert/basic" />

The root is a native `div` by default. Use `as="section"` when the alert is a
named landmark with a title. Static copy uses `announce="off"` (the default) so
assistive technology reads it in document order without a live-region
announcement.

<GhostExample id="inline-alert/composable" />

### Headless post-mount alert {#headless-live-region}

<GhostExample id="inline-alert/live" />

The alert mounts with `announce="alert"` after a simulated save failure.

### Styling

The unstyled root uses class `ghost-inline-alert`, `data-part="root"`, and
`data-ghost-inline-alert`. Slot wrappers use `data-part="icon"`, `title`,
`message`, and `actions`. There is no `data-state` hook.

<!-- @generated docs-api:styling/ghost-inline-alert begin -->

<!-- Source: styling in packages/vue/manifests/ghost-inline-alert.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component          | Hook                  | Description                                                                 |
| ------------------ | --------------------- | --------------------------------------------------------------------------- |
| `GhostInlineAlert` | `data-part="root"`    | Outer inline alert container.                                               |
| `GhostInlineAlert` | `data-part="icon"`    | Decorative icon before the title. Rendered only when the icon slot is used. |
| `GhostInlineAlert` | `data-part="title"`   | Heading for the title slot.                                                 |
| `GhostInlineAlert` | `data-part="message"` | Message copy wrapper.                                                       |
| `GhostInlineAlert` | `data-part="actions"` | Optional action controls.                                                   |

<!-- @generated docs-api:styling/ghost-inline-alert end -->

## API

<!-- @generated docs-api:vue/ghost-inline-alert begin -->

<!-- Source: packages/vue/manifests/ghost-inline-alert.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop           | Type                                                        | Default | Description                                                                                                                            |
| -------------- | ----------------------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `announce`     | `GhostInlineAlertAnnounce` `'alert' \| 'off' \| 'status'`   | `"off"` | Live-region behavior. Default `off` for static inline feedback. Use `status` or `alert` only when copy appears or changes after mount. |
| `as`           | `GhostInlineAlertElement` `'div' \| 'section'`              | `"div"` | Root element. Prefer `div` inside table cells.                                                                                         |
| `headingLevel` | `GhostInlineAlertHeadingLevel` `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `3`     | Heading level wrapping the `title` slot.                                                                                               |

| Slot      | Slot props | Description                                                                                                            |
| --------- | ---------- | ---------------------------------------------------------------------------------------------------------------------- |
| `actions` | —          | Optional action controls such as GhostButton. Children stay focusable.                                                 |
| `icon`    | —          | Decorative artwork before the title, always hidden from assistive technology. The title or message says what it means. |
| `message` | —          | Primary supporting copy.                                                                                               |
| `title`   | —          | Optional heading. Rendered as h1–h6 from headingLevel.                                                                 |

<!-- @generated docs-api:vue/ghost-inline-alert end -->

Slots: `#icon`, `#title`, `#message`, `#actions`. Native attributes fall through to the
root. A template ref exposes `element: HTMLElement | null`.

When `#title` is present, `as` is `section`, and `announce` is `off`, the root
receives `aria-labelledby` pointing at the heading id generated by
`useGhostId`.
