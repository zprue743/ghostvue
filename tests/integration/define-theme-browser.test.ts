/** @vitest-environment node */

import { createHash } from 'node:crypto'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import {
  bundleBrowserDefine,
  bundleNodeDefine,
} from '../../packages/themes/scripts/lib/define-bundles.js'
import * as nodeDefine from '../../packages/themes/scripts/lib/define-theme.js'
import { sha256Hex } from '../../packages/themes/scripts/lib/sha256.js'
import {
  defineThemeInputs,
  defineThemeOutcome,
  rejectedInputCount,
} from '../fixtures/define-theme-inputs.js'

/*
 * `@ghostvue/themes/define/browser` (ADR 0008). Parity in real browsers is in
 * tests/e2e/define-theme-browser.spec.ts; this covers the bundle itself.
 */

type BrowserEntry = Pick<typeof nodeDefine, 'defineTheme' | 'DefineThemeError'>

describe('defineTheme browser build', () => {
  let dir: string
  let browserDefine: BrowserEntry
  let imports: string[]

  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), 'ghost-define-browser-'))
    const outfile = join(dir, 'define-browser.mjs')
    const { metafile } = await bundleBrowserDefine({ outfile, metafile: true })
    imports = Object.values(metafile.outputs).flatMap((output) =>
      output.imports.map((entry) => entry.path),
    )
    browserDefine = (await import(pathToFileURL(outfile).href)) as BrowserEntry
  }, 30_000)

  afterAll(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  it('exports only the generator and its error', () => {
    expect(Object.keys(browserDefine).sort()).toEqual([
      'DefineThemeError',
      'defineTheme',
    ])
  })

  it('imports nothing at run time', () => {
    expect(imports).toEqual([])
  })

  it('fails to build when the generator reaches a Node module', async () => {
    await expect(
      bundleBrowserDefine({
        // Without the browser replacements the generator still reads files.
        plugins: [],
        write: false,
        logLevel: 'silent',
      }),
    ).rejects.toThrow(/Could not resolve "node:fs"/)
  })

  it('returns what the Node generator returns, errors included', () => {
    let rejected = 0
    for (const input of defineThemeInputs) {
      const expected = defineThemeOutcome(nodeDefine.defineTheme, input)
      if (!expected.startsWith('{')) rejected += 1
      expect(
        defineThemeOutcome(browserDefine.defineTheme, input) === expected,
        `browser and Node differ for ${JSON.stringify(input)}`,
      ).toBe(true)
    }
    expect(rejected).toBe(rejectedInputCount)
  }, 30_000)

  it('stamps palette sheets for the shared sheet this version ships', () => {
    const { paletteCss } = browserDefine.defineTheme({
      name: 'acme',
      primary: '#0f766e',
    })
    expect(() => {
      nodeDefine.checkPaletteSheet(paletteCss)
    }).not.toThrow()
  })

  it('leaves the file reads and full culori in the Node build only', async () => {
    const outfile = join(dir, 'define.mjs')
    const { metafile } = await bundleNodeDefine({ outfile, metafile: true })
    const nodeImports = Object.values(metafile.outputs).flatMap((output) =>
      output.imports.map((entry) => entry.path),
    )
    expect(nodeImports.sort()).toEqual(['node:fs', 'node:path', 'node:url'])
    expect(await readFile(outfile, 'utf8')).toContain('okhsl')
    expect(await readFile(join(dir, 'define-browser.mjs'), 'utf8')).not.toMatch(
      /okhsl/,
    )
  })
})

describe('sha256Hex', () => {
  it('matches node:crypto around every padding boundary and for non-ASCII text', () => {
    const texts = [
      ...Array.from({ length: 130 }, (_, length) => 'a'.repeat(length)),
      '\u00e9\u4e16\u{1f47b}',
      'x'.repeat(100_000),
    ]
    for (const text of texts) {
      expect(sha256Hex(text), `length ${String(text.length)}`).toBe(
        createHash('sha256').update(text).digest('hex'),
      )
    }
  })
})
