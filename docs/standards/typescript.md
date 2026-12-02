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

GhostVue does not yet pass `vueCompilerOptions.strictTemplates`. With the flag
on, ordinary usage fails in four ways, each covered by one fixture in
`packages/themes/type-tests-strict/`:

1. **Fallthrough attributes** (`FallthroughAttributes.vue`). Native attributes
   and listeners such as `id`, `name`, `placeholder`, `href`, `role` and
   `onClick` are forwarded to the root element at runtime, but no headless or
   themed component's public type admits them.
2. **Props for the `as` target** (`PolymorphicAs.vue`). `GhostLink` with
   `:as="GhostButton" variant="soft"` rejects `variant`, because the link's
   prop type does not depend on the chosen target.
3. **`v-model` unions** (`ModelUnions.vue`). `GhostSlider` emits
   `GhostSliderValue` (a number or a two-number tuple) and `GhostSelect` emits
   `string | undefined`, so neither binds to a `ref<number>` or `ref<string>`.
4. **Utility attributes** (`UtilityAttributes.vue`). `data-gradient` and
   `data-material` are rejected on plain elements and on components. Vue's
   `HTMLAttributes` declares no `data-*` keys, so plain elements fail for any
   data attribute, including GhostVue's own `data-part` in library templates.

Run `pnpm types:strict-templates` for current counts. At the time the fixtures
were added, they produced 18 diagnostics (9, 1, 4 and 4 for groups 1 to 4), and
library source templates produced 82 more, mostly `data-part` on plain elements.
vue-tsc reports only the first unknown attribute per element, so these are
lower bounds. Library source diagnostics do not reach consumers, who compile
against the published declarations.

A typing approach for fallthrough attributes and polymorphic `as` has not been
chosen yet. Record it here when it is, together with any change to group 3.
