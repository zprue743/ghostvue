import { execFileSync } from 'node:child_process'
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import vue from '@vitejs/plugin-vue'
import Components from 'unplugin-vue-components/vite'
import type { ComponentResolver } from 'unplugin-vue-components'
import type { InlineConfig } from 'vite'
import { parse } from 'vue/compiler-sfc'

const root = fileURLToPath(new URL('../..', import.meta.url))

/** What `@ghostvue/vue` and `@ghostvue/themes` need beside themselves. */
const dependencies = {
  vue: 'node_modules/vue',
  '@floating-ui/dom': 'packages/vue/node_modules/@floating-ui/dom',
  '@internationalized/date':
    'packages/vue/node_modules/@internationalized/date',
}

/** What `@ghostvue/nuxt` needs, and what an application with Nuxt installs. */
const nuxtDependencies = {
  '@nuxt/kit': 'packages/nuxt/node_modules/@nuxt/kit',
  '@nuxt/schema': 'packages/nuxt/node_modules/@nuxt/schema',
  nuxt: 'packages/nuxt/node_modules/nuxt',
}

export interface PackedApp {
  directory: string
  /** The resolver of the packed `@ghostvue/themes`. */
  resolver: (options?: { css?: boolean }) => ComponentResolver
  write: (file: string, content: string) => Promise<void>
  remove: () => Promise<void>
}

/**
 * An empty application outside the workspace with the packed packages in its
 * `node_modules`. A workspace link would hide a file that the package misses.
 */
export async function createPackedApp({
  nuxt = false,
  colorMode = false,
} = {}): Promise<PackedApp> {
  const directory = await mkdtemp(join(tmpdir(), 'ghostvue-resolver-'))
  const modules = join(directory, 'node_modules')
  for (const name of ['core', 'vue', 'themes', ...(nuxt ? ['nuxt'] : [])]) {
    const target = join(modules, '@ghostvue', name)
    await mkdir(target, { recursive: true })
    const archives = join(directory, 'archives', name)
    execFileSync('pnpm', ['pack', '--pack-destination', archives], {
      cwd: join(root, 'packages', name),
      stdio: 'pipe',
    })
    const [archive = ''] = await readdir(archives)
    execFileSync('tar', [
      '-xzf',
      join(archives, archive),
      '-C',
      target,
      '--strip-components=1',
    ])
  }
  for (const [name, path] of Object.entries({
    ...dependencies,
    ...(nuxt ? nuxtDependencies : {}),
    ...(colorMode
      ? {
          '@nuxtjs/color-mode': 'packages/nuxt/node_modules/@nuxtjs/color-mode',
        }
      : {}),
  })) {
    await mkdir(dirname(join(modules, name)), { recursive: true })
    await symlink(resolve(root, path), join(modules, name))
  }
  const { GhostVueThemesResolver } = (await import(
    pathToFileURL(join(modules, '@ghostvue/themes/dist/resolver.js')).href
  )) as { GhostVueThemesResolver: PackedApp['resolver'] }

  return {
    directory,
    resolver: GhostVueThemesResolver,
    write: async (file, content) => {
      await mkdir(dirname(join(directory, file)), { recursive: true })
      await writeFile(join(directory, file), content)
    },
    remove: () => rm(directory, { recursive: true, force: true }),
  }
}

/** The Vite configuration of docs/auto-imports.md for that application. */
export const viteConfig = (
  app: PackedApp,
  options?: { css?: boolean },
): InlineConfig => ({
  configFile: false,
  root: app.directory,
  logLevel: 'warn',
  plugins: [
    vue(),
    Components({
      dirs: [],
      dts: false,
      resolvers: [app.resolver(options)],
    }),
  ],
})

/**
 * Turns the examples of the documentation into templates that import no
 * component, by id. Leaves out an example whose script also uses a component.
 */
export async function readAutoImportExamples(
  include: (id: string, source: string) => boolean,
): Promise<Map<string, string>> {
  const directory = join(root, 'examples')
  const files = (await readdir(directory, { recursive: true }))
    .filter((file) => file.endsWith('.vue'))
    .sort()
  const examples = new Map<string, string>()
  for (const file of files) {
    const id = file.replaceAll('\\', '/').slice(0, -'.vue'.length)
    const source = await readFile(join(directory, file), 'utf8')
    if (!include(id, source)) continue
    const converted = withoutComponentImports(source)
    if (converted !== undefined) examples.set(id, converted)
  }
  return examples
}

/** The resolver has to bring the recipe that such an example imports itself. */
const OPT_IN_IMPORT =
  /^import '@ghostvue\/themes\/recipes\/(?!layout\.css)[\w-]+\.css'\n/gmu

function withoutComponentImports(source: string): string | undefined {
  const removed: string[] = []
  const converted = source
    .replace(OPT_IN_IMPORT, '')
    .replaceAll(
      /import \{([^}]*)\} from '(@ghostvue\/(?:themes|vue))'\n/gu,
      (_, names: string, from: string) => {
        const kept = names
          .split(',')
          .map((name) => name.trim())
          .filter((name) => {
            if (!/^Ghost[A-Z]\w*$/u.test(name)) return name !== ''
            removed.push(name)
            return false
          })
        return kept.length > 0
          ? `import { ${kept.join(', ')} } from '${from.replace('/themes', '/themes/components')}'\n`
          : ''
      },
    )
  const script =
    parse(converted).descriptor.scriptSetup?.content.replaceAll(
      // A comment can name a component that the script does not use.
      /\/\*[^]*?\*\/|^\s*\/\/.*$/gmu,
      '',
    ) ?? ''
  return /from '\.|import '\./u.test(converted) ||
    removed.some((name) => new RegExp(`\\b${name}\\b`, 'u').test(script))
    ? undefined
    : converted
}
