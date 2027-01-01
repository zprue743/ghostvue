# Public API standard

Published APIs evolve more slowly than internals. Design the smallest coherent
contract and expose only what consumers need.

Simple component use should rely on direct props and conventional Vue models.
Configuration describes behavior rather than internal markup. Advanced needs
progress through callbacks, slots/custom rendering, and lower-level primitives.

Public APIs require:

- deliberate, readable TypeScript types and TSDoc;
- documented defaults, states, edge cases, SSR behavior, and accessibility;
- behavior and type tests appropriate to the contract;
- consumer-data freedom through properties, accessors, identities, or adapters;
- an analysis of backwards compatibility and migration impact; and
- a Changeset for changes that affect a publishable package.

Deprecate before removal when feasible. Explain the replacement and retain a
reasonable migration window. The [component stability policy](./component-stability.md)
defines each manifest `status` (`experimental`, `beta`, `stable`,
`deprecated`), the evidence each promotion needs, and the minimum deprecation
window and `GHOST005` warning for stable APIs. Changes in event timing, focus movement, keyboard
behavior, inferred types, semantic attributes, or required markup can be breaking
even when a prop name is unchanged.

Use one public entry point per package by default. Internal files should not be
reachable through sprawling barrels or undocumented deep imports.

## Vue component conventions

These rules implement [ADR 0003](../adr/0003-public-component-api-conventions.md)
and the `Ghost` prefix in [ADR 0010](../adr/0010-rebrand-to-ghostvue.md).
They apply to public components in `@ghostvue/vue` and themed wrappers in
`@ghostvue/themes`.

### Names

- Component exports use the `Ghost` prefix (`GhostButton`, `GhostDialog`,
  `GhostVisuallyHidden`) per [ADR 0010](../adr/0010-rebrand-to-ghostvue.md).
- Public composables use `useGhost*` (`useGhostButton`, `useGhostDialog`) so the
  library has one searchable namespace.
- CSS classes and documented hooks use the `ghost-` prefix (`ghost-button`).
  Semantic custom properties use `--ghost-<role>-<part>-<state>`
  (`--ghost-action-primary-bg`) per [ADR 0007](../adr/0007-token-pipeline.md).
  Class names still avoid Shoelace's `sl-` custom-element namespace.
- Compound parts are flattened named exports (`GhostDialogTrigger`), not
  `GhostDialog.Trigger` namespaces.

### Registration

- Named, tree-shakeable ESM imports are the primary API:
  `import { GhostButton, useGhostButton } from '@ghostvue/vue'`.
- An optional `app.use(GhostVue)` plugin may register those same `Ghost*`
  components globally and apply documented defaults. It is never required
  for a component to work.
- `GlobalComponents` types ship on an intended subpath
  `@ghostvue/vue/components` for plugin and auto-import users. The main
  entry must not augment globals. Neither the plugin nor this subpath exists yet,
  so 1.0 has none of them. Adding them later breaks nothing.
- `unplugin-vue-components` support is `GhostVueResolver()` from
  `@ghostvue/vue/resolver`, resolving `GhostButton` to `@ghostvue/vue`. It
  matches the plugin's resolver contract structurally and never imports the
  plugin, which is only an optional peer of `@ghostvue/vue`. Its component list is generated from the registry
  barrels (`pnpm registries:write`), not maintained by hand.
- Nuxt auto-import is the separate `@ghostvue/nuxt` module. It auto-imports
  headless exports by default; themed wrappers and theme CSS require explicit
  opt-in, and each component name resolves to exactly one layer. The
  `apps/nuxt-fixture` SSR app is the in-repo auto-import consumer. See
  [Nuxt and auto-imports](../auto-imports.md).

### Props, events, and slots

- Props are camelCase. Boolean props omit `is`/`has` (`disabled`, `loading`,
  `open`).
- Native HTML and ARIA attributes fall through. Do not redeclare `aria-*` as
  camelCase props.
