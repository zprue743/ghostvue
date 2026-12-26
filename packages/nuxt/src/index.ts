/**
 * `@ghostvue/nuxt`: Nuxt module that registers GhostVue auto-imports.
 *
 * Dependency direction: this package points toward `@ghostvue/vue` (required
 * peer) and, only when a consumer opts in, `@ghostvue/themes` (optional peer).
 * Neither of those packages knows about Nuxt. The module references both by
 * package name only, so the consumer's own installation (and its single Vue
 * runtime) is what Nuxt bundles.
 *
 * Named imports from `@ghostvue/vue` / `@ghostvue/themes` stay the primary
 * library API; this module only spares Nuxt apps from writing them.
 */
import { pathToFileURL } from 'node:url'

import {
  addComponent,
  addImports,
  addPluginTemplate,
  addTemplate,
  defineNuxtModule,
  tryResolveModule,
  useLogger,
} from '@nuxt/kit'
import type { Nuxt, NuxtModule } from '@nuxt/schema'

import {
  HEADLESS_PACKAGE,
  planGhostVueNuxt,
  THEMES_PACKAGE,
  type GhostVueNuxtOptions,
} from './plan.js'

export {
  ghostVueNuxtStylesheets,
  type GhostVueNuxtComponents,
  type GhostVueNuxtOptions,
  type GhostVueNuxtPalette,
  type GhostVueNuxtStylesheet,
  type GhostVueNuxtTheme,
} from './plan.js'

/** `nuxt.config` key that holds {@link GhostVueNuxtOptions}. */
const CONFIG_KEY = 'ghostvue'
const MODULE_NAME = '@ghostvue/nuxt'

/** Optional module that owns the color mode of the page. */
const COLOR_MODE_MODULE = '@nuxtjs/color-mode'
/** Makes that module write `data-ghost-mode`. */
const COLOR_MODE_DATA_VALUE = 'ghost-mode'

/**
 * Nuxt module. Add `'@ghostvue/nuxt'` to `modules` and configure it under the
 * `ghostvue` key. Defaults auto-import headless components and `useGhost*`
 * composables from `@ghostvue/vue` and inject no CSS.
 */
