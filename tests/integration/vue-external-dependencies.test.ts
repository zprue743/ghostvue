/** @vitest-environment node */

import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import vue from '@vitejs/plugin-vue'
import { build, loadConfigFromFile } from 'vite'
import { describe, expect, it } from 'vitest'

const repositoryRoot = fileURLToPath(new URL('../..', import.meta.url))
const vuePackageDir = resolve(repositoryRoot, 'packages/vue')

// The unit test jobs run without built packages, so the consumer builds below
// take the core entry points from source, as vitest.config.ts does.
const resolveCoreFromSource = {
  alias: [
    {
      find: /^@ghostvue\/core\/([\w-]+)$/,
      replacement: join(repositoryRoot, 'packages/core/src/$1.ts'),
    },
  ],
}

describe('@ghostvue/vue external runtime dependencies', () => {
  it('externalizes @internationalized/date, preserves the identity of the re-exported date helpers, and tree-shakes unused calendar code', async () => {
    const loaded = await loadConfigFromFile(
      { command: 'build', mode: 'production' },
      resolve(vuePackageDir, 'vite.config.ts'),
      vuePackageDir,
    )
    expect(loaded).not.toBeNull()
    if (!loaded) {
      throw new Error('Expected packages/vue/vite.config.ts to load')
    }

    const outDir = await mkdtemp(join(vuePackageDir, '.cache-external-test-'))
    const consumerDir = await mkdtemp(join(tmpdir(), 'ghostvue-treeshake-'))

    try {
      await build({
        ...loaded.config,
        configFile: false,
        root: vuePackageDir,
        logLevel: 'silent',
        build: {
          ...loaded.config.build,
          outDir,
          emptyOutDir: true,
        },
      })

      const builtEntryPath = join(outDir, 'ghostvue.js')
      // One file per module, so the imports are spread over the files.
      const builtSource = (
        await Promise.all(
          (await readdir(outDir, { recursive: true }))
            .filter((file) => file.endsWith('.js'))
            .map((file) => readFile(join(outDir, file), 'utf8')),
        )
      ).join('\n')

      expect(builtSource).toMatch(/from\s+["']vue["']/)
      expect(builtSource).toMatch(/from\s+["']@floating-ui\/dom["']/)
      expect(builtSource).toMatch(/from\s+["']@internationalized\/date["']/)
      expect(builtSource).not.toContain('GregorianCalendar')

      const datePkgDir = resolve(
        vuePackageDir,
        'node_modules/@internationalized/date',
      )
      const datePkg = JSON.parse(
        await readFile(resolve(datePkgDir, 'package.json'), 'utf8'),
      ) as {
        exports: { import: string }
      }
      const upstreamEsmPath = resolve(datePkgDir, datePkg.exports.import)
      const upstream = (await import(pathToFileURL(upstreamEsmPath).href)) as {
        CalendarDate: new (year: number, month: number, day: number) => object
        ZonedDateTime: abstract new (...args: never[]) => object
        parseDate: (value: string) => object
        parseZonedDateTime: (value: string) => object
        toZoned: (date: object, timeZone: string) => object
      }

      const built = (await import(pathToFileURL(builtEntryPath).href)) as {
        CalendarDate: typeof upstream.CalendarDate
        parseDate: typeof upstream.parseDate
        parseZonedDateTime: typeof upstream.parseZonedDateTime
        toZoned: typeof upstream.toZoned
      }

      expect(built.CalendarDate).toBe(upstream.CalendarDate)
      expect(built.parseDate).toBe(upstream.parseDate)

      const upstreamDate = new upstream.CalendarDate(2026, 11, 17)
      expect(upstreamDate).toBeInstanceOf(built.CalendarDate)
      expect(built.parseDate('2026-11-17')).toBeInstanceOf(
        upstream.CalendarDate,
      )

      // GhostScheduler compares instants with `ZonedDateTime#compare`, and
      // upstream `toZoned` (which `compare` calls) recognizes a zoned value
      // only by `instanceof`. A value from another copy of the library is
      // read as a wall-clock time, so the re-exports must be the very
      // functions the components import.
      expect(built.parseZonedDateTime).toBe(upstream.parseZonedDateTime)
      expect(built.toZoned).toBe(upstream.toZoned)
      const instant = built.parseZonedDateTime(
        '2026-11-01T01:30-06:00[America/Chicago]',
      )
      expect(instant).toBeInstanceOf(upstream.ZonedDateTime)
      expect(built.toZoned(instant, 'America/Chicago')).toBe(instant)

      const consumerEntry = join(consumerDir, 'consumer.ts')
      await writeFile(
        consumerEntry,
        `import { GhostButton } from '${builtEntryPath.replaceAll('\\', '/')}'\nexport { GhostButton }\n`,
      )

      const consumerOutDir = join(consumerDir, 'dist')
      await build({
        configFile: false,
        root: consumerDir,
        logLevel: 'silent',
        plugins: [vue()],
        resolve: resolveCoreFromSource,
        // Lib mode leaves NODE_ENV intact, so set it as an application build
        // does. Otherwise the development messages stay in the bundle, and
        // one of them mentions CalendarDate.
        define: { 'process.env.NODE_ENV': JSON.stringify('production') },
        build: {
          outDir: consumerOutDir,
          emptyOutDir: true,
          minify: false,
          lib: {
            entry: consumerEntry,
            formats: ['es'],
            fileName: () => 'consumer.js',
          },
          rolldownOptions: {
            external: ['vue', '@floating-ui/dom', '@internationalized/date'],
            treeshake: {
              moduleSideEffects: false,
            },
          },
        },
      })

      const consumerOutput = await readFile(
        join(consumerOutDir, 'consumer.js'),
        'utf8',
      )
      expect(consumerOutput).toContain('GhostButton')
      expect(consumerOutput).not.toContain('@internationalized/date')
      expect(consumerOutput).not.toContain('CalendarDate')

      const dateConsumerEntry = join(consumerDir, 'date-consumer.ts')
      await writeFile(
        dateConsumerEntry,
        `import { CalendarDate } from '${builtEntryPath.replaceAll('\\', '/')}'\nexport const createDate = () => new CalendarDate(2026, 11, 17)\n`,
      )

      const dateConsumerOutDir = join(consumerDir, 'date-dist')
      await build({
        configFile: false,
        root: consumerDir,
        logLevel: 'silent',
        plugins: [vue()],
        resolve: resolveCoreFromSource,
        build: {
          outDir: dateConsumerOutDir,
          emptyOutDir: true,
          minify: false,
          lib: {
            entry: dateConsumerEntry,
            formats: ['es'],
            fileName: () => 'date-consumer.js',
          },
          rolldownOptions: {
            external: ['vue', '@floating-ui/dom', '@internationalized/date'],
            treeshake: {
              moduleSideEffects: false,
            },
          },
        },
      })

      const dateConsumerOutput = await readFile(
        join(dateConsumerOutDir, 'date-consumer.js'),
        'utf8',
      )
      expect(dateConsumerOutput).toMatch(
        /import\s*\{\s*CalendarDate(?:\s+as\s+\w+)?\s*\}\s*from\s*["']@internationalized\/date["']/,
      )
      expect(dateConsumerOutput).not.toContain('startOfWeek')
      expect(dateConsumerOutput).not.toContain('endOfMonth')
      expect(dateConsumerOutput).not.toContain('parseDate')
    } finally {
      await rm(outDir, { recursive: true, force: true })
      await rm(consumerDir, { recursive: true, force: true })
    }
  }, 60_000)
})
