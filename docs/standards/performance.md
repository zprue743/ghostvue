# Performance standard

Do not micro-optimize without evidence, but avoid architectural choices that make
future data-heavy interfaces expensive by default.

- Avoid accidental quadratic work in common paths.
- Avoid deep watches over large consumer datasets.
- Preserve consumer object identity where useful; do not clone entire inputs to
  create library ownership.
- Document caches, invalidation rules, and retained references.
- Benchmark behavior whose performance is part of the public expectation.
- Keep virtualization a reusable capability when evidence supports it, not a
  collection of slightly different component-specific hacks.
- Consider SSR, hydration, allocation, and cleanup costs as well as render time.

DataTable, Tree, Scheduler, Gantt, QueryBuilder, and similar possibilities will
need explicit performance budgets in their component specifications. Their
possible future existence does not justify implementing caches or virtualization
abstractions now.

## Bundle size and tree-shaking budgets

`pnpm size` (part of `pnpm verify:build`, after `pnpm build`) bundles small
consumer fixtures against each package's built `dist` and fails when a gzip
budget in `scripts/bundle-size-budgets/` is exceeded. There are two kinds of
fixture:

- **Package entries:** every JavaScript and CSS subpath in a package's
  `exports` map (`export * from '@ghostvue/vue'`, `import
'@ghostvue/themes/default.css'`, and so on). JSON subpaths are data for
  tooling and are not budgeted.
- **Single-component imports:** `export { GhostX } from '<package>'` for every
  component manifest that the package's main entry actually exports.

Each fixture is a minified Vite production build with package `sideEffects`
honored. Every `@ghostvue/themes` component fixture therefore includes the
shared stylesheet that the package entry imports. That stylesheet has its own
budget, `@ghostvue/themes/default.css`, so a fixture that contains exactly that
stylesheet is charged only for its JavaScript. A consumer importing one themed
component ships both, and the two budgets together limit that total. A fixture
with any other CSS is charged for all of it. Only `vue` stays external. Runtime dependencies such as
`@floating-ui/dom` and `@internationalized/date` are bundled, so their cost
counts against every import that needs them. Gzip sizes are measured separately
for JavaScript and CSS and then added together.

The check also fails when:

- a fixture has no budget, a budget has no fixture, or two files set the same
  budget;
- a fixture bundles the Vue runtime; or
- a fixture leaves any import other than `vue` external.

A failed build of a named import, such as a missing export, also fails the check.

`tests/integration/bundle-tree-shaking.test.ts` builds `@ghostvue/vue` with its
library config. It then checks that importing one component ships no other
component's definition, no positioning or date code, and no Vue runtime.

### One file per module

`@ghostvue/vue` publishes one file for each source module behind its few public
entries (`preserveModules` in `packages/vue/vite.config.ts`). A bundler removes
the exports that nobody uses, but it never splits a file over two chunks. Shipped
as a single file, the package would give every route of an app the components
that any route uses.

All entries come from one build, so a module exists once and shared state, such
as the open layers behind an outside press, stays shared between routes. Don't
add a second build or an entry that bundles its own copy: a combobox would then
close the dialog around it. The files are not public. Apps import only what the
`exports` map lists.

`tests/integration/route-splitting.test.ts` builds an app with lazy routes. It
fails when a route downloads a component that only another route uses, or when a
dialog and a combobox from different routes stop working together.

The price is a longer import where no bundler runs, such as on a server: about
0.25 s instead of 0.1 s, once per process.

### Updating budgets

Build with `NODE_ENV` unset or set to `production`. Under any other value,
`@vitejs/plugin-vue` compiles SFCs in development mode, which inflates every
component fixture.

Budgets start from measured sizes plus 10% headroom, rounded up to the next
100 bytes. After adding a component or making an intentional size change, run
`pnpm build && pnpm size:write --for <family>`, where `<family>` is the
component's registry slug, such as `button`. Commit the changed files, and
explain any budget increase in the PR description. The command raises only
entries that are over their budget, so other families keep their files. It
also lowers loose budgets in the named family. Do not raise a budget just to hide an
accidental regression. First look for the import that pulled in extra code, for
example a module-level call without a `/* @__PURE__ */` annotation.

Budgets live in one file per component family, so pull requests for different
components do not conflict. `shared.json` holds the entries that belong to no
family. Five of those grow with every component: the `@ghostvue/vue`,
`@ghostvue/vue/resolver`, `@ghostvue/themes` and `@ghostvue/themes/components`
entries, and `@ghostvue/themes/default.css`. A family file records what it adds
to them under `sharedGrowth`, and the budget of each is its `shared.json` value
plus all recorded growth. `sizes` in `shared.json` is what each total measured
when that budget was set, so the tool can tell how much a change adds:

```json
{
  "limits": { "@ghostvue/vue:GhostExample": 2400 },
  "sharedGrowth": { "@ghostvue/vue": 1800 }
}
```

Raises from separate pull requests therefore add up instead of overwriting each
other, and no pull request uses up the room of another. `size:write --for`
records everything a total grew beyond its recorded size. The check prints a
warning, but does not fail, when more than 100 bytes are unrecorded. Several pull
requests that ignore the warning can still exceed a shared total together.

`pnpm size:write --tighten` lowers every loose budget and folds recorded growth
back into `shared.json`. It never raises a budget that passes. It edits many
files, so run it when few component pull requests are open, such as before a
release.

On pull requests, CI posts the report as a single sticky comment and updates it
on every push. It also adds the report to the `bundle-size` job summary. Fork
PRs cannot be commented on with the read-only token; they still get the job
summary, and the budget is still enforced.
