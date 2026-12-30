/** @vitest-environment node */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import {
  vueReleasePackages,
  withVueOverrides,
  withVuePin,
} from '../../scripts/lib/vue-version.js'

function readRepoFile(path: string): string {
  return readFileSync(resolve(process.cwd(), path), 'utf8')
}

// scripts/use-vue-version.mjs runs only in the Vue candidate workflow. If an
// edit stopped matching the real files, that workflow would test the usual Vue.
describe('use-vue-version', () => {
  it('overrides every package of a Vue release and keeps the other overrides', () => {
    // In the candidate workflow the file already has these entries.
    const before = withVueOverrides(
      readRepoFile('pnpm-workspace.yaml'),
      '3.5.0',
    )
    const after = withVueOverrides(before, '3.6.0-rc.21')
    for (const name of vueReleasePackages) {
      expect(after).toContain(`\n  '${name}': 3.6.0-rc.21\n`)
    }
    expect(after.replaceAll("': 3.6.0-rc.21\n", "': 3.5.0\n")).toBe(before)
    expect(after).toContain("\n  'vitepress>vite': ")
  })

  it('rejects a tag or a range and a workspace file without overrides', () => {
    expect(() => withVueOverrides('overrides:\n', 'rc')).toThrow(/exact/)
    expect(() => withVueOverrides('overrides:\n', '^3.6.0')).toThrow(/exact/)
    expect(() => withVueOverrides('packages:\n', '3.6.0')).toThrow(/overrides/)
  })

  it('moves the pin of @ghostvue/vue and keeps its peer range', () => {
    const before = readRepoFile('packages/vue/package.json')
    const { peerDependencies } = JSON.parse(before) as {
      peerDependencies: Record<string, string>
    }
    const after = JSON.parse(withVuePin(before, '3.6.0-rc.21')) as {
      devDependencies: Record<string, string>
      peerDependencies: Record<string, string>
    }
    expect(after.devDependencies['vue']).toBe('3.6.0-rc.21')
    expect(after.peerDependencies).toEqual(peerDependencies)
  })
})
