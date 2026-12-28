import { version as coreVersion } from '../packages/core/package.json'
import { version as themesVersion } from '../packages/themes/package.json'
import { version as vueVersion } from '../packages/vue/package.json'
import type { GhostExampleLayer } from './registry'
import { exampleSetup, extraPackages, type ExampleSettings } from './setup'

/**
 * Packages that an example can add: `@ghostvue/core` in the version of the
 * page, and packages from other authors by the major version that this
 * repository tests the examples with. `tests/integration/example-setup.test.ts`
 * compares those with the root `package.json`.
 */
const versions = {
  '@ghostvue/core': coreVersion,
  '@formkit/core': '^2.10.0',
  '@formkit/vue': '^2.10.0',
  '@internationalized/date': '^3.12.0',
  '@vitejs/plugin-vue': '^6.0.0',
  typescript: '^6.0.0',
  'vee-validate': '^4.15.0',
  vite: '^8.0.0',
  vue: '^3.5.30',
}

/** Where the example's own file is in its sandbox. */
export function sandboxExamplePath(id: string): string {
  return `src/${id.split('/').pop() ?? id}.vue`
}

/**
 * A complete Vite project that runs one example, for an online sandbox:
 * its files by path.
 *
 * It holds the copied file and the `main.ts` that the docs page shows, so the
 * sandbox runs what a reader would paste. GhostVue has the exact version of
 * the page, because an example can use an API that an older one lacks.
 */
export function exampleSandbox(example: {
  id: string
  layer: GhostExampleLayer
  title: string
  /** Text of the example's file. */
  source: string
  settings: ExampleSettings
}): Readonly<Record<string, string>> {
  const { id, layer, title, source, settings } = example
  const extra = extraPackages[id] ?? []
  const packageJson = {
    name: id.replace('/', '-'),
    private: true,
    type: 'module',
    scripts: { dev: 'vite', build: 'vite build' },
    dependencies: {
      '@ghostvue/vue': vueVersion,
      ...(extra.includes('@ghostvue/core')
        ? { '@ghostvue/core': coreVersion }
        : {}),
      ...(layer === 'themed' ? { '@ghostvue/themes': themesVersion } : {}),
      ...Object.fromEntries(
        Object.entries(versions).filter(([name]) => extra.includes(name)),
      ),
      vue: versions.vue,
    },
    devDependencies: {
      '@vitejs/plugin-vue': versions['@vitejs/plugin-vue'],
      // The Vue compiler reads the prop types that an example imports with it.
      typescript: versions.typescript,
      vite: versions.vite,
    },
  }
  return {
    [sandboxExamplePath(id)]: source,
    'src/main.ts': exampleSetup(id, layer, settings),
    'index.html': `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${title.replace(/&/gu, '&amp;').replace(/</gu, '&lt;')}</title>
  </head>
  <body>
    <main id="app"></main>
    <script type="module" src="./src/main.ts"></script>
  </body>
</html>
`,
    'package.json': `${JSON.stringify(packageJson, undefined, 2)}\n`,
    'vite.config.ts': `import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({ plugins: [vue()] })
`,
  }
}
