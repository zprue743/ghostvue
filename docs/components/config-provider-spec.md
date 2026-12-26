---
schemaVersion: 1.0.0
component: GhostConfigProvider
components:
  - GhostConfigProvider
packages:
  - '@ghostvue/vue'
specStatus: approved
approval:
  evidence: 'zprue743 approved this specification on 2026-12-25, with the changes from an independent review applied, as merged in PR #1098: https://github.com/zprue743/ghostvue/pull/1098. Design approval only; not merge approval of any implementation or release inclusion.'
manifests:
  - packages/vue/manifests/ghost-config-provider.manifest.json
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
    reason: 'The provider takes options, not a collection of consumer records.'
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

# GhostConfigProvider specification

**Status:** Approved by @zprue743 on 2026-12-25 as merged in
[PR #1098](https://github.com/zprue743/ghostvue/pull/1098). All five
options are built. `messages` has the families whose root has that prop today;
a family that gains the prop adds its key in the same change.

## Purpose and user problems

An application in another language sets `locale` on every calendar, chart and
scheduler, passes translated `messages` to every select, and wraps every link to
get its router. Forgetting one leaves an English string or a foreign date format on a translated
screen.

`GhostConfigProvider` states those choices once for a part of the tree:

```vue
<GhostConfigProvider locale="de-DE" :messages="{ select: translatedSelect }">
  <App />
</GhostConfigProvider>
```

It renders nothing. Components read a value from it only when their own prop is
not set.

## Non-goals

- **Theme, color mode and density.** `data-ghost-theme`, `data-ghost-mode` and
  `data-ghost-density` already apply to a subtree through CSS. A headless
  provider must not know about themes.
- **`size`.** Sizes are themed props, and density already changes them for a
  region.
- **`nonce`.** No GhostVue package creates a `<style>` or `<script>` element, so
  there is nothing to put a nonce on. Add it with the first feature that does.
- **Translations.** GhostVue ships English strings. The application supplies the
  others.
- **Setting the document language or direction.** The application still writes
  `lang` and `dir` on its own element.
- **Defaults for arbitrary props** such as "every button is `ghost`". That is
  what a wrapper component is for.

## Public API

Exports from `@ghostvue/vue`:

| Export                                                           | Purpose                                                                                    |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `GhostConfigProvider`                                            | Renderless component with a default slot.                                                  |
| `provideGhostConfig(options, app?)`                              | The same from a script: in `setup()`, or for a whole application when `app` is passed.     |
| `useGhostConfig()`                                               | Read-only resolved options, for application components that want to follow the same scope. |
| `GhostConfigOptions`, `GhostConfigMessages`, `GhostLinkResolver` | Types.                                                                                     |

### Props and configuration

| Prop          | Type                                                                               | Default     | Meaning when a component's own prop is not set                                            |
| ------------- | ---------------------------------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------- |
| `locale`      | `string`                                                                           | `undefined` | BCP 47 tag for formatting and parsing.                                                    |
| `dir`         | `'ltr' \| 'rtl'`                                                                   | `undefined` | Direction where computed CSS direction is not available. See [Direction](#direction).     |
| `portalTo`    | `GhostPortalTarget`                                                                | `undefined` | Where teleported content mounts.                                                          |
| `messages`    | `GhostConfigMessages`                                                              | `undefined` | Built-in strings by family: `{ select?: Partial<GhostSelectMessages>, … }`.               |
| `resolveLink` | `(href: string) => { as: GhostLinkElement; [prop: string]: unknown } \| undefined` | `undefined` | Turns an internal `href` into the router's link component and props. See [Links](#links). |

`provideGhostConfig` takes `MaybeRefOrGetter<GhostConfigOptions>`, so a getter
stays reactive. `useGhostConfig()` returns
`Readonly<Ref<Readonly<GhostConfigOptions>>>` with nested providers already
merged. Without a provider it holds an empty object.

A field is added to the types together with the first component that reads it.
The provider never accepts an option that does nothing.

A `messages` key is the name of the family's root component without `Ghost`, in
camel case, such as `select` or `commandPalette`. A family has a key only when its
root has a `messages` prop. Families that share an interface still have their own
key: `combobox` does not change the command palette.

### v-model contracts

None. The provider owns no user state.

### Events, callbacks, slots, and exposed methods

A default slot without props. No events and no exposed methods. `resolveLink` is
called during render, so it must be fast and must not change state.

## State model

### Resolution {#resolution}

Each field resolves on its own, in the order of the
[shared precedence rule](../standards/public-api.md#convention-overrides):

1. the component's own prop;
2. the parent part that shares it, where the family has one;
3. the nearest provider that sets the field, then the next one out;
4. the built-in default.

`undefined` means "not set" everywhere. `portalTo: null` is a value: it renders
inline, as it does on the component today.

`messages` merges by member, not by family. A family's older single-string prop
(such as `next-label` on pagination) still wins over the same member of its `messages`.

```vue
<GhostConfigProvider
  locale="en-GB"
  :messages="{ select: { required: 'Choose a plan.' } }"
>
  <GhostConfigProvider :messages="{ select: { listSeparator: ' / ' } }">
    <!-- locale en-GB, both select strings changed -->
  </GhostConfigProvider>
  <!-- listSeparator is the built-in ', ' here -->
</GhostConfigProvider>
```

Changing a provider value updates every open and closed component below it. It
never emits a model update: a new `locale` reformats a date but does not change
the date.

Teleported content belongs to the provider around the component, not to the one
around the place it mounts, because Vue's `provide` follows the component tree.

### Direction {#direction}

Keyboard direction already follows the
[computed CSS direction](../architecture/focus.md#text-direction), which is what
the reader sees. The provider must not contradict it, so `dir` is used only:

- for the server render and the first client render, when nothing is computed
  yet;
- as the `dir` attribute of a surface that teleports out of its place, so that
  a menu opened from a right-to-left panel does not turn left-to-right in
  `body`.

This adds one source to the server rule in the focus architecture, after an explicit
`dir` prop. After mount, a component that is not teleported reads the computed
direction again. An application therefore sets both: `<main dir="rtl">` and
`<GhostConfigProvider dir="rtl">`.

### Links {#links}

`GhostLink` calls `resolveLink(href)` only when all of these hold: `as` is not
set, `href` is a non-empty string, and the link is not `disabled`, not
`external`, has no `download`, and has no `target` other than `_self`. The returned component and props are used instead of `href`. Attributes on the link
itself win over returned props, except `href`; `class`, `style` and listeners are
merged. When `as` is `'a'`, a returned `href` is used, so a resolver can also only
rewrite an address. `undefined` keeps the
plain anchor. `as="a"` opts one link out.

```ts
const resolveLink: GhostLinkResolver = (href) =>
  href.startsWith('/') && !href.startsWith('//')
    ? { as: RouterLink, to: href }
    : undefined
```

The application decides what counts as internal; GhostVue does not parse the URL
or inspect routes. Any other family that renders a link must state in its own
contract that it uses the resolver.

### Loading, empty, disabled, read-only, and error states

Not applicable: the provider has no visual or field state. An invalid `locale`
behaves as it does today when passed to the component itself.

### Async behavior

Options are read synchronously. An application that loads translations
asynchronously passes a ref; the built-in English strings show until it changes.

## Accessibility contract

### Semantics and relationships

The provider renders no element and no attribute. `messages` includes hidden
text and announcements, so a translated screen is translated for screen readers
too.

### Keyboard interaction

None of its own. Arrow keys keep following the visual order; `dir` cannot
reverse them against the computed direction.

### Focus behavior

Changing any option keeps focus where it is, except `portalTo`: a target that
changes while a surface is open moves the surface, which is the behavior of the
component's own `portalTo` today.

### Assistive technology expectations

Changing `messages` or `locale` does not announce anything by itself.

## Rendering and customization

The provider renders its slot without a wrapper. Attributes such as `class` have
nowhere to go and report the existing renderless-root diagnostic (`GHOST124`).

## Environment behavior

### SSR and hydration

Options travel through Vue's `provide`, never through a module variable, so two
requests rendered at once cannot read each other's locale. The server and the
first client render must receive the same options; the application passes the
locale it rendered with.

### Mobile and touch

No difference.

## Performance

One `provide` and one computed object per provider. A component reads only the
fields it uses, so changing `messages.select` does not re-render a calendar. An
application without a provider pays one `inject` per component that reads a
field.

## Composition

`GhostPortal` resolves `portalTo` when its own `to` is not set, so every overlay
gets it from one place. `GhostTooltipProvider` stays separate: it holds shared
timing state, not defaults.

Components that read a field change their prop default from a literal such as
`'en-US'` to `undefined` and resolve the literal last. Their themed wrappers do the
same: today the themed calendar and date picker pass `'en-US'`, the themed link
passes `as="a"`, and overlay parts may pass `portalTo`. A wrapper that keeps such a
default would hide the provider. A field therefore counts as adopted only when the
headless component and its themed wrapper both forward an unset prop as
`undefined`.

## Test plan

Each approved behavior has an invariant, an example that breaks it, and the
evidence the implementation must supply.

| Invariant                                                               | Violating example                                                                        | Evidence                                                                                       |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Without a provider, every component behaves as in the previous release. | `GhostCalendar` formats in the browser's locale because its literal default was dropped. | Existing suites pass unchanged, plus a mount of each adopting component without a provider.    |
| A local prop always wins, including `false`, `''` and `null`.           | `portalTo: null` on a dialog is treated as missing and teleports.                        | Vue test per field: missing, `undefined`, and set, under a provider that sets the opposite.    |
| A themed component follows the provider like its headless one.          | Themed `GhostCalendar` stays in `en-US` because its wrapper passes that default.         | The field tests run on both, for every adopting component.                                     |
| Fields inherit separately, and `messages` by member.                    | An inner provider with only `messages` resets `locale`.                                  | Vue test with three nested providers.                                                          |
| Sibling scopes do not affect each other.                                | The last mounted provider wins because the value is kept in a module variable.           | Vue test with two siblings, and an SSR test that renders two applications at the same time.    |
| Updates are reactive and never emit a model update.                     | Changing `locale` emits `update:modelValue` from a number input.                         | Vue test that changes each field under a controlled component and checks its emits.            |
| Keys match what is drawn.                                               | `dir="rtl"` on the provider alone reverses arrows in a left-to-right row.                | Browser test with the provider and the CSS direction in conflict.                              |
| A teleported surface keeps the direction of its scope.                  | A submenu from a right-to-left panel opens to the right in `body`.                       | Browser test in Chromium, Firefox and WebKit.                                                  |
| Server and client markup agree.                                         | A chart renders `en-US` on the server and `de-DE` after hydration.                       | Hydration test that fails on any mismatch warning.                                             |
| `resolveLink` never handles a link it must not.                         | A `download` link navigates through the router.                                          | Table test over `as`, `disabled`, `external`, `target`, `download`, empty and external `href`. |

Type tests: an unknown family or member in `messages` is an error, and
`provideGhostConfig` accepts an object, a ref and a getter.

## Documentation plan

One page, `docs/components/config-provider.md`, with a translated screen, a
nested right-to-left region and the router link recipe for Vue Router. Each
adopting component's page says which fields it reads. The Nuxt behavior belongs
to the [Nuxt integration contract](../plans/nuxt-integration.md).

## Compatibility and release impact

Additive minor release for `@ghostvue/vue` and, for the wrappers, `@ghostvue/themes`.
Applications without a provider see no change.

The visible API difference for adopting components is that a manifest default
moves from `'en-US'` or `'body'` to "provider, then `'en-US'`". A wrapper that
reads such a default from the component's props object must read the resolved
value.

The implementation is split so that each part can ship alone: the provider with
`locale`, `dir` and `portalTo` first, then `messages` family by family, then
`resolveLink`. The last one changes `GhostLink`, so the
[link specification](/specs/link#provider-link-resolver) has an amendment for
it.

**Declined for now:** `size`, `nonce`, theme fields and arbitrary prop defaults,
for the reasons under [Non-goals](#non-goals).

## Open architectural questions

None.
