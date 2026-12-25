# ADR 0016: Publish the Vue-free engine as `@ghostvue/core`

- Status: accepted
- Date: 2026-12-25
- Accepted: 2026-12-25 by @zprue743, as merged in
  [PR #1098](https://github.com/zprue743/ghostvue/pull/1098). Built for `0.9.0`,
  starting with `@ghostvue/core/query`.
- Decision owners: repository maintainers

## Context

GhostVue already contains logic that has nothing to do with Vue: matching a
record against a query, sorting and filtering table rows, checking a board move,
moving a Gantt task, laying out a chart, computing a line diff. A server needs
the same answers. An API that filters with its own copy of the query rules will
sooner or later return a different list than the screen shows.

Today a server gets the query functions only by importing `@ghostvue/vue`, which loads
Vue. The table, board, Gantt, scheduler, chart and diff logic is not exported at all. [ADR 0004](./0004-headless-styled-layering.md) reserves `@ghostvue/core` for
logic with "an approved framework-neutral contract". The package exists and is
empty, private and never published, and no published package may depend on it.

Two facts limit the choice:

- Most model files already import nothing from Vue at runtime. Some of their
  types do: `ghost-query-builder.ts`, `ghost-data-table.ts` and `ghost-diff.ts`
  import types from `vue`.
- The boundary check does not protect `core` from Vue. Adding
  `import { ref } from 'vue'` to `packages/core/src/index.ts` passes
  `pnpm boundaries` today, because the rule lists only GhostVue packages.

## Decision

Publish `@ghostvue/core` with pure functions and their types. `@ghostvue/vue`
depends on it and keeps exporting everything it exports today.

### What may live there

A function moves to `core` when a server consumer needs it and it meets all of
these:

- it takes plain data and returns plain data;
- it does not use Vue, the DOM, timers, network or stored state;
- the current time, time zone, and locale or comparator are required arguments. Table
  sorting uses the runtime's locale today, which would order rows differently on a
  server, so `vue` passes its current default explicitly;
- its types mention no Vue type.

Components, composables, controllers, focus and measurement stay in `vue`. An
engine is moved, not copied: one implementation, with its unit tests.

### Import direction

```text
core <- vue <- themes
  ^
  |
 mcp (build time only, as today)
```

- `core` depends on no GhostVue package. The unused dependency on
  `@ghostvue/shared` is removed.
- `core` may use one npm package, `@internationalized/date`, which the date
  models already need. Any other needs its own approval under the
  [dependency policy](../standards/dependencies.md).
- `vue` lists `core` as an ordinary dependency with `workspace:^`, the only internal
  range the release checks accept. The rule that siblings are peers protects packages that must exist once. `core` holds no
  state, so a second copy is harmless, and an application does not install it by
  hand.
- `mcp` keeps copying the manifest schema at build time.

### Public entry

`@ghostvue/core` gets one entry point per engine, such as
`@ghostvue/core/query`, `/table` and `/scheduler`, and no root entry that loads
all of them. A server that filters a list then never loads date code. The schema
files that are exported today stay.

The first release contains only the engines that have been moved. An empty
package is not published.

### Checks

1. `core-no-vue-or-themes` also rejects `vue` and `@vue/*`:

   ```js
   path: '^(@ghostvue/(shared|vue|themes|nuxt|eslint-plugin|mcp)(/|$)|packages/(shared|vue|themes|nuxt|eslint-plugin|mcp)/)|(^|node_modules/)(@vue/[^/]+|vue)(/|$)'
   ```

2. The catalog entry for `core` gets `allowedDependencies: []` and
   `forbiddenDependencies: ['vue', '@ghostvue/vue', '@ghostvue/themes']`, as
   `mcp` has. That rejects them in every group of `package.json`.
3. The boundary tests contain one allowed and one rejected case:

   ```ts
   // Allowed in packages/core/src
   import { parseDate } from '@internationalized/date'

   // Rejected in packages/core/src, also as `import type`
   import { ref } from 'vue'
   ```

4. `core` compiles without the DOM library, so `document` is a type error.
5. A packed smoke test installs the `core` tarball alone in an empty project on
   the lowest supported Node version. It imports every entry point, runs one
   query, compiles a TypeScript consumer without `skipLibCheck`, and fails if a
   `vue` folder exists in `node_modules`.
6. A packed test of `@ghostvue/vue` proves that its export list is
   unchanged. A function that `vue` already exports, such as `matchQueryExpression`,
   is the same object from both packages. Logic that `vue` keeps internal today stays
   internal there and is public only in `core`.

Check 1 was tried on 2026-12-25 and then reverted. With the rule extended, the
import above fails:

```text
[core-no-vue-or-themes] packages/core/src/index.ts -> node_modules/.pnpm/vue@3.5.45…/vue.d.mts
```

## Alternatives considered

**A subpath, `@ghostvue/vue/engine`.** No new package and no new release step.
The code would not load Vue, but installing it would: `vue` is a required peer,
so a plain API service installs Vue or gets a warning on every install. The
boundary between pure and Vue code would be a folder rule instead of a package.
This is the fallback if another published package is not wanted.

**Bundle `core` into `vue` and leave it private.** This changes nothing for the
server.

**One package per engine.** Six packages to release and keep in step, for
functions that are a few kilobytes each. Entry points give the same separation.

**Do nothing and document the rules.** The screen and the server drift apart, and
nobody can test it.

## Consequences

- Servers, workers and tests use the same rules as the screen.
- The npm release train grows by one package. The new one joins the
  fixed version group and the release checks.
- **The first publication needs a maintainer.** The name `@ghostvue/core` is not
  on npm yet, and trusted publishing must be configured for it.
- Published functions become a compatibility promise. An engine is therefore
  moved only when a server use exists, one per change.
- Table and diff types that mention Vue have to be split: the plain part moves to
  `core`, and the part with `VNode` or `Ref` stays in `vue`.

## Compatibility implications

Every import from `@ghostvue/vue` keeps working, with the same names and types.
Component behavior, SSR output, accessibility and browser support do not change.
Each moved engine is a minor release of both packages. A Changeset may then name
`@ghostvue/core`, which the release guide forbids today.

Nothing in the package graph changes until this record is accepted. The change
that implements it updates [package boundaries](../architecture/package-boundaries.md),
the catalog, the release guide and the checks together.
