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

## strictTemplates

GhostVue's public types support `vueCompilerOptions.strictTemplates` for native
attributes, listeners and the theme utility attributes. A consumer who turns it
on gets errors for real mistakes, such as a misspelled prop, and not for
ordinary usage. It stays optional for consumers.

Each failure group has a fixture in `packages/themes/type-tests-strict/`:

| Group                                                                                      | Fixture                     | Status    |
| ------------------------------------------------------------------------------------------ | --------------------------- | --------- |
| 1. Native attributes and listeners (`id`, `name`, `placeholder`, `href`, `role`, `@click`) | `FallthroughAttributes.vue` | Passes    |
| 2. Props for a component `as` target (`:as="GhostButton" variant="soft"`)                  | `PolymorphicAs.vue`         | Known gap |
| 3. `v-model` onto a narrower ref than the emitted union                                    | `ModelUnions.vue`           | Known gap |
| 4. `data-gradient` and `data-material` on plain elements and components                    | `UtilityAttributes.vue`     | Passes    |

`AllComponents.ts` checks groups 1 and 4 for every component exported from
`@ghostvue/vue` and `@ghostvue/themes`, so a new component that does not admit
its host attributes fails without anyone adding it to a fixture.
`pnpm types:strict-templates` prints the counts, and
`pnpm types:strict-templates --check` runs in `pnpm verify:static`: it fails on
any fixture diagnostic outside the known gaps, and when a known gap's count
changes (update `KNOWN_GAPS` in `scripts/strict-templates-baseline.mjs` and this
section together). vue-tsc reports only the first unknown attribute per element,
so counts are lower bounds.

When the fixtures were added, they produced 18 diagnostics (9, 1, 4 and 4 for
groups 1 to 4). They now produce 5 (0, 1, 4 and 0). Library source templates
produce 84 more, mostly `data-part` on plain elements. The check reports those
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

- `@ghostvue/themes` types its own utilities: it adds `data-gradient` and
  `data-material` to Vue's `HTMLAttributes` (plain elements) and `dataGradient`
  and `dataMaterial` to `GhostCustomAttributes` (every GhostVue component). The
  built-in values autocomplete, and other strings are accepted for theme-defined
  ones.
- For other data attributes, consumers either set
  `vueCompilerOptions.dataAttributes: ["data-*"]`, which skips checking them on
  elements and components, or augment `GhostCustomAttributes` in
  `@ghostvue/vue` with camelized keys (`dataTestid?: string`) for GhostVue
  components only.

### Polymorphic `as`

Decision: the host attribute type follows the default `as` target. Global
attributes such as `id`, `role` and `aria-*` therefore work for any target.
Attributes specific to another element (`href` on a component whose default is
a button) and props for a component target (group 2) are not typed.

The planned fix for group 2 is to make `as` a type parameter of the headless
SFC (`generic="T extends GhostAsTarget"`) and derive the attribute type from it:
an element tag's attributes, or the target component's props. It is not done
yet because about 120 components accept `as`, generic SFCs are typed as
functions (so each themed wrapper needs a hand-written cast, as `GhostSelect`
has), and vue-component-meta reads them differently. Until then, pass target
props in an object, which strict templates do not check per key:
`<GhostLink :as="GhostButton" v-bind="{ variant: 'soft' }">`.

### `v-model` unions (group 3)

`GhostSlider` emits `GhostSliderValue` (a number, or a two-number tuple with
`range`), and `GhostSelect` emits `string | undefined` because it can be
cleared. Binding either to a `ref<number>` or `ref<string>` is a type error
under strict templates. Narrowing the emitted type needs the model type to
depend on `range` or on whether clearing is possible, which is a public API
change for each component. The proposed typings, awaiting maintainer
approval, are in the
[Slider](/specs/slider#narrowed-model-typing-amendment) and
[Select](/specs/select#narrowed-model-typing-amendment) specifications.
