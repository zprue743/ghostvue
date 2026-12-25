/**
 * Executable catalog of library workspace packages.
 *
 * Package-boundary checks and the architecture docs stay aligned by reading
 * this list instead of restating the graph. Allowed edges match `docs/architecture/package-boundaries.md`.
 *
 * `publishable` separates the packages on the npm release train (GHO-217:
 * `0.1.0` of vue, themes, nuxt, eslint-plugin, and mcp; core since `0.9.0`,
 * ADR 0016) from internal packages
 * that stay `"private": true` and are never released. Boundary
 * checks cover every entry; release tooling (`release-dry-run.mjs`,
 * `check-export-integrity.mjs`, packed consumer smoke tests) reads only
 * {@link publishableWorkspacePackages}. Every source manifest, publishable or
 * not, keeps `"private": true` until a maintainer authorizes publication
 * (GHO-57).
 *
 * `commandOnly` marks a package whose only interface is its `bin` command: it
 * must have one, and it may not declare `exports`, `main` or `types`.
 */
export const workspacePackages = [
  {
    directory: 'shared',
    publishable: false,
    name: '@ghostvue/shared',
    responsibility: 'Proven framework-neutral low-level utilities.',
    allowedDependencies: [],
  },
  {
    directory: 'core',
    publishable: true,
    name: '@ghostvue/core',
    responsibility:
      'Vue-free engine: pure functions and types that servers and `vue` share.',
    allowedDependencies: [],
    // A server installs this package alone (ADR 0016), so Vue is rejected in
    // every dependency group, as for `mcp` below.
    forbiddenDependencies: ['vue', '@ghostvue/vue', '@ghostvue/themes'],
  },
  {
    directory: 'vue',
    publishable: true,
    name: '@ghostvue/vue',
    responsibility: 'Vue lifecycle, reactivity, composables, and components.',
    allowedDependencies: ['@ghostvue/core', '@ghostvue/shared'],
  },
  {
    directory: 'themes',
    publishable: true,
    name: '@ghostvue/themes',
    responsibility: 'Optional theme and design-token infrastructure.',
    allowedDependencies: ['@ghostvue/vue'],
  },
  {
    directory: 'nuxt',
    publishable: true,
    name: '@ghostvue/nuxt',
    responsibility:
      'Optional Nuxt module: auto-imports headless components by default; themed wrappers and theme CSS on explicit opt-in.',
    allowedDependencies: ['@ghostvue/vue', '@ghostvue/themes'],
  },
  {
    directory: 'eslint-plugin',
    publishable: true,
    name: '@ghostvue/eslint-plugin',
    responsibility:
      'Node-only ESLint rules that check GhostVue component usage against manifests.',
    // Component contracts are compiled from packages/{vue,themes}/manifests at
    // registries:write time, so there is no runtime or source import edge.
    allowedDependencies: [],
  },
  {
    directory: 'mcp',
    publishable: true,
    name: '@ghostvue/mcp',
    responsibility:
      'Node-only MCP stdio server: read-only discovery over bundled manifests, examples, docs, and tokens.',
    allowedDependencies: ['@ghostvue/core'], // @ghostvue/* only; npm: sdk, zod, ajv per GHO-17 plan §7
    // Component, example, docs, and token data are copied into the package at
    // build time (GHO-17 plan §4), so the server must never load a Vue
    // runtime. These names are rejected in every dependency group, including
    // the external `vue` package that `allowedDependencies` cannot express.
    forbiddenDependencies: ['vue', '@ghostvue/vue', '@ghostvue/themes'],
  },
  {
    directory: 'cli',
    // Not on the release train yet. The npm name `ghostvue` has never been
    // published, and a release that contains it cannot finish until a
    // maintainer has set up publishing for that name (docs/plans/cli.md).
    publishable: false,
    commandOnly: true,
    name: 'ghostvue',
    responsibility:
      'Node-only command line tool: recognizes a project; the only tooling that may write into one.',
    allowedDependencies: [],
    // It runs inside projects before GhostVue is installed there, so it must
    // not need Vue or any GhostVue package, not even for its own tests.
    forbiddenDependencies: [
      'vue',
      '@ghostvue/shared',
      '@ghostvue/core',
      '@ghostvue/vue',
      '@ghostvue/themes',
      '@ghostvue/nuxt',
      '@ghostvue/eslint-plugin',
      '@ghostvue/mcp',
    ],
  },
]

/** Packages on the npm release train, in catalog (dependency) order. */
export const publishableWorkspacePackages = workspacePackages.filter(
  ({ publishable }) => publishable,
)