- Headless components expose behavioral props only. Visual `variant`,
  `tone`, and `size` belong on themed wrappers. Do not add PrimeVue-style
  `pt` / passthrough objects or per-part style-object props.
- Prefer native listeners on a native root. Component emits use
  `update:modelValue` or named `update:open` for v-models, and semantic
  verbs (`select`, `close`) otherwise.
- `default` is the primary content slot. Named slots are semantic structure.
  Styling parts use `data-part` and `data-state`, not Vue slots invented
  only to target CSS.

Documented classes, custom properties, and `data-part` / `data-state` hooks
are public styling APIs. Changing them requires the same compatibility
review as a renamed prop.

## Shared conventions across families {#shared-conventions}

**Status:** adopted. @zprue743 approved this section on 2026-12-25, as merged in
[PR #1076](https://github.com/zprue743/ghostvue/pull/1076) and
[PR #1098](https://github.com/zprue743/ghostvue/pull/1098). New and changed
contracts follow it. It changes no shipped API by itself.

The rules above say how to name an API. This section fixes one answer for the
choices that component families have made differently, so that knowing one
family is enough to guess the next. New contracts follow it. Shipped names keep
working: where a family differs, the exception is listed with its reason. The
[exceptions are permanent](#permanent-exceptions).

### Matrix {#convention-matrix}

| Topic            | Convention                                                                                                                                                                            | Layer    |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| Selection        | `multiple` for a control that holds chosen options. `selectionMode` for a collection or calendar that can also select.                                                                | headless |
| Models, defaults | The main value is `modelValue` with `defaultValue`. Any other model `x` has `defaultX` and `update:x`. Nothing chosen is `undefined` for an option key and `null` for a parsed value. | headless |
| Size             | `size?: 'sm' \| 'md' \| 'lg'`, default `'md'`, on the outermost part that renders an element the size changes.                                                                        | themed   |
| Block            | `block?: boolean`, default `false`, only on controls that otherwise take their content width.                                                                                         | themed   |
| Tone             | A subset of `accent`, `neutral`, `danger`, `success`, `warning`. Actions use the first three.                                                                                         | themed   |
| Variant          | Fills use a subset of `solid`, `soft`, `outline`, `ghost`. Containers use `plain` and `card`.                                                                                         | themed   |
| Messages         | One `messages?: Partial<Ghost<Family>Messages>` prop for every built-in string.                                                                                                       | headless |
| Accessible names | Native `aria-label` and `aria-labelledby` on the element they name. A `label` prop only when the component renders or places the name itself.                                         | headless |
| Polymorphism     | `as`, typed with `GhostAsAttributes`. No `asChild`, `tag` or `component`.                                                                                                             | both     |
| Overrides        | Own prop, then the nearest parent part, then the application default, then the built-in default. `undefined` means "not set".                                                         | both     |
| Popup position   | 6px between a trigger and its popup. Menus, lists and pickers start at the edge of the trigger, popover, hover card and tooltip are centered. From 0.12.0.                            | themed   |

### Selection {#convention-selection}

Use `multiple?: boolean` when the control stands for a field that holds one or
several options, as a native `<select>` does. Use
`selectionMode?: 'single' | 'multiple'` when selecting is one feature of a
larger collection, and add `'range'` only where the value is an interval. Never
use `type`: it is already a native attribute of buttons and inputs.

The mode decides the model type, so a consumer never narrows a union by hand:
`multiple` emits an array and single emits one value or the empty value.

```vue
<!-- Canonical -->
<GhostSelect v-model="plan" multiple />
<GhostTree v-model="paths" selection-mode="multiple" />

<!-- Counterexample: a third spelling, and a union that both modes share -->
<GhostChipPicker v-model="stringOrArray" type="multiple" />
```

- **Exceptions.** `GhostAccordion` and `GhostToggleGroup` keep `type`. They
  were published with it, and an alias would give one state two props.
  `GhostFileUpload` keeps `maxFiles`, because
  its limit is a count and the model is always an array. `GhostDataTable` keeps
  `enableRowSelection`: it only ever selects several rows, so there is no mode to
  choose.
- **Checked by.** Strict-template fixtures (`ModelUnions.vue`,
  `ModelNarrowing.vue`).
- **Migration.** Narrow what the control emits and keep accepting the wider prop
  type, as `GhostSlider` does. A consumer who bound a wide ref then still
  compiles, and one who binds a ref that cannot hold the payload gets an error.

### Models and defaults {#convention-models}

[IDs and controllable state](../architecture/component-state.md) owns the
mechanics. In addition:

- Every model has a default prop. A control without one cannot be used
  uncontrolled.
- One interaction emits one update per model.
- The empty value depends on what the model holds. A control that picks an
  option by its key, such as `GhostSelect`, uses `undefined` for no choice. It
  sets `allowControlledUndefined`, so that a parent can clear it. A control that
  parses a value, such as `GhostNumberInput` or `GhostDatePicker`, uses `null`.
  Text uses `''`, and an array model uses `[]`.
- A control that parses input keeps an unfinished draft out of its model.

```ts
// Canonical. `shallowRef`, because `ref` unwraps the class and loses its type.
const time = shallowRef<Time | null>(null) // <GhostTimePicker v-model="time" />

// Counterexample: for a parsed value, `undefined` means "not controlled", so
// clearing it switches modes and reports GHOST001.
const time = shallowRef<Time | undefined>()
```

- **Exceptions.** `GhostPagination` keeps `defaultPage` and the menu checkbox
  items keep `checked` with `defaultChecked`.
  [`GhostTabs` always has a selected tab](/specs/tabs#always-selected), so its
  parent cannot clear it.
- **Checked by.** The component's controlled and uncontrolled Vue tests, and
  `no-undeclared-v-model` in the ESLint plugin for consumers. Nothing checks
  that each model has a default; the manifest lists both, so `pnpm manifests`
  can.
- **Migration.** Add the canonical prop beside the old one and document which
  wins. `<GhostPagination :default-page="2">` keeps its meaning if a
  `defaultValue` is added; the old name wins when both are set.

### Size and block {#convention-size-block}

`size` and `block` are themed props. An interactive control reads its sizes from
the `control.size.*` tokens and never sets its own padding. Displays such as
badges, keycaps and progress bars have their own scale. A component may offer fewer sizes, in this order, but
not other names.

Place `size` on the outermost part that renders an element the size changes. A
root that renders nothing or does not change cannot carry it. Parts below read
it from there. This is why it sits on `GhostRadioGroup`, on
`GhostSelectTrigger` and on `GhostTabsList`.

When the parts it changes are siblings under a root that cannot carry it, each
of them takes its own `size`, with the same default. They do not read it from
each other, so an application that wants another size sets it on each.

`block` is for controls that take their content width, such as buttons and
select triggers. A control that already fills its container, such as
`GhostTextarea`, does not need it.

```vue
<!-- Canonical -->
<GhostSelectTrigger size="sm" block aria-label="Plan" />

<!-- Counterexample: other names for the same thing -->
<GhostSelectTrigger size="small" full-width aria-label="Plan" />
```

- **Exceptions.** `GhostBadge` offers `sm` and `md` and defaults to `sm`,
  because it sits inside text. `GhostTag` and `GhostTransfer` offer `sm` and
  `md`, and so does `GhostDataTable`, where they set row density. Review when
  one of them gains a size.
- **Checked by.** `GhostControlSizeConsumer.vue` for the values. Nothing checks
  that a control has both props. `Combobox` and `TagsInput` have `size` and no
  `block`, because they already fill their container.
- **Migration.** Both props are additive. Without them the control looks as it
  does today.

### Tone and variant {#convention-tone-variant}

Tone is meaning and variant is shape, and they are independent. A component
takes a subset of the five tones. Controls that act or choose use `accent`,
`neutral` and `danger`; components that report a status use all five. Actions
default to `accent`, displays to `neutral`. There is no `info` tone: use
`neutral`.

A component with a fill takes a subset of the four fill variants. A component
that is a container chooses between `plain` and `card`. Do not add
`appearance`, `color`, `kind` or `severity`.

```vue
<!-- Canonical -->
<GhostTag tone="warning" variant="soft">Due soon</GhostTag>

<!-- Counterexample: meaning and shape in one prop -->
<GhostTag variant="warning-outline">Due soon</GhostTag>
```

- **Exceptions.** `GhostLink` adds `inline` and `subtle` and has `appearance`,
  because a link can be text or a button. `GhostToast` uses `surface` and
  `solid`, and `GhostTabsContent` and `GhostCollapsibleContent` use `framed` and
  `plain`. Their names describe surfaces that `card` does not. `GhostProgress` and
  `GhostSpinner` default to `accent` because they show activity.
- **Checked by.** `GhostStatusToneConsumer.vue` and
  `GhostContentVariantConsumer.vue`, and `pnpm contrast` for the colors.
- **Migration.** Adding a tone is additive. Never change a default tone in place:
  it recolors screens that did not ask for it.

### Messages {#convention-messages}

Every string the component supplies goes in one `messages` prop: visible text,
announcements, hidden descriptions and default accessible names. The exported
interface lists each member with its English default in TSDoc. A member is a
string, or a function when it needs values. Consumers pass only the members they
change, and the rest keep their defaults.

```ts
// Canonical
export interface GhostTimePickerMessages {
  /** Name of the button that empties the field. "Clear time" */
  clear: string
  /** Announcement after a choice. "9:30 AM selected" */
  selected: (time: string) => string
}
// props: { messages?: Partial<GhostTimePickerMessages> }

// Counterexample: one prop per string, and a template to parse at runtime
// props: { clearLabel?: string; selectedText?: string /* '{time} selected' */ }
```

- **Exceptions.** Shipped single-string props (`previousLabel`, `closeLabel`,
  `scrollLabel`, `typingLabel` and similar) stay. When such a component gains
  `messages`, its own string prop wins over the same member, because it is the
  more specific choice. The board, Gantt, scheduler and chart interfaces have no
  `Ghost` prefix, and `GhostSelect`, `GhostCombobox` and `GhostSlider` make each
  member optional instead of using `Partial`; both read the same to a consumer.
  `GhostFieldError`-style content that the consumer writes
  is a slot, not a message.
- **Checked by.** Component tests that override one member and expect the others
  unchanged. `tests/integration/built-in-strings.test.ts` finds fixed text in
  component templates. Strings built in script are found in review.
- **Provider.** A root that gains `messages` adds its key to
  `GhostConfigMessages` and reads it with `useConfigMessages`;
  `tests/integration/ghost-config-provider-messages.test.ts` fails without a row.
- **Migration.** `<GhostPagination next-label="Older" />` keeps working.
  `:messages="{ next: 'Older' }"` becomes the documented spelling once it exists.

### Accessible names {#convention-names}

The consumer names a component the way they would name the native element.
`aria-label` and `aria-labelledby` fall through to the element that has the
role. Declare a `label` prop only when the name does not belong to the root
element, or when the component shows it. Report a missing required name in
development.

```vue
<!-- Canonical -->
<GhostSlider v-model="volume" aria-label="Volume" />

<!-- Counterexample: a new prop for a native attribute -->
<GhostSlider v-model="volume" accessible-name="Volume" />
```

- **Exceptions.** `GhostBreadcrumb`, `GhostPagination` and `GhostStepper` declare
  `ariaLabel` to give it a default. A new component puts that default in
  `messages`. `GhostDataTable` declares `ariaLabel` and `ariaLabelledby` without
  one. Templates write the native attribute in every case. `GhostToolbar`,
  `GhostProgress` and `GhostScrollArea` have a `label` prop that sets the
  `aria-label` of their own root; it stays, and new components do not copy it.
- **Checked by.** The browser axe scan of each component and its missing-name
  diagnostic.
- **Migration.** None. No shipped name changes.

### Polymorphic targets {#convention-as}

A part that can be a link, a button or an application component takes `as` and
types the target's own attributes with `GhostAsAttributes`
([details](./typescript.md#polymorphic-as)). Content, item and label parts may
keep an element-only `as`.

```vue
<!-- Canonical -->
<GhostLink :as="RouterLink" to="/settings">Settings</GhostLink>

<!-- Counterexample: hides the target's props from the type checker -->
<GhostLink :as="RouterLink" v-bind="{ to: '/settings' }">Settings</GhostLink>
```

A menu item or close button that renders a router link does both: the link is
followed, and the menu or dialog closes. A router link cancels the browser's own
navigation, which does not count as the application calling `preventDefault()`.

- **Exceptions.** `GhostButton` has no `as`; use `GhostLink` with
  `appearance="button"` for a link that looks like a button. Calendar days type
  only their default button, because the grid owns their selection and focus.
- **Checked by.** The `PolymorphicAs*.vue` fixtures, with one component target,
  one element target and one expected error for each part, and
  `tests/integration/polymorphic-as.test.ts`, which lists every component that
  takes `as`.
- **Migration.** Typing a target can reject an attribute the target never
  supported, such as `href` on a button. The Changeset says so.

### Who wins {#convention-overrides}

A value can come from four places. The first one that is set wins:

1. the component's own prop;
2. the nearest parent part that shares it, such as `GhostRadioGroup` for its
   items or `GhostField` for `disabled` and `invalid`;
3. an application default from the nearest
   [`GhostConfigProvider`](/specs/config-provider#resolution) that sets it;
4. the built-in default.

`undefined` means "not set" at every level, and `false` is a value. A Boolean
prop that can inherit therefore declares `default: undefined`. Vue otherwise
turns a missing Boolean into `false`, which would always win.

```ts
// Canonical: a missing prop inherits, an explicit `false` does not
withDefaults(defineProps<{ block?: boolean | undefined }>(), {
  block: undefined,
})

// Counterexample: `false` hides every inherited value
withDefaults(defineProps<{ block?: boolean }>(), { block: false })
```

- **Exceptions.** A parent may force a value where the family needs it: a
  disabled group disables every item, whatever the item says. The component's
  contract states each case.
- **Checked by.** A component test with the prop missing, `undefined` and
  explicitly set under a parent that sets the opposite.
- **Migration.** A component without a parent or a provider resolves to the
  same built-in default as before.

### Popup position (approved) {#convention-popup-position}

> [!IMPORTANT]
> **Approved 2026-12-31 for 0.12.0** by @zprue743 in
> [PR #1457](https://github.com/zprue743/ghostvue/pull/1457). Implemented in
> [PR #1464](https://github.com/zprue743/ghostvue/pull/1464).

A popup that hangs from a trigger has the same distance and the same edge in every component, without a
prop. Before 0.12.0 the themed distance was 0px in most components and 4px in the date picker, and the examples set
4, 6, 8 or 12 by hand. With 0px the popup covers the trigger's focus ring. The ring reaches 4px from the trigger, so
4px still touches it.

| Themed content part                                                                                    | `offset` | `placement`                                                                           |
| ------------------------------------------------------------------------------------------------------ | -------- | ------------------------------------------------------------------------------------- |
| Select, Combobox, Tree select, Dropdown menu, Menubar, Date picker, Time picker, Color picker, Mention | `6`      | `bottom-start`. New for Tree select, Dropdown menu and Color picker (`bottom` before) |
| Popover, Hover card                                                                                    | `6`      | `bottom`, as before                                                                   |
| Tooltip                                                                                                | `6`      | `top`, as before                                                                      |

- `offset` and `placement` on the content part win, `:offset="0"` too. `undefined` means the default.
- When the popup flips to the other side it keeps the distance.
- The defaults are the theme's. Headless parts keep theirs, because their app draws the trigger and its ring.
- Components that draw both the trigger and the popup use the same distance and edge, also without a theme: the hidden
  levels of a breadcrumb, the preview of a citation, and the lists and calendars in the board, the query builder, the
  Gantt and the Scheduler.
- Context menus open at the pointer, and submenus beside their item. Both stay as they are. So does the navigation menu, whose
  panel belongs to its bar.
- Each specification of these families has a line with the default.

| Must hold                                                                              | Would break it                          | Evidence                                                      |
| -------------------------------------------------------------------------------------- | --------------------------------------- | ------------------------------------------------------------- |
| Each themed popup is 6px from its trigger and on the edge in the table, in LTR and RTL | One wrapper is forgotten                | One browser test over a list of all twelve parts              |
| The distance is the same after a flip                                                  | The popup covers the trigger above it   | The same test near the lower edge of the window               |
| A hover card and a tooltip stay open while the pointer crosses the gap                 | The card closes on the way to its link  | Browser test that moves the pointer slowly over the gap       |
| An app that sets `offset` or `placement` sees no change                                | The default is added to the app's value | Wrapper unit test for each part                               |
| The trigger's focus ring does not touch the popup                                      | A ring under the edge of a menu         | Screenshot of an open menu with keyboard focus on the trigger |

**Migration.** Minor for `@ghostvue/themes`, and a row in the upgrade guide. Popups without their own `offset` move by 6px, those of the date
picker by 2px, and three kinds move from the middle to the start edge. Examples that only repeat the default lose
the prop.

**Alternatives.** 4px, so that the date picker stays in place: the popup then touches the focus ring. 8px, as most
popovers in the examples have: far from a small trigger in a dense toolbar.

### Popups at the edge of the screen (approved) {#convention-popup-edge}

> [!IMPORTANT]
> **Approved 2026-12-31 for 0.12.0** by @zprue743 in
> [PR #1472](https://github.com/zprue743/ghostvue/pull/1472). Implemented in
> [PR #1475](https://github.com/zprue743/ghostvue/pull/1475).

A popup that has no room beside its trigger moves back onto the screen, but only just: on a phone, a hover card or a
tooltip then touches the edge, and its border and corners look cut off. A long list already ends 8px before the edge.

- A popup stays 8px away from the edge of the screen, or of a scrolling box that would cut it off.
- It also flips to the other side when it would come closer than that on its own side.
- The 8px at the other two edges move a popup and never change its `placement`. A menu whose trigger touches the
  edge of the screen still starts at that trigger's start edge, 8px further in.
- A popup that is too wide or too tall for 8px at both ends shares what is left between them, and is never pushed off the screen by this rule.
- It holds for the content parts of Popover, Hover card, Tooltip, Select, Combobox, Tree select, Dropdown menu, Context
  menu, Menubar, Date picker, Time picker, Color picker and Mention, their submenus, and the popups that other components
  open. Headless parts have it too, because the room at the edge does not depend on a theme.
- `flip` and `shift` keep their types and their default `true`. `true` now includes the 8px. `false` and an options object
  work as before, so `:flip="{ padding: 0 }"` together with `:shift="{ padding: 0 }"` brings the old position back.
- `useFloating` does not change. An app that positions its own box passes its own padding.

| Must hold                                                                     | Would break it                            | Evidence                                                               |
| ----------------------------------------------------------------------------- | ----------------------------------------- | ---------------------------------------------------------------------- |
| At 375px each of these popups is at least 8px from both sides, in LTR and RTL | One part is forgotten                     | One browser test over a list of all parts, with triggers at both edges |
| A menu below a trigger at `x = 0` still starts at its start edge              | The 8px make it flip to `bottom-end`      | The same test, with a trigger wider than its menu                      |
| A popup as wide as the screen is not cut off                                  | It starts at 8px and loses 8px at the end | Browser test with a popup of 375px                                     |
| `false` and an options object reach the positioning middleware unchanged      | The default is merged into the object     | Unit test of the options for each part                                 |
| A menu that opens at the pointer does not choose an item on release           | It moves under the pointer                | The existing context menu tests, at the edge of the screen             |

**Migration.** Minor for `@ghostvue/vue`, and a row in the upgrade guide. Popups near an edge move by up to 8px and may flip
8px earlier.

**Alternatives.** The same default in `useFloating`: it would move boxes that apps have placed themselves. Only in the
themed parts, as for the distance to the trigger: a headless popup would still touch the edge, and no app has a
reason to want that.

### Reaction to the mouse (approved) {#convention-hover}

> [!IMPORTANT]
> **Approved 2026-12-31 for 0.12.0** by @zprue743 in
> [PR #1472](https://github.com/zprue743/ghostvue/pull/1472). The first row of the table is implemented in
> PR [#1476](https://github.com/zprue743/ghostvue/pull/1476), the others in
> PR [#PRNUM](https://github.com/zprue743/ghostvue/pull/PRNUM).

Inputs, selects, checkboxes, tabs and buttons change a little when the mouse is over them. Other controls do not, also
where the two kinds stand side by side. In a theme, everything a click can use reacts, in the way of its kind:

| Control                                                            | On hover                                                                                   | As in    |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ | -------- |
| Textarea, Mention, Tags input, the frame of Prompt composer        | border `--ghost-border-strong`                                                             | Input    |
| Radio, and the thumb of Slider                                     | its own tone over its fill, at `--ghost-state-layer-hover`                                 | Checkbox |
| Toggle group item, and a Segmented control item that is not chosen | text color over its fill, at `--ghost-state-layer-hover`, and text in `--ghost-surface-fg` | Tabs     |
| Trigger of Accordion and Collapsible                               | text color over its fill, at `--ghost-state-layer-hover`                                   | Tabs     |
| Links in Prose                                                     | the hover color of `GhostLink`                                                             | Link     |

- Only for a pointer that can hover (`@media (hover: hover)`), so nothing stays colored after a tap.
- A disabled control does not react. A read-only field reacts as a read-only `GhostInput` does. An invalid field keeps its danger border.
- A pressed toggle reacts too, because a click releases it. The chosen segment does not, because a click changes nothing.
- A Collapsible trigger that renders another control, such as a button, keeps the reaction of that control.
- Nothing moves or changes its size, and the look at rest stays the same.
- In forced colors a tint does not show. The shape of the control and the pointer say enough there.

| Must hold                                                               | Would break it                        | Evidence                                                               |
| ----------------------------------------------------------------------- | ------------------------------------- | ---------------------------------------------------------------------- |
| Each control in the table changes on hover, and a disabled one does not | A new recipe forgets it               | One browser test over a list of controls that compares computed styles |
| Text on the tint has 4.5:1, and a border or ring 3:1                    | Muted text on a tinted fill           | The contrast tests, in all four palettes, light and dark               |
| After a tap on a touch screen the control looks as at rest              | The tint stays until the next tap     | Browser test with touch                                                |
| Hover, focus and pressed can be told apart                              | The hover border hides the focus ring | Screenshot of the states beside each other                             |

**Migration.** Minor for `@ghostvue/themes`. A row in the upgrade guide, for apps that compare screenshots with the mouse over a control.

**Alternative.** Leave radios and sliders alone, since their target is larger than what is painted: a radio below a
checkbox would still look dead beside it.

### Shared names {#convention-names-list}

Use these names, with these meanings, whenever a contract needs the concept:

| Name                                          | Meaning                                                                     |
| --------------------------------------------- | --------------------------------------------------------------------------- |
| `disabled`, `readonly`, `required`, `invalid` | Field states. `readonly` is one word. A read-only control stays focusable.  |
| `loading`                                     | The component is waiting. It keeps its size and its name.                   |
| `open`, `defaultOpen`, `update:open`          | Anything that opens.                                                        |
| `orientation`                                 | `'horizontal' \| 'vertical'`.                                               |
| `dir`, `locale`, `timeZone`                   | `'ltr' \| 'rtl'`, a BCP 47 tag and an IANA zone.                            |
| `portalTo`                                    | Where teleported content mounts.                                            |
| `side`                                        | `'start' \| 'end'`, plus `'top' \| 'bottom'` where the layout allows it.    |
| `name`, `form`                                | Native form submission.                                                     |
| `select`, `close`, `activate`, `remove`       | Semantic events. Cancelable ones pass an event that has `preventDefault()`. |
| `data-part`, `data-state`, `data-size`        | Styling hooks. Omit `data-size` for the default size.                       |

### Permanent exceptions {#permanent-exceptions}

> [!NOTE]
> **Approved by @zprue743 on 2026-12-31** in
> [PR #1441](https://github.com/zprue743/ghostvue/pull/1441).

These differ from the conventions above and stay that way in 1.0. Renaming them
would make every app change its code and give it nothing new. Several
specifications ask for a review of the difference before the component becomes
`stable`. This table is the result of that review, for all of them.

| Component                                              | Difference that stays                                 | Reason                                                                                     |
| ------------------------------------------------------ | ----------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `GhostAccordion`                                       | `type` instead of `selectionMode`                     | Published with it. An alias would give one state two props                                 |
| `GhostToggleGroup`                                     | `type` instead of `selectionMode`                     | As for `GhostAccordion`                                                                    |
| `GhostToast`                                           | `variant` is `surface` or `solid`                     | A toast floats above the page, which `card` does not say                                   |
| `GhostTabsContent`                                     | `variant` is `framed` or `plain`                      | The names describe the frame around a panel, which `card` does not                         |
| `GhostCollapsibleContent`                              | `variant` is `framed` or `plain`                      | As for `GhostTabsContent`                                                                  |
| [`GhostAlertDialog`](/specs/alert-dialog)              | `tone` starts as `danger`, and there is no `loading`  | Most confirmations are for something destructive. The component knows when the action runs |
| [`GhostFloatingActionBar`](/specs/floating-action-bar) | `open` has no `defaultOpen` and no `update:open`      | The bar has no state of its own                                                            |
| [`GhostPromptComposer`](/specs/prompt-composer)        | `busy` instead of `loading`                           | Only sending waits. The field stays in use                                                 |
| [`GhostSplitter`](/specs/splitter)                     | `size` is a percentage, and there is no `modelValue`  | It is the size of a panel, and a splitter has no value in a form                           |
| [`GhostSparkline`](/specs/sparkline)                   | `label` names its own root                            | The label starts a sentence that the component finishes                                    |
| [Menu items](/specs/dropdown-menu)                     | `tone` starts as `neutral`, although they are actions | Another default would recolor every menu                                                   |
| [`GhostRating`](/specs/rating), read-only              | <kbd>Tab</kbd> skips it                               | It is a score to read, and a page can show many of them                                    |
| [`GhostEditable`](/specs/editable), read-only          | <kbd>Tab</kbd> skips it                               | It is then ordinary text                                                                   |

The last two are about focus and not about a name. They change only if the
[screen reader tests](./assistive-technology-review.md) before `stable` show that
people miss the content.

### Adopting and changing a convention {#convention-changes}

- A specification that differs from this section says so under "Compatibility and
  release impact", with the reason. The approval of that specification settles
  the difference, so a component does not wait for another review of it before it
  becomes `stable`.
- Repository maintainers own every exception listed here. Changing a shipped one
  is a breaking change and follows the [stability policy](./component-stability.md).
  An exception may name a later addition as the time to look at it again.
- Recheck the matrix for each new or renamed public prop, model, event or slot.
- Changing a convention is a public API decision and needs maintainer approval.
  Approval here never changes a shipped component by itself. Each change is its
  own task with a Changeset, and follows the
  [stability policy](./component-stability.md).
