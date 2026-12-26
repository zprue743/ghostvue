/** @vitest-environment node */

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

// #348: a library that pins third-party runtime dependencies exactly forces a
// second copy into consumer apps whenever their own range resolves to another
// patch, and blocks them from taking security fixes. Published runtime
// dependencies use caret ranges; the lockfile still pins what CI tests.
// See docs/standards/dependencies.md#third-party-ranges-in-published-packages-348.

const root = fileURLToPath(new URL('../..', import.meta.url))

interface Manifest {
  dependencies?: Record<string, string>
  devDependencies?: Record<string, string>
  peerDependencies?: Record<string, string>
  peerDependenciesMeta?: Record<string, { optional?: boolean }>
}

function readManifest(directory: string): Manifest {
  return JSON.parse(
    readFileSync(`${root}/packages/${directory}/package.json`, 'utf8'),
  ) as Manifest
}

// `@ghostvue/nuxt` still pins `@nuxt/kit` and `@nuxt/schema`; relaxing those is
// tracked separately so this policy check covers vue and mcp for now.
const caretRangedPackages = ['vue', 'mcp'] as const

describe('third-party runtime ranges (#348)', () => {
  it.each(caretRangedPackages)(
    'declares caret ranges for every third-party runtime dependency of %s',
    (directory) => {
      const dependencies = Object.entries(
        readManifest(directory).dependencies ?? {},
      ).filter(([name]) => !name.startsWith('@ghostvue/'))
      expect(dependencies.length).toBeGreaterThan(0)
      for (const [name, range] of dependencies) {
        expect(range, name).toMatch(/^\^\d+\.\d+\.\d+$/)
      }
    },
  )

  it.each(['vue', 'themes'])(
    'declares unplugin-vue-components as an optional peer of %s',
    (directory) => {
      // The resolver matches the plugin's contract structurally and never
      // imports it; the optional peer documents the supported major without
      // installing the plugin for consumers who do not auto-import.
      const manifest = readManifest(directory)
      expect(manifest.dependencies ?? {}).not.toHaveProperty(
        'unplugin-vue-components',
      )
      expect(manifest.peerDependencies?.['unplugin-vue-components']).toBe(
        '^32.0.0',
      )
      expect(
        manifest.peerDependenciesMeta?.['unplugin-vue-components'],
      ).toEqual({ optional: true })
    },
  )
})

describe('the lowest supported Vue version', () => {
  const range = String(readManifest('vue').peerDependencies?.['vue'])
  const minimum = range.replace(/^\^/, '')

  it('is the same peer range in both component packages', () => {
    expect(range).toMatch(/^\^\d+\.\d+\.\d+$/)
    expect(readManifest('themes').peerDependencies?.['vue']).toBe(range)
  })

  it.each([
    ['README.md', `Vue ${minimum} or newer`],
    ['docs/auto-imports.md', `\`${range}\``],
    ['docs/getting-started.md', `Vue ${minimum} or newer`],
    ['examples/sandbox.ts', `vue: '${range}'`],
    ['packages/cli/README.md', `Vue ${minimum} or later`],
    ['packages/cli/src/detect.ts', `minimumVue = '${minimum}'`],
    ['packages/themes/README.md', `Vue \`${range}\``],
    ['packages/vue/README.md', `Vue \`${range}\``],
  ])('is what %s says', (file, text) => {
    const words = readFileSync(`${root}/${file}`, 'utf8').replace(/\s+/g, ' ')
    expect(words).toContain(text)
  })
})