const ghostVueNuxtModule: NuxtModule<GhostVueNuxtOptions> =
  defineNuxtModule<GhostVueNuxtOptions>({
    meta: {
      name: MODULE_NAME,
      configKey: CONFIG_KEY,
      compatibility: { nuxt: '>=4.6.0' },
    },
    defaults: {
      components: 'headless',
      composables: true,
      css: [],
    },
    // Applied before any module runs, so the order in `modules` is free. Only a
    // default: a value of the app stays, and `checkColorMode` reports it. It
    // would turn a module on again that the app turned off with `false`.
    moduleDependencies: async (nuxt) =>
      (await wantsColorMode(nuxt)) &&
      (nuxt.options as { colorMode?: unknown }).colorMode !== false
        ? {
            [COLOR_MODE_MODULE]: {
              version: '^4.0.0',
              optional: true,
              defaults: { dataValue: COLOR_MODE_DATA_VALUE },
            },
          }
        : {},
    async setup(options, nuxt) {
      const logger = useLogger(MODULE_NAME)
      const plan = planGhostVueNuxt(options)

      if (plan.requiresThemes) {
        // Fail at build time with the fix instead of emitting imports that only
        // break once Vite tries to resolve them.
        if (!(await isInstalled(nuxt, THEMES_PACKAGE))) {
          throw new Error(
            `[@ghostvue/nuxt] ghostvue.components: 'themed' and ghostvue.css need ${THEMES_PACKAGE}. Install it, or keep the headless default.`,
          )
        }
        // The themes entry imports its stylesheet. Transpiling keeps that CSS
        // import inside Vite during SSR instead of handing a `.css` import to
        // Node, which cannot load it.
        if (!nuxt.options.build.transpile.includes(THEMES_PACKAGE)) {
          nuxt.options.build.transpile.push(THEMES_PACKAGE)
        }
      }

      for (const specifier of plan.css) {
        if (!nuxt.options.css.includes(specifier)) {
          nuxt.options.css.push(specifier)
        }
      }

      if (plan.htmlAttrs) {
        const kept = addThemeAttributes(nuxt, plan.htmlAttrs)
        if (kept.length > 0) {
          logger.warn(
            `app.head.htmlAttrs already sets ${kept.join(', ')}, so ghostvue.theme does not change it. Set it in one place only.`,
          )
        }
      }

      if (plan.colorMode) {
        if (nuxt.options.app.head.htmlAttrs?.['data-ghost-mode'] != null) {
          logger.warn(
            `app.head.htmlAttrs sets data-ghost-mode, which ${COLOR_MODE_MODULE} replaces. Remove it, or turn ghostvue.theme.colorMode off.`,
          )
        }
        // The other modules may still run after this one.
        nuxt.hook('modules:done', () => checkColorMode(nuxt))
      }

      if (options.links) addLinkResolver()

      const ours = new Map<string, { from: string; filePath: string }>()
      for (const { name, from, css } of plan.components) {
        // Nuxt registers a component by file. This one brings its stylesheets.
        const filePath = css
          ? addTemplate({
              filename: `ghostvue/${name}.mjs`,
              write: true,
              getContents: () =>
                [
                  ...css.map((specifier) => `import '${specifier}'`),
                  `export { ${name} } from '${from}'\n`,
                ].join('\n'),
            }).dst
          : from
        ours.set(name, { from, filePath })
        // Without the package as its declaration, Nuxt writes a type import of
        // the generated file that TypeScript cannot resolve.
        addComponent({ name, export: name, filePath, declarationPath: from })
      }

      if (plan.components.length > 0) {
        // App and layer component directories register with a higher priority
        // than module components, so Nuxt would otherwise drop ours silently
        // when an app also defines e.g. `components/GhostButton.vue`. This hook
        // runs after the registrations above and reports each tag that now
        // resolves somewhere else.
        nuxt.hook('components:extend', (components) => {
          for (const component of components) {
            const expected = ours.get(component.pascalName)
            if (expected && component.filePath !== expected.filePath) {
              logger.warn(
                `<${component.pascalName}> resolves to ${component.filePath}, not ${expected.from}. Rename one of them, or import the GhostVue component explicitly.`,
              )
            }
          }
        })
      }

      if (plan.composables.length > 0) {
        addImports(
          plan.composables.map(({ name, from }) => ({ name, as: name, from })),
        )
      }
    },
  })

async function isInstalled(nuxt: Nuxt, name: string): Promise<boolean> {
  const from = [nuxt.options.rootDir, ...nuxt.options.modulesDir]
  return Boolean(
    await tryResolveModule(
      name,
      from.map((directory) => pathToFileURL(`${directory}/`)),
    ),
  )
}

/**
 * Options given next to a module in `modules`, also in a layer. The entry is
 * the name of the module or the imported module itself.
 */
async function inlineOptions(
  nuxt: Nuxt,
  name: string,
): Promise<Record<string, unknown>[]> {
  const found: Record<string, unknown>[] = []
  const lists: unknown[] = [nuxt.options.modules]
  for (const { config } of nuxt.options._layers) lists.push(config.modules)
  for (const modules of lists) {
    // Not checked yet, so it can hold anything that the app wrote.
    for (const entry of Array.isArray(modules) ? (modules as unknown[]) : []) {
      if (!Array.isArray(entry) || !entry[1]) continue
      const [module, options] = entry as [unknown, Record<string, unknown>]
      const entryName =
        typeof module === 'function'
          ? (await (module as Partial<NuxtModule>).getMeta?.())?.name
          : module
      if (entryName === name) found.push(options)
    }
  }
  return found
}

/** Reads the option before `setup`, where Nuxt has not merged it yet. */
async function wantsColorMode(nuxt: Nuxt): Promise<boolean> {
  const inline = await inlineOptions(nuxt, MODULE_NAME)
  return [nuxt.options.ghostvue, ...inline].some(
    (options) =>
      (options as GhostVueNuxtOptions | undefined)?.theme?.colorMode === true,
  )
}

