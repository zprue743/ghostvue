# TypeScript standard

TypeScript is part of the product. Public types should make valid use easy to
discover and invalid use difficult to express without requiring type gymnastics
that maintainers cannot explain.

The shared configuration enables `strict`, `noUncheckedIndexedAccess`,
`exactOptionalPropertyTypes`, `noImplicitOverride`,
`useUnknownInCatchVariables`, and related consistency checks. `skipLibCheck`
remains enabled because third-party declaration compatibility is outside this
library's control; all project source and emitted declarations are still checked.

The workspace currently pins TypeScript 6 even though TypeScript 7 is available,
because the current `typescript-eslint` compiler integration does not yet support
the TypeScript 7 API. Revisit the pin once the lint stack declares support; do not
upgrade only the compiler and silently lose type-aware linting.

## Rules

- Do not use routine `any`; use `unknown` at untrusted boundaries and narrow it.
- Avoid non-null assertions. When an invariant makes one necessary, document the
  invariant next to the assertion.
- Avoid assertions used only to silence inference. Prefer validation, narrowing,
  or a clearer model.
- Use meaningful generic parameter names for public APIs.
- Prefer readable types over deeply recursive or distributive cleverness.
- Type props, emits, slots, configuration, events, and exposed methods
  intentionally.
- Make cross-package type relationships explicit. Do not duplicate a contract
  owned by another package and rely on incidental structural compatibility;
  import and use the canonical type directly, extend or intersect it when adding
  fields, or use a named typed adapter when the representations intentionally
  differ.
- Preserve consumer types through accessors and configuration where practical.
- Use type-only imports and exports when a symbol has no runtime role.

Compile-time API tests should be added when the first meaningful inference or
generic contract exists. An empty type-test harness now would protect nothing;
future tests may use `vue-tsc` fixtures or a dedicated tool if diagnostics need
more precise assertions.

`pnpm typecheck` checks only the workspace packages, so `pnpm typecheck:root`
(part of `pnpm verify:static`) checks the files the root `tsconfig.json`
includes: integration and e2e tests, the root configs, and the `scripts/lib`
and theme script declarations as the tests use them. It runs
`vue-tsc -p tsconfig.tests.json`, which extends the root config without its
project references (`tsc -p tsconfig.json` stops at TS6306 because
`apps/playground` is not composite) and resolves `@ghostvue/vue` and
`@ghostvue/themes` to source as Vitest does. `skipLibCheck` still skips the
bodies of `.d.ts` files, so a declaration is checked only where a test uses
it. `tsconfig.tests.json` excludes a few files by name, each with its reason:
a test whose fix needs a declaration for a guarded script, the opt-in layout
types, and root files outside `tests/` that still have errors, along with the
tests that import them. Remove an entry once its file passes.

## strictTemplates

GhostVue's public types support `vueCompilerOptions.strictTemplates` for native
attributes, listeners and the theme utility attributes. A consumer who turns it
on gets errors for real mistakes, such as a misspelled prop, and not for
ordinary usage. It stays optional for consumers.

Each failure group has a fixture in `packages/themes/type-tests-strict/`:

