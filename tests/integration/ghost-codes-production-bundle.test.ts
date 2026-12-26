/** @vitest-environment node */

import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import vue from '@vitejs/plugin-vue'
import { build } from 'vite'
import { describe, expect, it } from 'vitest'

const coreSource = fileURLToPath(
  new URL('../../packages/core/src', import.meta.url),
)
const vueEntry = fileURLToPath(
  new URL('../../packages/vue/src/index.ts', import.meta.url),
)

const STATE_CONSUMER = `import { useControllableState } from '@ghostvue/vue'

export function createState() {
  return useControllableState({
    prop: (): boolean | undefined => undefined,
    defaultValue: false,
  })
}
`

async function bundleConsumer(
  mode: 'development' | 'production',
  source = STATE_CONSUMER,
): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'ghost-codes-'))
  try {
    const entry = join(dir, 'consumer.ts')
    await writeFile(entry, source)

    const outDir = join(dir, 'dist')
    // Lib mode matches how apps consume `@ghostvue/vue`. `define` is what a
    // consumer application build does; the library itself leaves NODE_ENV intact.
    await build({
      configFile: false,
      root: dir,
      mode,
      logLevel: 'silent',
      // The package barrel re-exports SFCs such as GhostVisuallyHidden.
      plugins: [vue()],
      define: {
        'process.env.NODE_ENV': JSON.stringify(mode),
      },
      build: {
        outDir,
        emptyOutDir: true,
        minify: false,
        write: true,
        lib: {
          entry,
          formats: ['es'],
          fileName: () => 'consumer.js',
        },
        rolldownOptions: {
          external: ['vue'],
        },
      },
      resolve: {
        alias: {
          '@ghostvue/core': coreSource,
          '@ghostvue/vue': vueEntry,
        },
      },
    })

    return await readFile(join(outDir, 'consumer.js'), 'utf8')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

describe('GHOST0 production DCE', () => {
  it('keeps GHOST0 strings in development and strips them in production', async () => {
    const development = await bundleConsumer('development')
    expect(development).toMatch(/GHOST0/)
    expect(development).toContain('useControllableState')

    const production = await bundleConsumer('production')
    expect(production).not.toMatch(/GHOST0/)
    expect(production).toContain('useControllableState')
  }, 60_000)

  it('leaves a subscription in place without its listeners or texts', async () => {
    const source = `import { onGhostDiagnostic, useControllableState } from '@ghostvue/vue'

export { useControllableState }
export const stop = onGhostDiagnostic((diagnostic) => {
  globalThis.reportDiagnostic(diagnostic.code)
})
`
    const texts = /A component switched from|ghostvue\.dev\/warnings/
    const collector = /new (?:Set|Map)\(/

    const development = await bundleConsumer('development', source)
    expect(development).toMatch(texts)
    expect(development).toMatch(collector)

    const production = await bundleConsumer('production', source)
    expect(production).toContain('onGhostDiagnostic')
    expect(production).not.toMatch(texts)
    expect(production).not.toMatch(collector)
    expect(production).not.toMatch(/GHOST\d/)
  }, 60_000)

  it('keeps the GhostButton name check out of production', async () => {
    const source = `export { GhostButton } from '@ghostvue/vue'\n`

    expect(await bundleConsumer('development', source)).toContain('GHOST161')

    const production = await bundleConsumer('production', source)
    expect(production).toContain('ghost-button')
    expect(production).not.toMatch(/GHOST\d|aria-labelledby|outerHTML/)
  }, 60_000)
})