/**
 * Stops the build when nothing would write `data-ghost-mode`: the page would
 * follow the system and ignore the visitor's choice without a message.
 */
async function checkColorMode(nuxt: Nuxt): Promise<void> {
  const needs = '[@ghostvue/nuxt] ghostvue.theme.colorMode needs'
  const active = nuxt.options._installedModules.some(
    ({ meta }) => meta.name === COLOR_MODE_MODULE && !meta.disabled,
  )
  if (!active) {
    throw new Error(
      (await isInstalled(nuxt, COLOR_MODE_MODULE))
        ? `${needs} ${COLOR_MODE_MODULE}, which is installed but not active. Add '${COLOR_MODE_MODULE}' to modules in nuxt.config.`
        : `${needs} ${COLOR_MODE_MODULE}. Install it and add '${COLOR_MODE_MODULE}' to modules in nuxt.config.`,
    )
  }
  // Options next to the module's name win over the `colorMode` key.
  const { colorMode } = nuxt.options as { colorMode?: { dataValue?: unknown } }
  const dataValue = [
    ...(await inlineOptions(nuxt, COLOR_MODE_MODULE)),
    { ...colorMode },
  ]
    .map(({ dataValue: value }) => value)
    .find((value) => value !== undefined && value !== null)
  if (dataValue !== COLOR_MODE_DATA_VALUE) {
    throw new Error(
      `${needs} dataValue '${COLOR_MODE_DATA_VALUE}' in ${COLOR_MODE_MODULE}, but it is ${JSON.stringify(dataValue)}. Remove your own dataValue, or turn ghostvue.theme.colorMode off.`,
    )
  }
}

/**
 * States `NuxtLink` for every `GhostLink` of the application. Generated instead
 * of shipped: `#app` only exists inside a Nuxt build.
 */
function addLinkResolver(): void {
  addPluginTemplate({
    filename: 'ghostvue/links.mjs',
    getContents: () => `import { provideGhostConfig } from '${HEADLESS_PACKAGE}'
import { defineNuxtPlugin } from '#app'
import NuxtLink from '#app/components/nuxt-link'

const resolveLink = (href) =>
  href.startsWith('/') && !href.startsWith('//')
    ? { as: NuxtLink, to: href }
    : undefined

export default defineNuxtPlugin({
  name: 'ghostvue:links',
  setup({ vueApp }) {
    provideGhostConfig({ resolveLink }, vueApp)
  },
})
`,
  })
}

/** Nuxt's head accepts a class as a string, an array or an object. */
function withThemeClass(own: unknown): unknown {
  const themeClass = 'ghost-theme'
  if (Array.isArray(own)) return [...(own as unknown[]), themeClass]
  if (typeof own === 'object' && own !== null) {
    return { ...own, [themeClass]: true }
  }
  const names = typeof own === 'string' ? own.split(/\s+/u) : []
  return [...new Set([...names, themeClass])].filter(Boolean).join(' ')
}

/**
 * Adds the theme class and attributes to the `<html>` that Nuxt renders. What
 * the app sets itself stays. Returns the attributes it sets differently.
 */
function addThemeAttributes(
  nuxt: Nuxt,
  attributes: Readonly<Record<string, string>>,
): string[] {
  const { head } = nuxt.options.app
  const { class: own, ...set } = (head.htmlAttrs ?? {}) as Record<
    string,
    unknown
  > & { class?: unknown }
  head.htmlAttrs = {
    ...attributes,
    ...set,
    class: withThemeClass(own),
  } as NonNullable<typeof head.htmlAttrs>
  return Object.entries(attributes)
    .filter(([name, value]) => name in set && set[name] !== value)
    .map(([name]) => name)
}

export default ghostVueNuxtModule

declare module '@nuxt/schema' {
  interface NuxtConfig {
    /** GhostVue auto-import options for `@ghostvue/nuxt`. */
    ghostvue?: GhostVueNuxtOptions
  }
  interface NuxtOptions {
    ghostvue?: GhostVueNuxtOptions
  }
}