| Group                                                                                            | Fixture                     | Status                                                                         |
| ------------------------------------------------------------------------------------------------ | --------------------------- | ------------------------------------------------------------------------------ |
| 1. Native attributes and listeners (`id`, `name`, `placeholder`, `href`, `role`, `@click`)       | `FallthroughAttributes.vue` | Passes                                                                         |
| 2. Props for a component `as` target (`:as="RouterLink" to="/settings"`)                         | `PolymorphicAs*.vue`        | Passes for every part a user acts on (see [Polymorphic `as`](#polymorphic-as)) |
| 3. `v-model` onto a narrower ref than the emitted union                                          | `ModelUnions.vue`           | Passes (see [`v-model` unions](#v-model-unions-group-3))                       |
| 4. The [theme utility attributes](#data-and-utility-attributes) on plain elements and components | `UtilityAttributes.vue`     | Passes                                                                         |
| 5. Opt-in `data-layout`, `data-layout-*` and `--ghost-layout-*`                                  | `LayoutAttributes.vue`      | Passes                                                                         |

`AllComponents.ts` checks groups 1 and 4 for every component exported from
`@ghostvue/vue` and `@ghostvue/themes`, so a new component that does not admit
its host attributes fails without anyone adding it to a fixture.
`QueryBuilder.vue` covers a generic component in a template: `GhostQueryBuilder`
inferred from its `fields`, a typed template ref, and the `value` slot narrowed
by `fieldId` for a custom editor. It passes.
Group 5 lives in `packages/themes/type-tests-strict-layout/`, a second program
that references the opt-in `@ghostvue/themes/layout` types the way an app does,
because the augmentation applies to a whole program. `UtilityAttributes.vue`
records that `data-layout` stays untyped without it.
`pnpm types:strict-templates` prints the counts, and
`pnpm types:strict-templates --check` runs in `pnpm verify:static`: it fails on
any fixture diagnostic outside the known gaps, and when a known gap's count
changes (update `KNOWN_GAPS` in `scripts/strict-templates-baseline.mjs` and this
section together). vue-tsc reports only the first unknown attribute per element,
so counts are lower bounds.

When the fixtures were added, they produced 18 diagnostics (9, 1, 4 and 4 for
groups 1 to 4). They now produce none. Group 2 is fixed for the parts listed
under [Polymorphic `as`](#polymorphic-as), which the `PolymorphicAs*.vue`
fixtures cover. Content, group and label parts still type only their default
target. Library source templates
produce 264 more, mostly `data-part` on plain elements. The check reports those
but does not fail on them, because consumers compile against the published
declarations, not GhostVue's templates.

### Fallthrough attributes

Decision: a component's public prop type is its declared props plus the
attributes of the element that receives its fallthrough attributes.

- **Headless SFCs** intersect their props with
  `GhostHostAttributes<Tag, Omitted>` behind a `@vue-ignore` comment:

  ```ts
  withDefaults(
    defineProps<
      {
        disabled?: boolean
        type?: GhostButtonType
      } & /* @vue-ignore */ GhostHostAttributes<'button', 'disabled' | 'type'>
    >(),
    { disabled: false, type: 'button' },
  )
  ```

  `@vue-ignore` keeps the attributes out of Vue's runtime prop list, so they
  stay fallthrough attributes, while vue-tsc and the published declarations
  include them. Never read them from `props`; use `useAttrs()`.

- **`Tag`** is the element that receives the attributes. For a polymorphic
  component it is the default `as` target. A union (`'label' | 'input'`) admits
  both elements' attributes, for components that split attributes, such as the
  choice cards.
- **`Omitted`** lists declared props and emitted events with the same name as a
  host attribute (`disabled`, `value`, `dir`, `onSubmit` on `GhostForm`).
  Without it the two types intersect and the declared type narrows or becomes
  `never`. `pnpm manifests` reports every such collision in a headless SFC,
  and leaves host attributes out of component manifests and docs API tables.
- **Renderless components** (providers and roots that render only their slot,
  and portals) do not declare host attributes, since Vue has no element to put
  them on. They are listed in `AllComponents.ts`.
- **Themed wrappers** export
  `XComponent as GhostThemedComponent<typeof XComponent, typeof Inner>`, where
  `Inner` is the component the wrapper forwards `attrs` to. The public type is
  the wrapper's props plus everything `Inner` accepts that the wrapper does not
  redeclare. Generic wrappers that are already cast by hand (`GhostSelect`,
  `GhostStepper`) intersect `GhostHostAttributes` into their setup props type.
  Wrappers of a component with a typed `as` target use
  `GhostThemedPolymorphicComponent` (see [Polymorphic `as`](#polymorphic-as)).
- The new-component scaffold starts with both patterns.
- **Type-check cost.** Checking the library source is slower: vue-tsc turns a
  type-declared props object with `withDefaults` into a runtime props option
  key by key, so each component's few hundred host attributes go through
  Vue's prop inference. Checking `@ghostvue/vue` and `@ghostvue/themes` from
  source takes about 1.5 and 2.4 times as long as before. The published
  declarations reference `__VLS_Props` directly, so consumers do not pay this
  per-key cost. `pnpm manifests` reads a stub where `GhostHostAttributes`
  adds nothing, which keeps its run at its earlier time, and checks collisions
  against the host element's attribute names instead.

Alternatives considered:

- vue-tsc's `fallthroughAttributes` option infers the attribute type, but only
  from a single root with inherited attributes or a literal
  `v-bind="$attrs"`. Most GhostVue components merge `attrs` into computed
  bindings, so it would miss them.
- Casting each export in the generated barrel would keep SFC sources unchanged,
  but generic SFCs are typed as functions and would lose their type parameters.
- A `data${Capitalize<string>}` index signature in every props type would
  admit any data attribute, but an interface-typed props object (such as a
  `GhostTagsInputProps` value passed to `h()` or `mount()`) is not assignable
  to a type with an index signature.

### Data and utility attributes

Vue's `HTMLAttributes` declares no `data-*` keys, so strict templates reject any
data attribute on a plain element, GhostVue or not. On a component, vue-tsc
camelizes `data-testid` to `dataTestid` before matching it against props.

- `@ghostvue/themes` types its own utilities. It adds the attributes below to
  Vue's `HTMLAttributes` (plain elements) and their camelized names, such as
  `dataGhostMode`, to `GhostCustomAttributes` (every GhostVue component). The
  built-in values autocomplete.

  | Attribute            | Accepts                                                                                            |
  | -------------------- | -------------------------------------------------------------------------------------------------- |
  | `data-ghost-theme`   | A built-in palette name, or any string for your own palette                                        |
  | `data-ghost-mode`    | `light`, `dark`                                                                                    |
  | `data-ghost-density` | `compact`, `comfortable`, `spacious`                                                               |
  | `data-elevation`     | `0` to `5`, as a string or a number                                                                |
  | `data-material`      | `glass`, `grain`, `solid`, or any string for a material you add                                    |
  | `data-gradient`      | `accent`, `aurora`, `border`, or any string for a gradient you add                                 |
  | `data-motion`        | `standard`, `decelerate`, `accelerate`, `spring-gentle`, `spring-snappy`, `spring-bouncy`, `enter` |
  | `data-interactive`   | `spotlight`, or any string, because it is a space-separated list                                   |

  In the closed sets any other value is an error, also without
  `strictTemplates`, because Vue checks the values of attributes it knows.

- The [layout utilities](../themes/layout.md#typing) are typed only for apps
  that reference the types-only `@ghostvue/themes/layout` entry. It adds
  `data-layout`, `data-layout-gap`, `data-layout-fit` and `data-layout-corner`
  with closed value sets, so unknown values are errors, and `--ghost-layout-min`
  and `--ghost-layout-corner-inset` to Vue's `CSSProperties`.
- For other data attributes, consumers either set
  `vueCompilerOptions.dataAttributes: ["data-*"]`, which skips checking them on
  elements and components, or augment `GhostCustomAttributes` in
  `@ghostvue/vue` with camelized keys (`dataTestid?: string`) for GhostVue
  components only. Without either, `data-testid` on a themed component is an
  error; `UtilityAttributes.vue` records it with a `@vue-expect-error`, so the
  fixture fails if that changes.

### Polymorphic `as`

Decision: a polymorphic component's attribute type follows its `as` target.
These components adopt it, headless and themed:

- `GhostLink` and `GhostBreadcrumbLink` (the pilot).
- Overlay triggers: `GhostDialogTrigger`, `GhostDrawerTrigger`,
  `GhostPopoverTrigger`, `GhostTooltipTrigger`, `GhostHoverCardTrigger`.
- Menu triggers: `GhostDropdownMenuTrigger`, `GhostContextMenuTrigger`,
  `GhostMenubarTrigger`.
- Disclosure triggers: `GhostCollapsibleTrigger`, `GhostAccordionTrigger`.
- Overlay close parts: `GhostDialogClose`, `GhostDrawerClose`,
  `GhostPopoverClose`. (`GhostToastClose` always renders a native button and
  has no `as`.)
- Menu items: the item, checkbox item and radio item of the dropdown menu,
  context menu and menubar.
- Items and options: `GhostTabsTrigger`, `GhostToggleGroupItem`,
  `GhostSegmentedControlItem`, `GhostSelectOption`, `GhostComboboxOption`,
  `GhostCommandPaletteItem`, `GhostTreeTrigger`, and `GhostListboxOption`,
  which takes a tag only.
- Field triggers: `GhostSelectTrigger`, `GhostComboboxTrigger`,
  `GhostTreeSelectTrigger`, `GhostColorPickerTrigger`,
  `GhostCommandPaletteTrigger`.
- Text fields: `GhostComboboxInput`, `GhostCommandPaletteInput`,
  `GhostMentionInput` (components only).
- Navigation: `GhostCalendarPrevButton`, `GhostCalendarNextButton`,
  `GhostNavigationShellTrigger`, `GhostNavigationShellContent`,
  `GhostScrollSpyLink`.
- `GhostCard`, which takes a fixed set of tags, so `href` needs `as="a"`.

So `<GhostDialogTrigger :as="GhostButton" variant="soft" size="sm">` and
`<GhostDialogClose :as="GhostButton" variant="ghost">` type `variant` and
`size` against `GhostButton`. A trigger's or close part's own props win over
the target's: `disabled` is the part's prop. Every converted trigger except
`GhostContextMenuTrigger` (which sets `aria-disabled` instead), and every
converted close part, also forwards it to a component target.

Every other component that accepts `as` types only its default target, on
purpose: content panels, groups, labels, titles, separators, lists, overlays,
static text and calendar days. Global attributes such as `id`, `role` and
`aria-*` work for any target there, but attributes of another element and props
of a component target are not typed. `tests/integration/polymorphic-as.test.ts`
lists each of them with its reason. It fails when a component with `as` neither
types its target nor is listed, and when a typed one has no type test.

`GhostButton` has no `as`: it always renders a native button. For a link that
looks like a button, use
`<GhostLink :as="RouterLink" to="/settings" appearance="button">`.

The pattern, as `GhostLink` uses it:

- **Headless SFC.** `as` is a type parameter whose default is the default tag,
  and the attributes come from `GhostAsAttributes`:

  ```vue
  <script setup lang="ts" generic="TTarget extends GhostLinkElement = 'a'">
  const { as = 'a', disabled = false } = defineProps<
    {
      as?: TTarget | GhostLinkElement
      disabled?: boolean
    } & /* @vue-ignore */ GhostAsAttributes<TTarget, 'a', 'as' | 'disabled'>
  >()
  </script>
  ```

  `GhostAsAttributes<Target, DefaultTag, Declared>` gives a tag target's
  element attributes. For a component target it gives the component's props
  (required ones stay required, so `:as="RouterLink"` without `to` is an
  error) plus the `DefaultTag` attributes the target does not declare, because
  the target usually renders that element and receives them as fallthrough
  attributes. `Declared` lists the component's own props, which always win.
  `Intercepted` lists attributes the component consumes instead of passing
  to a component target (`GhostLink` sets `href` on a native anchor only).
  They are typed `?: never` for a component target, even when the target
  declares them, so the type never promises the target a value it does not
  receive.
  Anything else (no `as`, an unknown custom element name, a value typed only
  as `Component`) falls back to `DefaultTag`.

- **Defaults.** Use destructure defaults, not `withDefaults`. Code that
  passes the props object to a shared helper (the dialog and drawer triggers
  call `useDialogTriggerPart`) passes an object with getters for the
  destructured props instead, which keeps them reactive. Inside the SFC
  `TTarget` is unresolved, and `withDefaults` maps over the keys of the whole
  props type, so it cannot find the declared props next to the
  type-parameterized attributes. Destructure defaults compile to the same
  runtime defaults, and vue-component-meta reads them for manifests. A
  `false` default for a Boolean prop trips
  `@typescript-eslint/no-useless-default-assignment` (Vue casts an absent
  Boolean prop to `false`); keep it, with a scoped disable, so the manifest
  still records the default.
  `GhostAsAttributes` also wraps its result in a check that is always true for
  a concrete target. While `TTarget` is unresolved, that check gives the
  attributes a constraint with no known keys, instead of an index signature
  that hides the declared props.
- **Render functions.** Two details keep `h(GhostLink, { href }, () => '…')`
  and `mount(GhostLink, …)` compiling. `as` is typed `TTarget | GhostLinkElement`:
  relating a generic SFC to the non-generic function type `h()` expects can
  infer a single member of the constraint (`string`), which would then reject
  the props. `no-duplicate-type-constituents` flags the union; disable
  it on that line with a reason. And slots are optional (`default?(): unknown`), as in the other
  generic SFCs, because the function's context parameter requires every
  declared slot.
- **Default type argument.** `= 'a'` documents the default target. An omitted
  `as` resolves to the anchor through either the default or the
  `DefaultTag` fallback.
- **Themed wrapper.** A generic SFC is typed as a function, so
  `GhostThemedComponent` sees only its erased signature. Cast the wrapper with
  `GhostThemedPolymorphicComponent<typeof Wrapper, AsTarget, DefaultTag>`. Its
  generic construct signature takes the props, so the template type checker
  infers the target from `:as`. The wrapper's own props win over the target's
  (themed `GhostLink`'s `variant` is its own, not `GhostButton`'s). The render
  function keeps calling `h(Inner, ...)` (see **Render functions**).
  Unlike `GhostThemedComponent`, this type does not add the unstyled
  component's props, so the wrapper declares every prop of the unstyled
  component it should expose (themed `GhostContextMenuTrigger` declares
  `longPressDelay` and forwards it with the same default).
- **Manifests.** vue-component-meta reports the prop type with the type
  parameter (`GhostLinkElement | TTarget`), as it does for other generic SFCs
  (`readonly TValue[]`), so the prop description mentions `TTarget`.
  `pnpm manifests` reads a stub of `GhostAsAttributes` that adds nothing, like
  `GhostHostAttributes`.
- **Type-check cost.** The pilot did not measurably change vue-tsc time
  (median of three cold runs before and after: `@ghostvue/vue` 37.0 s and
  36.3 s, `@ghostvue/themes` 27.1 s and 26.9 s).
- **Generic targets.** A generic SFC used as a target (`:as="GhostTabsTrigger"`)
  has an index signature in its props when `strictTemplates` is off.
  `GhostAsAttributes` drops that signature and keeps the named props, so a
  missing required prop of the target is still an error.
- **Template refs and `InstanceType`.** A headless generic SFC is a function
  type, so `InstanceType<typeof GhostTabsTrigger>` does not resolve. Use the
  exposed type (`GhostTabsTriggerExposed`) for a template ref and
  `Parameters<typeof GhostTabsTrigger>[0]` for the props. `InstanceType` of the
  themed component still works, except for parts that `@ghostvue/themes` exports
  without a wrapper, such as `GhostSelectOption`. `AllComponents.ts` lists them.
- **Tests.** Add the component to a `PolymorphicAs*.vue` fixture for both the headless
  and the themed component: a component target with a required prop
  (`RouterLink`; `vue-router` is a development dependency of
  `@ghostvue/themes` for this fixture only), a `@vue-expect-error` for a
  missing and for a mistyped required prop, and an element target. For a
  family, cover every themed member and at least one headless member;
  triggers and close parts also check `GhostButton` as a target (`variant` and `size`, and a
  `@vue-expect-error` for a value outside their unions).
- **Compatibility.** An element target now admits only that element's
  attributes, so `GhostBreadcrumbLink as="button" href="..."` becomes an
  error. Note this in the Changeset.

For a component that types only its default target, pass target props in an
object, which strict templates do not check per key:
`<GhostTabsContent :as="Panel" v-bind="{ tone: 'soft' }">`.

### `v-model` unions (group 3)

The `update:modelValue` payload is narrowed where the runtime guarantees it,
following the
[Slider](/specs/slider#narrowed-model-typing-amendment) and
[Select](/specs/select#narrowed-model-typing-amendment) amendments:

- `GhostSlider` is generic on `range` and emits `GhostSliderModelValue<Range>`:
  a `number` without `range`, a `readonly [number, number]` with it, and the
  `GhostSliderValue` union when `range` is a `boolean` expression.
- `GhostSelect` is generic on the type of `defaultValue` and emits
  `GhostSelectModelValue<Multiple, Seed>`: `string` when `default-value` is a
  string, because a form reset then restores that string, and
  `string | undefined` otherwise. `GhostTreeSelect` follows the same rule with
  `GhostTreeSelectModelValue<Seed>`
  ([contract](/specs/tree-select#tree-select-model-type)).
- `GhostTree` is generic on `selectionMode` and `allowDeselect` and emits
  `GhostTreeModelValue<Mode, Deselect>`: `string[]` in multiple mode, else
  `string`, or `string | undefined` with `allowDeselect`
  ([contract](/specs/tree#tree-model-types)).
- `GhostCalendar` and `GhostDatePicker` are generic on `selectionMode`. They
  emit `GhostCalendarModelValue<Mode>` and `GhostDatePickerModelValue<Mode>`: a
  `CalendarDate`, or a `start` and `end` pair in range mode. The date picker
  also emits `null` ([calendar](/specs/calendar#calendar-model-types),
  [date picker](/specs/date-picker#date-picker-model-types)).
- `GhostCombobox` is generic on `multiple` and emits
  `GhostComboboxModelValue<Multiple>`: `string[]` with `multiple` and
  `string | undefined` without it. A `defaultValue` does not narrow it further,
  because `allowDeselect` can clear any selection.

`ModelUnions.vue` binds a `ref<number>` and a `ref<string>` (with
`default-value`), and `ModelNarrowing.vue` covers each row, the wide refs, and
the bindings that must still fail. `h()` erases a generic component's type
parameter to its constraint, so `h(GhostSlider, …)` gets the union unless it
is instantiated, as in `h(GhostSlider<false>, …)`. The same rule could narrow
`GhostSegmentedControl` and `GhostToggleGroup`, which still emit unions; they
have no fixture yet.
