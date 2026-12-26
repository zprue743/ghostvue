import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/** @type {import('dependency-cruiser').IConfiguration} */
const config = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment:
        'Circular imports obscure dependency direction and can break initialization order.',
      from: {},
      to: {
        circular: true,
        // A cycle that only types close is gone at run time.
        viaOnly: { dependencyTypesNot: ['type-only'] },
      },
    },
    {
      name: 'shared-no-internal-dependencies',
      severity: 'error',
      comment:
        '@ghostvue/shared has no internal workspace dependencies (docs/architecture/package-boundaries.md).',
      from: {
        path: '^packages/shared/',
      },
      to: {
        path: '^(@ghostvue/(core|vue|themes|eslint-plugin|mcp)(/|$)|packages/(core|vue|themes|eslint-plugin|mcp)/)',
      },
    },
    {
      name: 'core-no-vue-or-themes',
      severity: 'error',
      comment:
        '@ghostvue/core is the Vue-free engine: it runs on a server without Vue and depends on no GhostVue package (docs/adr/0016-vue-free-engine.md).',
      from: {
        path: '^packages/core/',
      },
      to: {
        path: '^(@ghostvue/(shared|vue|themes|nuxt|eslint-plugin|mcp)(/|$)|packages/(shared|vue|themes|nuxt|eslint-plugin|mcp)/)|(^|node_modules/)(@vue/[^/]+|vue)(/|$)',
      },
    },
    {
      name: 'virtual-window-no-imports',
      severity: 'error',
      comment:
        'The windowing math for long lists runs without Vue or a browser, so it imports nothing; focus and measuring belong to the composables that call it (docs/plans/shared-row-virtualization.md, section 8).',
      from: {
        path: '^packages/vue/src/virtual-window\\.ts$',
      },
      to: {},
    },
    {
      name: 'vue-no-themes',
      severity: 'error',
      comment:
        '@ghostvue/vue must remain headless and never depend on @ghostvue/themes or the Node-only @ghostvue/eslint-plugin (docs/architecture/package-boundaries.md).',
      from: {
        path: '^packages/vue/',
      },
      to: {
        path: '^(@ghostvue/(themes|eslint-plugin|mcp)(/|$)|packages/(themes|eslint-plugin|mcp)/)',
      },
    },
    {
      name: 'headless-showcase-no-themes',
      severity: 'error',
      comment:
        'The headless billing showcase proves the screen can be built from @ghostvue/vue alone, styled by its own stylesheet, so nothing under its folder may import @ghostvue/themes (docs/examples/billing-headless.md).',
      from: {
        path: '^apps/docs/showcases/billing-headless/',
      },
      to: {
        path: '(^|node_modules/)@ghostvue/themes(/|$)|^packages/themes/',
      },
    },
    {
      name: 'themes-only-depends-on-vue',
      severity: 'error',
      comment:
        '@ghostvue/themes may only depend on @ghostvue/vue among workspace packages; tooling such as @ghostvue/eslint-plugin is never a runtime dependency (scripts/workspace-packages.mjs).',
      from: {
        path: '^packages/themes/',
      },
      to: {
        path: '^(@ghostvue/(core|shared|eslint-plugin|mcp)(/|$)|packages/(core|shared|eslint-plugin|mcp)/)',
      },
    },
    {
      name: 'eslint-plugin-no-internal-dependencies',
      severity: 'error',
      comment:
        '@ghostvue/eslint-plugin runs in Node inside ESLint and reads component contracts from generated manifest data, never from another workspace package (scripts/workspace-packages.mjs).',
      from: {
        path: '^packages/eslint-plugin/',
      },
      to: {
        path: '^(@ghostvue/(shared|core|vue|themes|mcp)(/|$)|packages/(shared|core|vue|themes|mcp)/)',
      },
    },
    {
      name: 'mcp-no-vue',
      severity: 'error',
      comment:
        '@ghostvue/mcp is a Node-only MCP stdio server that reads bundled manifest, example, docs, and token assets; it may depend on @ghostvue/core only and never loads Vue, @ghostvue/vue, @ghostvue/themes, or @ghostvue/shared (docs/adr/0015-mcp-server-first-release.md).',
      from: {
        path: '^packages/mcp/',
      },
      to: {
        // Matches bare specifiers, resolved node_modules paths, and workspace
        // links (which resolve to packages/<name>/). Anchoring on node_modules
        // keeps an mcp-local folder named `vue` from tripping the rule.
        path: '(^|node_modules/)(vue|@vue/[^/]+|@ghostvue/(shared|vue|themes|nuxt|eslint-plugin))(/|$)|^packages/(shared|vue|themes|nuxt|eslint-plugin)/',
      },
    },
    {
      name: 'cli-no-internal-dependencies',
      severity: 'error',
      comment:
        'The ghostvue command runs in projects that have no GhostVue package yet, so it loads neither Vue nor another workspace package; data is copied in at build time (docs/plans/cli.md).',
      from: {
        path: '^packages/cli/',
      },
      to: {
        path: '(^|node_modules/)(vue|@vue/[^/]+|@ghostvue/[^/]+)(/|$)|^packages/(?!cli/)',
      },
    },
    {
      name: 'no-imports-from-cli',
      severity: 'error',
      comment:
        'The ghostvue command has no JavaScript API, so no package or app may import it (docs/plans/cli.md).',
      from: {
        path: '^(packages|apps|examples)/',
        pathNot: '^packages/cli/',
      },
      to: {
        path: '(^|node_modules/)ghostvue(/|$)|^packages/cli/',
      },
    },
    {
      name: 'library-packages-no-nuxt',
      severity: 'error',
      comment:
        'Only @ghostvue/nuxt may depend on Nuxt or unplugin-vue-components; shared, core, vue, and themes stay framework-integration-free (docs/architecture/package-boundaries.md). GhostVueResolver matches the unplugin contract structurally.',
      from: {
        path: '^packages/(shared|core|vue|themes)/',
      },
      to: {
        // Matches bare specifiers and resolved node_modules / packages/ paths.
        path: '(^|/)(@ghostvue/nuxt|nuxt|@nuxt/[^/]+|unplugin-vue-components)(/|$)',
      },
    },
    {
      name: 'nuxt-only-depends-on-vue-and-themes',
      severity: 'error',
      comment:
        '@ghostvue/nuxt may only depend on @ghostvue/vue and @ghostvue/themes among workspace packages (scripts/workspace-packages.mjs).',
      from: {
        path: '^packages/nuxt/',
      },
      to: {
        path: '^(@ghostvue/(core|shared|mcp)(/|$)|packages/(core|shared|mcp)/)',
      },
    },
    {
      name: 'no-cross-package-relative-src',
      severity: 'error',
      comment:
        'Workspace packages must import sibling packages via their package name, not relative paths into another package.',
      from: {
        path: '^packages/([^/]+)/',
      },
      to: {
        dependencyTypes: ['local'],
        path: '^packages/(?!$1/)[^/]+/',
      },
    },
    {
      name: 'no-dist-imports',
      severity: 'error',
      comment:
        'Source files must not import directly from build output (dist) directories.',
      from: {},
      to: {
        dependencyTypes: ['local'],
        path: '(^|/)dist(/|$)',
      },
    },
    {
      name: 'no-package-dist-subpath-imports',
      severity: 'error',
      comment: 'Source files must not import package dist subpaths directly.',
      from: {},
      to: {
        path: '^(@[^/]+/[^/]+/dist(/|$)|[^/@][^/]*/dist(/|$))',
      },
    },
  ],
  options: {
    // Also follow `import type`, which TypeScript removes: a published type
    // needs the package it comes from as much as a value does.
    tsPreCompilationDeps: true,
    doNotFollow: {
      path: ['(^|/)node_modules/', '(^|/)dist/'],
    },
    exclude: {
      path: [
        '(^|/)generated/',
        '(^|/)fixtures/',
        '(^|/)coverage/',
        '(^|/)\\.vitepress/(dist|cache)/',
        '(^|/)\\.registries/',
        '(^|/)\\.cache/declaration-build/',
        '(^|/)\\.(nuxt|output)/',
      ],
    },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
      mainFields: ['module', 'main', 'types', 'typings'],
    },
    reporterOptions: {
      text: {
        highlightFocused: true,
      },
    },
  },
}

// The caller's workspace owns its tsconfig, regardless of the process cwd.
export function createDependencyCruiserConfig(root) {
  return {
    ...config,
    options: {
      ...config.options,
      tsConfig: { fileName: resolve(root, 'tsconfig.json') },
    },
  }
}

export default createDependencyCruiserConfig(
  fileURLToPath(new URL('.', import.meta.url)),
)
