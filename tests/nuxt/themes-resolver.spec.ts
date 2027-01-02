import { createServer, type Server } from 'node:http'
import { readdir, readFile } from 'node:fs/promises'
import type { AddressInfo } from 'node:net'
import { extname, join } from 'node:path'

import { expect, test, type Browser, type Page } from '@playwright/test'
import { build } from 'vite'

import {
  createPackedApp,
  readAutoImportExamples,
  viteConfig,
  type PackedApp,
} from '../support/themes-resolver-app'

/*
 * `GhostVueThemesResolver` in a real application with the packed packages.
 * The examples of the documentation, without their component imports, are its
 * lazy routes. One build loads what the resolver asks for, the other one
 * `default.css` and the opt-in recipes, and every element has to look the same.
 */

const OPT_IN = [
  'bar-chart',
  'board',
  'bullet-chart',
  'combo-chart',
  'data-grid',
  'gantt',
  'gantt-planning',
  'heatmap',
  'line-chart',
  'pie-chart',
  'query-builder',
  'scatter-chart',
  'scheduler',
  'sparkline',
]

/** One that a test takes the styles of the calendar away from. */
const WITH_CALENDAR = 'date-picker/birthday'

const main = (ids: string[], styles: string[]) => `
import { createApp } from 'vue'
${styles.map((style) => `import '@ghostvue/themes/${style}.css'`).join('\n')}

const routes = {
${ids.map((id) => `  '${id}': () => import('./routes/${id}.vue'),`).join('\n')}
}

const values = (style) => {
  const read = {}
  // A custom property is listed once a stylesheet registers it, used or not.
  for (const name of style)
    if (!name.startsWith('--')) read[name] = style.getPropertyValue(name)
  return read
}
const read = (element) =>
  [undefined, '::before', '::after'].map((pseudo) =>
    values(getComputedStyle(element, pseudo)),
  )
const elements = () => [
  ...document.querySelectorAll('html, body, body *:not(script)'),
]
/** Popups and measured lists render after a few frames. */
const settle = async () => {
  let count = -1
  for (let same = 0, frame = 0; same < 4 && frame < 60; frame += 1) {
    await new Promise((resolve) => {
      requestAnimationFrame(() => setTimeout(resolve, 10))
      // A window in the background draws one frame a second.
      setTimeout(resolve, 60)
    })
    const { length } = elements()
    same = length === count ? same + 1 : 0
    count = length
  }
}
let app
let shown = []

window.show = async (id) => {
  app?.unmount()
  const { default: route } = await routes[id]()
  app = createApp(route)
  app.mount('#app')
  await settle()
  // An open popup shows the parts that a closed one leaves out.
  const opener = id.startsWith('toast/') ? 'button' : '[aria-haspopup]'
  document.querySelector('#app ' + opener + ':not(:disabled)')?.click()
  await settle()
  for (const animation of document.getAnimations())
    if (animation.effect.getComputedTiming().endTime !== Infinity)
      animation.finish()
  shown = elements().map((element) => ({
    html: element.cloneNode().outerHTML,
    styles: read(element),
  }))
  return shown.map(({ html, styles }) => {
    const text = JSON.stringify(styles)
    let hash = 0
    for (let at = 0; at < text.length; at += 1)
      hash = (Math.imul(hash, 31) + text.charCodeAt(at)) | 0
    return html.split(/[\\s>]/u)[0] + ' ' + String(hash)
  })
}
window.describe = (index) => shown[index]
`

/** Picks the example with the most components not seen yet, until none is left. */
function fewestWithEveryComponent(examples: Map<string, string>): string[] {
  const left = new Map(
    [...examples].map(([id, source]) => [
      id,
      new Set([...source.matchAll(/<(Ghost\w+)/gu)].map(([, name]) => name)),
    ]),
  )
  const picked: string[] = []
  for (;;) {
    const [best] = [...left].sort(([, one], [, other]) => other.size - one.size)
    if (!best || best[1].size === 0) return picked.sort()
    picked.push(best[0])
    const seen = new Set(best[1])
    for (const names of left.values())
      for (const name of seen) names.delete(name)
  }
}

const SIZES =
  /^(?:block-size|height|inline-size|width|perspective-origin|transform-origin|(?:inset|top|right|bottom|left)(?:-.*)?)$/u

const contentTypes: Record<string, string> = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.js': 'text/javascript',
}

