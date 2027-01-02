/** @vitest-environment node */

import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import {
  bundleFixture,
  findExternalViolations,
  readComponentNames,
} from '../../scripts/lib/bundle-size.js'

const repositoryRoot = fileURLToPath(new URL('../..', import.meta.url))
const vuePackageDir = resolve(repositoryRoot, 'packages/vue')
const themesEntry = resolve(repositoryRoot, 'packages/themes/src/index.ts')

/**
 * Component identity strings that survive minification: Vue SFCs compile to
 * `__name:"GhostX"` and themed wrappers declare `name:"GhostX"` (the minifier
 * may print either as a template literal). Finding one in a bundle means that
 * component's definition was shipped.
 */
function containsStringLiteral(code: string, value: string): boolean {
  return [`"${value}"`, `'${value}'`, `\`${value}\``].some((literal) =>
    code.includes(literal),
  )
}

function componentMarkers(code: string): Set<string> {
  return new Set(
    [
      ...code.matchAll(/(?:__name|\bname)\s*:\s*["'`](Ghost[A-Za-z]+)["'`]/g),
    ].map((match) => match[1] ?? ''),
  )
}

/** Every built file that loading one file brings in, itself included. */
async function loadedFiles(
  file: string,
  loaded = new Set<string>(),
): Promise<Set<string>> {
  if (loaded.has(file)) return loaded
  loaded.add(file)
  const code = await readFile(file, 'utf8')
  for (const [, path] of code.matchAll(
    /\b(?:from|import)\s*["'](\.[^"']+)["']/g,
  ))
    await loadedFiles(resolve(dirname(file), path ?? ''), loaded)
  return loaded
}

describe('single-component imports tree-shake against built packages', () => {
  let outDir = ''
  let builtVueEntry = ''
  let vueComponents: string[] = []
  let themesComponents: string[] = []

  beforeAll(async () => {
    // Build @ghostvue/vue with its real library config (ESM with one file per
    // module, and externals) so the fixtures exercise the shipped artifact, not
    // source. In a process of its own, because Vitest sets NODE_ENV to `test`,
    // and Vue then compiles templates for development.
    const cacheDir = resolve(vuePackageDir, '.cache')
    await mkdir(cacheDir, { recursive: true })
    outDir = await mkdtemp(join(cacheDir, 'bundle-tree-shaking-'))
    await promisify(execFile)(
      process.execPath,
      [
        resolve(repositoryRoot, 'node_modules/vite/bin/vite.js'),
        'build',
        ...['--outDir', outDir, '--emptyOutDir', '--logLevel', 'error'],
      ],
      {
        cwd: vuePackageDir,
        env: { ...process.env, NODE_ENV: 'production' },
      },
    )
    builtVueEntry = join(outDir, 'ghostvue.js')

    vueComponents = await readComponentNames(repositoryRoot, {
      directory: 'vue',
    })
    themesComponents = await readComponentNames(repositoryRoot, {
      directory: 'themes',
    })
  }, 120_000)

  afterAll(async () => {
    if (outDir) await rm(outDir, { recursive: true, force: true })
  })

  it.each(['GhostButton', 'GhostBadge', 'GhostSwitch', 'GhostSeparator'])(
    'importing { %s } from @ghostvue/vue ships no other component and keeps vue external',
    async (component) => {
      const result = await bundleFixture({
        source: `export { ${component} } from '@ghostvue/vue'\n`,
        aliases: { '@ghostvue/vue': builtVueEntry },
      })

      expect(result.exports).toEqual([component])
      expect(findExternalViolations(result)).toEqual([])
      expect(result.externalImports).toEqual(['vue'])
      expect([...componentMarkers(result.js)]).toEqual([component])

      // Guard the marker scan itself: every other documented component must
      // be absent, including ones the whole-package bundle does contain.
      for (const other of vueComponents) {
        if (other === component) continue
        expect(containsStringLiteral(result.js, other), other).toBe(false)
      }
      // Leaf controls never need positioning or date math.
      expect(
        result.bundledModules.filter((id) =>
          /@floating-ui|@internationalized/.test(id),
        ),
      ).toEqual([])
    },
    60_000,
  )

  // docs/components/scheduler-spec.md#scheduler-0-12-guardrails
  it.each([
    ['GhostSchedulerAgenda', ['SchedulerGrid', 'use-scheduler-grid']],
    ['GhostSchedulerTimeline', ['GhostSchedulerAgenda']],
    ['GhostSchedulerDays', ['GhostSchedulerAgenda']],
  ])(
    'a scheduler with only %s loads no other view and no editor',
    async (view, others) => {
      const result = await bundleFixture({
        source: `export { GhostSchedulerRoot, ${view} } from '@ghostvue/vue'\n`,
        aliases: { '@ghostvue/vue': builtVueEntry },
      })
      const files = result.bundledModules.map((id) =>
        basename(id).replace(/(?:\.vue)?\.js$/, ''),
      )
      // Guards the scan itself.
      expect(files).toContain(view)
      for (const other of [
        ...others,
        'GhostScheduler',
        'SchedulerRowsGrid',
        'GhostSchedulerEditor',
        'GhostDialogContent',
        'GhostDatePickerRoot',
      ])
        expect(files, other).not.toContain(other)
      // The contract has a limit for the root and the agenda only.
      if (view === 'GhostSchedulerAgenda')
        expect(result.gzipBytes).toBeLessThanOrEqual(32_000)
    },
    60_000,
  )

  // docs/components/scheduler-spec.md#scheduler-0-12-size
  it('the rows of the scheduler cost only the pages that use them', async () => {
    const [ready, parts, withRows] = await Promise.all(
      [
        ['GhostScheduler'],
        [
          'GhostSchedulerRoot',
          'GhostSchedulerRows',
          'GhostSchedulerEditor',
          'useGhostSchedulerRows',
        ],
        ['GhostScheduler', 'useGhostSchedulerRows'],
      ].map((names) =>
        bundleFixture({
          source: `export { ${names.join(', ')} } from '@ghostvue/vue'\n`,
          aliases: { '@ghostvue/vue': builtVueEntry },
        }),
      ),
    )
    if (!ready || !parts || !withRows) throw new Error('Nothing was bundled.')
    const rowsIn = ({ bundledModules }: typeof ready) =>
      bundledModules.filter((id) => /scheduler-?rows/i.test(basename(id)))
    expect(rowsIn(ready)).toEqual([])
    // Guards the scan itself.
    expect(rowsIn(withRows)).not.toEqual([])
    expect(withRows.gzipBytes - ready.gzipBytes).toBeLessThanOrEqual(16_000)
    expect(parts.gzipBytes).toBeLessThanOrEqual(69_500)
  }, 60_000)

  it('the resolver and the inspector load no component, without a bundler', async () => {
    // Guards the scan itself: the main entry does load components.
    const main = [...(await loadedFiles(builtVueEntry))]
    expect(main.some((file) => file.endsWith('.vue.js'))).toBe(true)

    for (const entry of ['resolver', 'xray', 'devtools']) {
      const files = [...(await loadedFiles(join(outDir, `${entry}.js`)))]
      expect(
        files.filter((file) => file.endsWith('.vue.js')),
        entry,
      ).toEqual([])
      expect(files, entry).not.toContain(builtVueEntry)
    }
  })

  it('drops the shared visually hidden style from imports that never use it', async () => {
    const button = await bundleFixture({
      source: `export { GhostButton } from '@ghostvue/vue'\n`,
      aliases: { '@ghostvue/vue': builtVueEntry },
    })
    expect(button.js).not.toContain('inset(50%)')

    const hidden = await bundleFixture({
      source: `export { GhostVisuallyHidden } from '@ghostvue/vue'\n`,
      aliases: { '@ghostvue/vue': builtVueEntry },
    })
    expect(hidden.js).toContain('inset(50%)')
  }, 60_000)

  it('importing { GhostDiff } leaves out the comparison of words', async () => {
    const diff = await bundleFixture({
      source: `export { GhostDiff } from '@ghostvue/vue'\n`,
      aliases: { '@ghostvue/vue': builtVueEntry },
    })
    expect([...componentMarkers(diff.js)]).toEqual(['GhostDiff'])
    expect(diff.js).not.toContain('Script=Han')

    const words = await bundleFixture({
      source: `export { GhostDiffWords } from '@ghostvue/vue'\n`,
      aliases: { '@ghostvue/vue': builtVueEntry },
    })
    expect([...componentMarkers(words.js)]).toEqual(['GhostDiffWords'])
    expect(words.js).toContain('Script=Han')
  }, 60_000)

  it('importing { matchQueryExpression } ships no component, no Vue import and no date library', async () => {
    const result = await bundleFixture({
      source: `export { matchQueryExpression } from '@ghostvue/vue'\n`,
      aliases: { '@ghostvue/vue': builtVueEntry },
    })

    expect(result.exports).toEqual(['matchQueryExpression'])
    expect(findExternalViolations(result)).toEqual([])
    // `@ghostvue/vue` only passes the matcher on from `@ghostvue/core`.
    expect(result.externalImports).toEqual([])
    expect([...componentMarkers(result.js)]).toEqual([])
    expect(
      result.bundledModules.filter((id) =>
        /@floating-ui|@internationalized/.test(id),
      ),
    ).toEqual([])
  }, 60_000)

  it('the whole-package fixture really contains the markers the leaf checks rely on', async () => {
    const result = await bundleFixture({
      source: `export * from '@ghostvue/vue'\n`,
      aliases: { '@ghostvue/vue': builtVueEntry },
    })
    const markers = componentMarkers(result.js)
    expect(findExternalViolations(result)).toEqual([])
    for (const name of ['GhostButton', 'GhostCalendar', 'GhostCombobox']) {
      expect(markers.has(name)).toBe(true)
    }
    expect(result.externalImports).toEqual(['vue'])
  }, 60_000)

  it('importing the chart export ships no component and stays within 2,500 bytes', async () => {
    const result = await bundleFixture({
      source: `export { chartToPng, chartToSvg } from '@ghostvue/vue'\n`,
      aliases: { '@ghostvue/vue': builtVueEntry },
    })
    expect(findExternalViolations(result)).toEqual([])
    expect([...componentMarkers(result.js)]).toEqual([])
    // The limit of docs/components/line-chart-spec.md, "Size".
    expect(result.gzipBytes).toBeLessThanOrEqual(2_500)
  }, 60_000)

  it('importing { GhostButton } from @ghostvue/themes ships only the themed and headless button', async () => {
    const result = await bundleFixture({
      source: `export { GhostButton } from '@ghostvue/themes'\n`,
      aliases: {
        '@ghostvue/themes': themesEntry,
        '@ghostvue/vue': builtVueEntry,
      },
    })

    expect(findExternalViolations(result)).toEqual([])
    expect(result.externalImports).toEqual(['vue'])
    expect([...componentMarkers(result.js)]).toEqual(['GhostButton'])
    for (const other of themesComponents) {
      if (other === 'GhostButton') continue
      expect(containsStringLiteral(result.js, other), other).toBe(false)
    }
    // Token tables and the culori-based theme compiler stay out of a
    // component import.
    expect(
      result.bundledModules.filter((id) =>
        /generated[\\/]tokens|culori|define/.test(id),
      ),
    ).toEqual([])
  }, 60_000)
})
