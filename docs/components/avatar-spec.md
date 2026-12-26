---
schemaVersion: 1.0.0
component: GhostAvatar
components:
  - GhostAvatar
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved the specification on 2026-12-17, together with the rest of the display components family, after an independent spec-versus-shipped review of the reconciled text whose recommended changes were all applied; recorded in PR #890: https://github.com/zprue743/ghostvue/pull/890. Non-blocking unresolved questions stay open. Design approval only; not merge approval of any implementation. zprue743 approved the 0.9.0 amendment on 2026-12-26, as written in PR #1210: https://github.com/zprue743/ghostvue/pull/1210. Design approval only.'
manifests:
  - packages/vue/manifests/ghost-avatar.manifest.json
  - packages/themes/manifests/ghost-avatar.manifest.json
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
unresolvedQuestions:
  - question: 'While the fallback shows, assistive technology reads the derived initials ("AL"), not the full name, and the spoken text changes once the image loads. Should the root expose the resolved alt text (for example role="img" with aria-label) while the fallback shows? This changes accessibility semantics.'
    blocking: false
    reviewer: zprue743
---

# GhostAvatar specification

**Status:** Approved on 2026-12-17 by @zprue743 with the rest of the display components family, after an independent review of the reconciliation (2026-12-15) whose recommended changes were all applied; recorded in [PR #890](https://github.com/zprue743/ghostvue/pull/890).

> **Amendment (approved 2026-12-25, implemented):** initials skip punctuation,
> keep whole characters, and no longer depend on the locale. See
> [`deriveGhostAvatarInitials`](#deriveghostavatarinitials).

> **Amendment (approved 2026-12-26 for `0.9.0`, not implemented yet):** presence dots use the
> badge's dot and corner placement, and the avatar gets no new API. See
> [Groups, presence and shape](#avatar-0-9-0-amendment).

## Purpose and user problems

`GhostAvatar` shows a user or entity image in a compact, circular frame. When
`src` is missing or the image fails to load, the component falls back to
derived initials or custom slot content without shifting layout. DataTable row
headers, comment threads, and account menus need predictable sizing hooks and
accessible names whether the photo loads or not.

## Non-goals

- Clickable avatars, profile links, uploaders, or status badges. Consumers wrap
  the avatar in `GhostButton`, `GhostInteractiveSurface`, or a native link.
- Online/presence indicators, notification counts, or group stacks. Those are
  separate compositions.
- Automatic fetching, caching, or image optimization. The component accepts a
  `src` string and loads it with a client-only probe after mount.
- Gravatar or third-party avatar services. Consumers compute `src`.
- `useGhostId` and `useControllableState`. There is no generated id and no model.

## Public API

### Props and configuration

Headless `@ghostvue/vue` `GhostAvatar` / `useGhostAvatar`:

| Prop   | Type              | Default  | Contract                                                                                                                                                           |
| ------ | ----------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src`  | `string`          | —        | Image URL. When set, the client probes load after mount. Omit for initials-only use; a whitespace-only value counts as omitted.                                    |
| `alt`  | `string`          | —        | Accessible name for the `<img>` when loaded. Falls back to `name` when omitted. Use `""` when the surrounding context names the entity.                            |
| `name` | `string`          | —        | Derives fallback initials (up to two characters from the first two words; punctuation-only words are skipped). Also used, trimmed, as `alt` when `alt` is omitted. |
| `as`   | `'span' \| 'div'` | `'span'` | Root host. Must stay valid HTML phrasing or flow content for the chosen parent.                                                                                    |

Native attributes on the root host fall through. Fallthrough attributes are
applied after the component's own, so a consumer `data-part` or `data-state`
on the root replaces the generated value; do not set them. Named ESM exports:
`GhostAvatar`, `useGhostAvatar`, `deriveGhostAvatarInitials`, and the types
`GhostAvatarProps`, `GhostAvatarElement`, `GhostAvatarImageStatus`,
`GhostAvatarDataState`, `GhostAvatarExposed`, `UseGhostAvatarOptions`,
`GhostAvatarRootProps`, and `GhostAvatarImageProps`.

The root carries class `ghost-avatar`, `data-part="root"`, and `data-state` when
the image pipeline is active:

| `data-state` | When set                                                         |
| ------------ | ---------------------------------------------------------------- |
| `loading`    | `src` is set and the client has not confirmed load or error yet. |
| `loaded`     | `src` loaded successfully.                                       |
| `error`      | `src` failed to load.                                            |

When `src` is omitted, empty, or only whitespace, `data-state` is omitted
and the fallback is shown.

Child parts:

- `data-part="image"` on the `<img>` when `data-state="loaded"`.
- `data-part="fallback"` on the inner fallback host when the image is not shown.

The `<img>` is not in SSR or initial hydration markup until load succeeds, so
server and client both paint the same fallback first.

Themed `@ghostvue/themes` `GhostAvatar` wraps the unstyled component:

| Prop   | Type                   | Default | Contract                                      |
| ------ | ---------------------- | ------- | --------------------------------------------- |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'`  | Square dimensions. Default omits `data-size`. |

The themed wrapper sets `data-size` only for non-default values and scopes CSS
with a `span.ghost-themed-scope` wrapper (`display: contents`). Fallthrough
attributes and the exposed `element` belong to the inner avatar root, not to
that wrapper.

### v-model contracts

There is no model.

### Events, callbacks, slots, and exposed methods

| Slot       | Contract                                                                                      |
| ---------- | --------------------------------------------------------------------------------------------- |
| `fallback` | Custom fallback when the image is not shown. Default content is derived initials from `name`. |

No component-specific events. Native root listeners receive native events.

Template ref exposes:

- `element: HTMLElement | null` — the root host after mount.

### `deriveGhostAvatarInitials`

Exported pure function: splits `name` into whitespace-separated words and drops
words that contain no letter (`\p{L}`), number (`\p{N}`), or emoji
(`\p{Extended_Pictographic}` or a flag), such as a standalone `&`, `+`, `-`,
`/`, or `·`. An initial is one letter, number, or emoji; other characters in the
word are skipped, so `(John) Smith` gives `JS`. The result is the first initial
of each of the first two remaining words, or the first two initials of a single
remaining word (`O'Brien` gives `OB`), uppercased with `toUpperCase()`. Returns
`""` for empty input or when no word remains, so the fallback content decides
what shows.

An initial keeps the code points that belong to it: combining marks (a
decomposed `E\u0301ric` keeps its accent), emoji modifiers and variation
selectors, emoji joined with a zero-width joiner, both halves of a flag, and the
tag characters of a subdivision flag such as England's.

The result depends only on `name`, never on the runtime's locale or on whether
it has `Intl.Segmenter`, so server and browser render the same initials. For
that reason the function finds initials with a fixed Unicode pattern. It can
differ from full grapheme segmentation in scripts that join consonants, such as
Devanagari. Consumers who need other initials pass them through the `fallback`
slot.

## State model

Image status is `idle` (no `src`), `loading`, `loaded`, or `error`. Status
starts as `loading` when `src` has non-whitespace content (including SSR);
the probe and the rendered `<img>` use the trimmed value. Transitions after
mount use `Image()` and `img` `error` handling. Changing `src` resets to
`loading` on the client.

### Loading, empty, disabled, read-only, and error states

- **Loading:** Fallback visible, `data-state="loading"`.
- **Loaded:** `<img>` visible with resolved `alt`, `data-state="loaded"`.
- **Error / missing src:** Fallback visible; `data-state="error"` when `src`
  failed, omitted when there is no `src`.
- **Empty fallback:** Permitted when `name`, slot, and `src` are all absent;
  renders an empty circular frame.

### Async behavior

Load is client-only after mount. No stale callbacks: each `src` change starts a
fresh probe. Failures do not throw; they set `error` and keep the fallback.

## Consumer data

`src`, `alt`, and `name` are strings owned by the consumer. The component does
not mutate them.

## Accessibility contract

### Semantics and relationships

The root is a native `span` (default) or `div`. There is no dedicated APG Avatar
pattern; follow
[Names and Descriptions](https://www.w3.org/WAI/ARIA/apg/practices/names-and-descriptions/).

When the image is shown, the `<img>` `alt` is the accessible name (from `alt`
or `name`). While the fallback is shown (no `src`, loading, or error), `alt`
is not rendered anywhere: assistive technology reads the fallback text, which
by default is the derived initials (`AL`), not the full `name`. A standalone
avatar therefore reads differently before and after its image loads. Give the
full name in adjacent text or in the `fallback` slot (visually hidden text is
fine) when the avatar is the only thing that names the entity. Do not set
`aria-label` on the root: a `span` or `div` without a role cannot be named.
Icon-only fallback slots need visible or hidden text.

Decorative avatars inside a labeled control keep the name on the parent.
`alt=""` silences only the loaded image; the fallback initials are still
text. To keep both out of the accessibility tree, also set
`aria-hidden="true"` on the root through fallthrough.

### Keyboard interaction

No key handling. The avatar is not a tab stop unless the consumer adds
`tabindex`.

### Focus behavior

No focus management.

### Assistive technology expectations

Screen readers read the image `alt` once the image has loaded, and the
fallback text (initials or slot content) before that and after an error.
Loading is not announced; the fallback text is present during load so the
avatar is never empty.

## Rendering and customization

Stable styling hooks (ADR 0004; GHO-38 undecided):

- class `ghost-avatar`
- `data-part`: `root`, `image`, `fallback`
- `data-state`: `loading`, `loaded`, `error` (omitted when idle)
- themed `data-size`: `sm`, `md`, `lg` (default `md` omitted)

Recipe CSS under `.ghost-theme` / `.ghost-themed-scope` uses `--ghost-*` tokens
only.

## Environment behavior

### SSR and hydration

With `src` set, SSR and the first client paint show the fallback with
`data-state="loading"` and no `<img>`. After a successful client load, the `<img>`
appears. This is the same deferred-client pattern `GhostKbd` uses for
`platform="auto"`, and it must pass `expectSsrHydration`.

### Mobile and touch

The avatar is not a touch target unless wrapped. No gestures.

## Performance

Constant-time render. One `Image()` probe per `src` change on the client.

## Composition

`useGhostAvatar` owns class, `data-part`, `data-state`, image probe, and
initials. Unstyled `GhostAvatar` composes the composable; themed `GhostAvatar`
wraps it. No `@ghostvue/core` layer.

Manifests: `packages/vue/manifests/ghost-avatar.manifest.json`,
`packages/themes/manifests/ghost-avatar.manifest.json`.

## Test plan

- Vue tests: defaults, initials derivation (punctuation around and inside a
  word, a decomposed accent, flags, a subdivision flag, joined emoji and skin
  tones, and the same result with a Turkish default locale and without
  `Intl.Segmenter`), fallback slot, `src` load/error (mocked `Image`), `alt`
  resolution, fallthrough attrs, exposed `element`, SSR markup, and
  `expectSsrHydration`.
- Compile-time tests on props and exposed ref.
- Browser: registered examples, axe smoke, broken `src` fallback, themed
  `data-size`.
- Visual baselines for registered examples via `pnpm test:visual:docker`.

## Documentation plan

`docs/components/avatar.md` with API, headless and themed examples, initials,
custom fallback, image load, accessibility, and SSR notes. Executable examples
under `examples/avatar/`.

## Compatibility and release impact

Additive; minor Changesets for `@ghostvue/vue` and `@ghostvue/themes`.

## Open architectural questions

None blocking. GHO-38 remains undecided; this component reuses existing
`data-part` / `data-state` conventions.

- **Fallback accessible name.** Non-blocking, recorded in the frontmatter. The
  shipped fallback exposes initials as plain text. The alternative is to
  expose the resolved `alt` on the root while the fallback shows (for example
  `role="img"` with `aria-label`), which makes the spoken name stable across
  loading but changes the role of the root. Until that is decided, the
  guidance under [Semantics and relationships](#semantics-and-relationships)
  applies.

## Groups, presence and shape {#avatar-0-9-0-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-26 for `0.9.0`**, as written in
> [PR #1210](https://github.com/zprue743/ghostvue/pull/1210). This section adds no API
> to `GhostAvatar`. It records where each request is answered.

| Request          | Answer                                                                                                                            |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| A row of avatars | Ships as [`GhostAvatarGroup`](/specs/avatar-group).                                                                               |
| A presence dot   | An example with the [badge dot and corner placement](/specs/badge#badge-0-9-0-amendment), once they ship.                         |
| A square avatar  | Not now. The recipe has zero specificity, so one line in the app does it: `.team-logo { border-radius: var(--ghost-radius-md) }`. |

```vue
<span
  data-layout="corner"
  data-layout-corner="end"
  style="--ghost-layout-corner-inset: 15%"
>
  <GhostAvatar :src="ada.photo" alt="Ada Lovelace">
    <template #fallback>
      <span aria-hidden="true">AL</span>
      <GhostVisuallyHidden>Ada Lovelace</GhostVisuallyHidden>
    </template>
  </GhostAvatar>
  <GhostBadge dot tone="success">Online</GhostBadge>
</span>
```

The avatar is the name and the dot is the state: "Ada Lovelace", then "Online". The
`fallback` slot says the full name while the photo loads or when it fails, because the
default initials would be read as "AL". Beside a visible name, the avatar is
decoration as it is today, and the state stays readable. The dot needs its words because
[status is not shown by color alone](../standards/accessibility.md).

| Must hold                                                                                 | Would break it                                                              | Evidence                                                                |
| ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| The dot is on the edge of the circle at all three avatar sizes                            | It floats outside the photo at the corner                                   | Browser test of the distance from the avatar's center, `sm`, `md`, `lg` |
| The full name and the state are each read once, with the photo loaded, loading and failed | The dot is empty, so the state is only a color, or "AL" is read as the name | Accessibility tree test of the example in the three image states        |
