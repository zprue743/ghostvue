import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { build, loadConfigFromFile, type Rolldown } from 'vite'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { type App, type Component, createApp, h, nextTick } from 'vue'

// Not `new URL('../..', import.meta.url)`, which Vite rewrites for a browser.
const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const vuePackageDir = resolve(repositoryRoot, 'packages/vue')

type Chunk = Rolldown.OutputChunk

/** Names of the GhostVue components whose definition is in some code. */
function componentsIn(code: string): Set<string> {
  return new Set(
    [...code.matchAll(/__name\s*:\s*["'`](Ghost[A-Za-z]+)["'`]/g)].map(
      (match) => match[1] ?? '',
    ),
  )
}

describe('an app with several routes', () => {
  let workDir = ''
  let builtVueEntry = ''

  /**
   * Builds an app whose routes load on demand, against the built package, and
   * returns what each route downloads: its chunk, the chunks that one imports,
   * and those of the page that holds the routes.
   */
  async function buildApp<Name extends string>(routes: Record<Name, string>) {
    const dir = await mkdtemp(join(workDir, 'app-'))
    await Promise.all(
      Object.entries<string>(routes).map(([name, source]) =>
        writeFile(join(dir, `${name}.js`), source),
      ),
    )
    const imports = Object.keys(routes).map(
      (name) => `${name}: () => import('./${name}.js')`,
    )
    await writeFile(
      join(dir, 'main.js'),
      `export const routes = { ${imports.join(', ')} }\n`,
    )
    const outDir = join(dir, 'dist')
    const result = await build({
      configFile: false,
      root: dir,
      logLevel: 'silent',
      define: { 'process.env.NODE_ENV': JSON.stringify('production') },
      resolve: {
        alias: [
          { find: /^@ghostvue\/vue$/, replacement: builtVueEntry },
          {
            find: /^@ghostvue\/core\/([\w-]+)$/,
            replacement: join(repositoryRoot, 'packages/core/src/$1.ts'),
          },
        ],
      },
      build: {
        outDir,
        // The preload helper reads `document` and links that jsdom never loads.
        modulePreload: false,
        rolldownOptions: {
          input: join(dir, 'main.js'),
          preserveEntrySignatures: 'exports-only',
          external: ['vue'],
        },
      },
    })
    const { output } = result as Rolldown.RolldownOutput
    const chunks = new Map(
      output
        .filter((file): file is Chunk => file.type === 'chunk')
        .map((chunk) => [chunk.fileName, chunk]),
    )
    const main = [...chunks.values()].find((chunk) => chunk.isEntry)
    if (!main) throw new Error('Expected the app to have an entry chunk')

    const load = (fileName: string, loaded = new Set<string>()) => {
      const chunk = chunks.get(fileName)
      if (!chunk || loaded.has(fileName)) return loaded
      loaded.add(fileName)
      for (const imported of chunk.imports) load(imported, loaded)
      return loaded
    }
    const built = Object.fromEntries(
      Object.keys(routes).map((name) => {
        const route = [...chunks.values()].find((chunk) =>
          chunk.facadeModuleId?.endsWith(`/${name}.js`),
        )
        if (!route) throw new Error(`Expected a chunk for the route ${name}`)
        const files = load(route.fileName, load(main.fileName))
        return [
          name,
          {
            file: join(outDir, route.fileName),
            code: [...files].map((file) => chunks.get(file)?.code).join('\n'),
          },
        ]
      }),
    )
    return built as Record<Name, { file: string; code: string }>
  }

  beforeAll(async () => {
    const loaded = await loadConfigFromFile(
      { command: 'build', mode: 'production' },
      resolve(vuePackageDir, 'vite.config.ts'),
      vuePackageDir,
    )
    if (!loaded) throw new Error('Expected packages/vue/vite.config.ts to load')

    // Inside the package, so that the built files find `vue`.
    const cacheDir = resolve(vuePackageDir, '.cache')
    await mkdir(cacheDir, { recursive: true })
    workDir = await mkdtemp(join(cacheDir, 'route-splitting-'))
    const outDir = join(workDir, 'ghostvue')
    await build({
      ...loaded.config,
      configFile: false,
      root: vuePackageDir,
      logLevel: 'silent',
      build: { ...loaded.config.build, outDir, emptyOutDir: true },
    })
    builtVueEntry = join(outDir, 'ghostvue.js')
  }, 120_000)

  afterAll(async () => {
    if (workDir) await rm(workDir, { recursive: true, force: true })
  })

  it('downloads only the components that a route uses', async () => {
    const { overview, report } = await buildApp({
      overview: `export { GhostButton, GhostTabs } from '@ghostvue/vue'\n`,
      report: `export { GhostButton, GhostBarChart, GhostDiff } from '@ghostvue/vue'\n`,
    })

    expect([...componentsIn(overview.code)].sort()).toEqual([
      'GhostButton',
      'GhostTabs',
    ])
    const reported = componentsIn(report.code)
    expect([...reported]).toEqual(
      expect.arrayContaining(['GhostButton', 'GhostBarChart', 'GhostDiff']),
    )
    expect(reported).not.toContain('GhostTabs')
  }, 60_000)

  describe('with a dialog and a combobox from different routes', () => {
    let app: App | undefined

    afterEach(() => {
      app?.unmount()
      app = undefined
      document.body.innerHTML = ''
    })

    async function settle() {
      for (let turn = 0; turn < 5; turn += 1) await nextTick()
      await new Promise((done) => setTimeout(done, 20))
    }

    async function press(target: Element) {
      target.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, cancelable: true }),
      )
      target.dispatchEvent(
        new PointerEvent('pointerup', { bubbles: true, cancelable: true }),
      )
      target.dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true }),
      )
      await settle()
    }

    it('keeps the dialog open when an option is chosen', async () => {
      const names = {
        dialog: ['GhostDialog', 'GhostDialogContent', 'GhostDialogTitle'],
        combobox: [
          'GhostCombobox',
          'GhostComboboxInput',
          'GhostComboboxContent',
          'GhostComboboxOption',
        ],
      }
      const built = await buildApp({
        dialog: `export { ${names.dialog.join(', ')} } from '@ghostvue/vue'\n`,
        combobox: `export { ${names.combobox.join(', ')} } from '@ghostvue/vue'\n`,
      })
      expect(componentsIn(built.dialog.code)).not.toContain('GhostCombobox')
      expect(componentsIn(built.combobox.code)).not.toContain('GhostDialog')

      const loadRoute = async (name: keyof typeof names) =>
        (await import(
          /* @vite-ignore */ pathToFileURL(built[name].file).href
        )) as Record<string, Component>
      const parts = {
        ...(await loadRoute('dialog')),
        ...(await loadRoute('combobox')),
      }
      const part = (
        name: string,
        props: Record<string, unknown>,
        slot?: () => unknown,
      ) => {
        const component = parts[name]
        if (!component) throw new Error(`Expected the chunk to export ${name}`)
        return h(component, props, slot ? { default: slot } : undefined)
      }

      const opened: boolean[] = []
      const chosen: unknown[] = []
      const host = document.createElement('div')
      document.body.append(host)
      app = createApp(() =>
        part(
          'GhostDialog',
          {
            defaultOpen: true,
            'onUpdate:open': (open: boolean) => opened.push(open),
          },
          () =>
            part('GhostDialogContent', {}, () => [
              part('GhostDialogTitle', {}, () => 'Assign'),
              part(
                'GhostCombobox',
                { 'onUpdate:modelValue': (v: unknown) => chosen.push(v) },
                () => [
                  part('GhostComboboxInput', { 'aria-label': 'Assignee' }),
                  part('GhostComboboxContent', {}, () =>
                    part(
                      'GhostComboboxOption',
                      { value: 'dana', textValue: 'Dana' },
                      () => 'Dana',
                    ),
                  ),
                ],
              ),
            ]),
        ),
      )
      app.mount(host)
      await settle()

      const dialog = document.querySelector('[role="dialog"]')
      const input = document.querySelector('[role="combobox"]')
      if (!dialog || !input) throw new Error('Expected an open dialog')
      ;(input as HTMLElement).focus()
      input.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowDown',
          bubbles: true,
          cancelable: true,
        }),
      )
      await settle()
      expect(input.getAttribute('aria-expanded')).toBe('true')

      const option = document.querySelector('[role="option"]')
      if (!option) throw new Error('Expected an open list')
      // The list is outside the dialog's element: only state that both chunks
      // share tells the dialog that this press belongs to it.
      expect(dialog.contains(option)).toBe(false)
      await press(option)
      expect(chosen).toEqual(['dana'])
      expect(opened).toEqual([])
      expect(input.getAttribute('aria-expanded')).toBe('false')

      // A press that is really outside still closes it.
      await press(document.body)
      expect(opened).toEqual([false])
    }, 60_000)
  })
})
