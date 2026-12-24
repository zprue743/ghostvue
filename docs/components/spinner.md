# GhostSpinner

`GhostSpinner` is a compact indeterminate loading indicator. Import it from
`@ghostvue/themes` for the default spinning ring. The consumer owns when it
mounts; the primitive does not start, cancel, or announce the result of
asynchronous work. For headless status semantics with your own styles, see
[Advanced: headless composition](#advanced-headless-composition).

## Distinguish syncing from synced {#registry-sync-status}

<GhostExample id="spinner/sync-status" />

While the registry sync runs, a small `GhostSpinner` from `@ghostvue/themes`
sits beside "Syncing registry manifests…". When the job reports back, the
spinner unmounts and an **Up to date** badge and "Registry manifests synced"
replace it, so the pending and finished states look different, not only read
differently. Press **Finish sync** and **Sync again** to walk both phases; the
one button keeps focus throughout.

The spinner's own `role="status"` only speaks while it is mounted, so it cannot
announce that the work finished. Here one visible `role="status"` line stays
mounted and changes its text in place, and the spinner is `aria-hidden` because
that line already names the pending state (see [decorative use](#decorative-use)).
When the spinner is the only status text, give it a `label` instead, as in the
[table refresh](#table-refresh) example.

## Sizes and tones {#themed-use}

<GhostExample id="spinner/themed" />

Importing `GhostSpinner` from `@ghostvue/themes` loads every style it needs. If
you import it from `@ghostvue/themes/components`, also import a palette,
`@ghostvue/themes/base.css`, and `@ghostvue/themes/recipes/spinner.css`. Without
that recipe the spinner is invisible: it has no size and draws no ring. See
[which import each recipe needs](/themes/default#recipe-imports).

Visual props exist only on the themed wrapper:

<!-- @generated docs-api:themes/ghost-spinner begin -->

<!-- Source: packages/themes/manifests/ghost-spinner.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostSpinner` API, which it forwards:

| Prop   | Type                                | Default    | Description                                                                                   |
| ------ | ----------------------------------- | ---------- | --------------------------------------------------------------------------------------------- |
| `tone` | `'accent' \| 'neutral' \| 'danger'` | `"accent"` | Semantic color intent. The default omits data-tone so CSS can treat a missing hook as accent. |
| `size` | `'sm' \| 'md' \| 'lg'`              | `"md"`     | Compact status size. The default omits data-size so CSS can treat a missing hook as md.       |

<!-- @generated docs-api:themes/ghost-spinner end -->

Size scales through `--ghost-control-size-*-font` because
`--ghost-action-spinner-size` is `em`-relative. Color uses
`--ghost-action-*-bg`. Defaults omit `data-size` / `data-tone` so CSS can treat
a missing hook as `md` / `accent`.

Under `prefers-reduced-motion: reduce`, rotation becomes an opacity pulse at
`--ghost-action-spinner-duration` so the ring does not spin and does not flicker
faster than `GhostButton`'s loading indicator.

You can also import the stylesheet and wrap unstyled spinners in `.ghost-theme`
when you want a region of headless components to pick up the defaults. See the
[default theme guide](../themes/default.md).

## Table refresh

Keep loading-state orchestration on the table (or the query that feeds it). The
spinner only names the pending status:

<GhostExample id="spinner/table-refresh" />

`aria-busy` on the table, request cancellation, and the eventual "refreshed" or
error announcement stay outside this primitive. Remount the spinner when a new
"loading" message should be spoken; keep it mounted across a refresh if the
announcement should not repeat.

## Decorative use

When a parent already exposes busy state (a named `GhostButton` with `loading`,
a region with `aria-busy` and its own live text), hide the spinner from
assistive technology:

```vue
<GhostSpinner aria-hidden="true" />
```

Do not also pass a custom `label` in that case; the parent owns the name.

If a surrounding caption already names the pending region, you may still pass
`aria-labelledby` as an author name. Keep `label` set to the message that should
be announced; do not rely on `aria-label` alone, because live regions speak
their contents, not their accessible name.

## Accessibility and environment behavior

Assistive technology encounters a named `status` live region (implicit polite,
atomic). The component adds no keyboard handling and is not focusable, so it
cannot steal focus from a pending button or a refreshing grid.

SSR markup is deterministic from props and attributes. Reduced motion is a CSS
media query, not a client-only JavaScript branch, so server and client agree on
semantics.

Automated checks cannot tell you whether "Loading" is the right copy for the
workflow. Verify announcement timing with a screen reader.

See the [approved GhostSpinner specification](/specs/spinner) for the complete
behavior and compatibility contract.

## Advanced: headless composition {#advanced-headless-composition}

For teams that bring their own design system, the headless `GhostSpinner` from
`@ghostvue/vue` renders the same `status` span with no visuals. Each example
below carries the consumer CSS it needs, using system colors so it works without
a theme.

### Basic use {#basic-use}

<GhostExample id="spinner/basic" />

The root is a `<span role="status">`. The default message is "Loading", rendered
as visually hidden live-region content. Pass `label` when the workflow needs a
more specific status ("Refreshing reports") so page translation tools can see
the copy. Status names come from the author (`aria-label`); announcements come
from this hidden text.

### Composable {#composable}

<GhostExample id="spinner/composable" />

`useGhostSpinner` returns `label` and `rootProps` for a host you already
render.

### Styling without a theme

The unstyled component ships no dimensions or color. Size and color are ordinary
CSS on `.ghost-spinner` (`color`, `font-size`, `inline-size` / `block-size`).
When the default stylesheet is loaded, the ring uses `currentColor` and
`--ghost-action-spinner-*`.

Stable styling hooks are class `ghost-spinner` and `data-part="root"`. There is
no `data-state`; presence of the element is the pending state. The themed wrapper
adds `data-tone` and `data-size` when they are not the defaults:

```css
.ghost-spinner[data-size='sm'] {
  /* Compact status mark. */
}
```

The themed wrapper's `.ghost-themed-scope` span is `display: contents` and is
not a layout surface. Do not target internal wrapper nesting.

Custom graphics are the composable escape hatch: spread `rootProps` onto a host
and render decorative content next to `GhostVisuallyHidden` for the status
message. Do not invent a `pt` passthrough object.

<!-- @generated docs-api:styling/ghost-spinner begin -->

<!-- Source: styling in packages/vue/manifests/ghost-spinner.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component      | Hook               | Description                                                                            |
| -------------- | ------------------ | -------------------------------------------------------------------------------------- |
| `GhostSpinner` | `data-part="root"` | The status span. Presence of the element is the pending state; there is no data-state. |

<!-- @generated docs-api:styling/ghost-spinner end -->

## API

<!-- @generated docs-api:vue/ghost-spinner begin -->

<!-- Source: packages/vue/manifests/ghost-spinner.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop    | Type     | Default     | Description                                                                                                                                             |
| ------- | -------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label` | `string` | `"Loading"` | Status message rendered as visually hidden live-region content. role=status is nameFrom author; contents, not aria-label, are what polite AT announces. |

<!-- @generated docs-api:vue/ghost-spinner end -->

Native attributes and listeners fall through to the status span. There is no
default slot, no v-model, and no exposed ref. The component does not generate an
`id`; pass one as a native attribute when a surrounding `aria-labelledby`
relationship needs it.