test.describe('GhostVueThemesResolver', () => {
  // One worker builds the application once.
  test.describe.configure({ mode: 'default' })

  let app: PackedApp
  let server: Server
  let origin: string
  let ids: string[]

  test.beforeAll(async () => {
    test.setTimeout(300_000)
    app = await createPackedApp()
    const examples = await readAutoImportExamples(
      (id, source) =>
        source.includes("'@ghostvue/themes") || id.startsWith('toast/'),
    )
    ids = [
      ...new Set([...fewestWithEveryComponent(examples), WITH_CALENDAR]),
    ].sort()
    for (const id of ids) {
      await app.write(`routes/${id}.vue`, examples.get(id) ?? '')
    }
    for (const [variant, styles] of [
      ['resolver', ['calm']],
      [
        'complete',
        ['default', 'calm', ...OPT_IN.map((slug) => `recipes/${slug}`)],
      ],
    ] as const) {
      await app.write('main.js', main(ids, [...styles]))
      await app.write(
        'index.html',
        '<!doctype html><html lang="en" class="ghost-theme" data-ghost-theme="calm"><title>Resolver</title><body><div id="app"></div><script type="module" src="./main.js"></script></body></html>',
      )
      await build({
        ...viteConfig(app, { css: variant === 'resolver' }),
        base: `/${variant}/`,
        build: { outDir: join(app.directory, 'dist', variant) },
      })
    }
    const dist = join(app.directory, 'dist')
    const files = new Map<string, Buffer>()
    for (const file of await readdir(dist, { recursive: true }))
      if (extname(file)) files.set(`/${file}`, await readFile(join(dist, file)))
    server = createServer((request, response) => {
      const path = (request.url ?? '/').replace(/\/$/u, '/index.html')
      const body = files.get(path)
      if (!body) {
        response.writeHead(404).end()
        return
      }
      response
        .writeHead(200, {
          'content-type': contentTypes[extname(path)] ?? 'text/plain',
        })
        .end(body)
    })
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', resolve)
    })
    origin = `http://127.0.0.1:${String((server.address() as AddressInfo).port)}`
  })

  test.afterAll(async () => {
    server.close()
    await app.remove()
  })

  type Shown = Window & {
    show: (id: string) => Promise<string[]>
    describe: (index: number) => {
      html: string
      styles: Record<string, string>[]
    }
  }

  async function compare(pages: [Page, Page], id: string) {
    const [actual, expected] = await Promise.all(
      pages.map((page) =>
        page.evaluate((name) => (window as unknown as Shown).show(name), id),
      ),
    )
    if (!actual || !expected) throw new Error(`${id} did not render.`)
    if (actual.length !== expected.length)
      return [
        `${id}: ${String(actual.length)} elements instead of ${String(expected.length)}`,
      ]
    const changes: string[] = []
    for (const [index, value] of actual.entries()) {
      if (value === expected[index]) continue
      const [one, other] = await Promise.all(
        pages.map((page) =>
          page.evaluate(
            (at) => (window as unknown as Shown).describe(at),
            index,
          ),
        ),
      )
      const changed = (one?.styles ?? []).flatMap((style, pseudo) =>
        Object.entries(style).flatMap(([name, value]) => {
          const wanted = other?.styles[pseudo]?.[name] ?? ''
          // The size of an element follows from what is in it.
          return value === wanted || SIZES.test(name)
            ? []
            : [
                `${['', '::before ', '::after '][pseudo] ?? ''}${name}: ${value} instead of ${wanted}`,
              ]
        }),
      )
      if (changed.length > 0)
        changes.push([one?.html, ...changed.slice(0, 6)].join('\n    '))
    }
    return changes.length > 0 ? [`${id}:\n  ${changes.join('\n  ')}`] : []
  }

  /** The application with the resolver, and the one with every recipe. */
  async function openPages(browser: Browser): Promise<[Page, Page]> {
    const open = async (variant: string) => {
      // A window each: a background tab draws one frame a second.
      const page = await browser.newPage()
      await page.emulateMedia({ reducedMotion: 'reduce' })
      // Examples link images of other sites.
      await page.route(
        (url) => url.origin !== origin,
        (route) => route.abort(),
      )
      await page.goto(`${origin}/${variant}/`)
      return page
    }
    return [await open('resolver'), await open('complete')]
  }

  for (const order of ['in order', 'in reverse'] as const) {
    test(`styles lazy routes visited ${order} like default.css`, async ({
      browser,
    }) => {
      test.setTimeout(300_000)
      const pages = await openPages(browser)
      const differences: string[] = []
      for (const id of order === 'in order' ? ids : [...ids].reverse()) {
        differences.push(...(await compare(pages, id)))
      }
      expect(differences).toEqual([])
    })
  }

  test('visits a component of every recipe', async () => {
    const source = (
      await Promise.all(
        ids.map((id) =>
          readFile(join(app.directory, `routes/${id}.vue`), 'utf8'),
        ),
      )
    ).join('')
    const { resolve } = app.resolver() as {
      resolve: (name: string) => { sideEffects?: string[] } | undefined
    }
    const visited = new Set(
      [...source.matchAll(/<(Ghost\w+)/gu)].flatMap(
        ([, name = '']) => resolve(name)?.sideEffects ?? [],
      ),
    )
    const recipes = await readdir(
      join(app.directory, 'node_modules/@ghostvue/themes/dist/recipes'),
    )
    expect(
      recipes.filter(
        (file) => !visited.has(`@ghostvue/themes/recipes/${file}`),
      ),
      // Styles that an application imports by hand: utility classes, the ring
      // shape of a progress bar, which the tag alone does not ask for, and the features
      // of a Gantt chart, where the tag asks for the chart.
    ).toEqual([
      'gantt-all.css',
      'gantt-planning.css',
      'layout.css',
      'progress-ring.css',
      'prose.css',
    ])
  })

  test('notices a date picker without the calendar recipe', async ({
    browser,
  }) => {
    const pages = await openPages(browser)
    await pages[0].route('**/*.css', async (route) => {
      const response = await route.fetch()
      const css = await response.text()
      await route.fulfill({
        response,
        body: css.replaceAll('.ghost-calendar', '.ghost-gone'),
      })
    })
    const [difference = ''] = await compare(pages, WITH_CALENDAR)
    expect(difference).toContain('ghost-calendar')
  })
})
