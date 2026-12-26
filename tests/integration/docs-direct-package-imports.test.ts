/** @vitest-environment node */

import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

import { parseSync } from 'vite'
import { describe, expect, it } from 'vitest'

import * as themes from '../../packages/themes/src/index'
import * as vue from '../../packages/vue/src/index'

import {
  findSourceExport,
  importFromSourceFiles,
  type ParsedModule,
  readEntryExports,
} from '../../apps/docs/.vitepress/direct-package-imports'

const entry = (name: string): string =>
  resolve(`packages/${name}/src/.registries/public-api.generated.ts`)

function rewrite(
  code: string,
  packageOf?: (path: string) => string,
): string | null {
  const packages = new Map([
    [
      '@ghostvue/vue',
      readEntryExports(
        '/pkg/src/entry/index.ts',
        [
          "export { default as GhostTag } from '../GhostTag.vue'",
          'export {',
          '  useTag,',
          '  type UseTagOptions,',
          "} from '../use-tag'",
          "export type { TagProps } from '../tag'",
        ].join('\n'),
      ),
    ],
  ])
  return importFromSourceFiles(
    code,
    packages,
    (source) =>
      parseSync('module.js', source).program as unknown as ParsedModule,
    packageOf,
  )
}

describe('direct package imports in the docs build', () => {
  it.each([
    ['vue', vue],
    ['themes', themes],
  ])('finds the file of everything %s exports', (name, runtime) => {
    const packages = new Map(
      ['themes', 'vue'].map((key) => [
        `@ghostvue/${key}`,
        readEntryExports(entry(key)),
      ]),
    )
    const lost = Object.keys(runtime).filter((exported) => {
      const file = findSourceExport(
        packages,
        `@ghostvue/${name}`,
        exported,
      )?.file
      // `vue` passes a few functions on from small entries of the core package.
      const path = file?.replace(
        /^@ghostvue\/core\//,
        `${resolve('packages/core/src')}/`,
      )
      return !path || ![path, `${path}.ts`].some((name) => existsSync(name))
    })
    expect(Object.keys(runtime).length).toBeGreaterThan(100)
    expect(lost).toEqual([])
  })

  it('imports and re-exports each name from the file that defines it', () => {
    expect(
      rewrite(
        "import { GhostTag as Tag, useTag } from '@ghostvue/vue'\nuseTag(Tag)",
      ),
    ).toBe(
      'import { default as Tag } from "/pkg/src/GhostTag.vue"; import { useTag as useTag } from "/pkg/src/use-tag";\nuseTag(Tag)',
    )
    expect(rewrite("export { GhostTag } from '@ghostvue/vue'")).toBe(
      'export { default as GhostTag } from "/pkg/src/GhostTag.vue";',
    )
  })

  it('keeps the line numbers of the code after an import', () => {
    const code =
      "import {\n  GhostTag,\n  useTag,\n} from '@ghostvue/vue'\nuseTag(GhostTag)"
    expect(rewrite(code)?.split('\n').indexOf('useTag(GhostTag)')).toBe(4)
  })

  it('follows an entry imported by its path', () => {
    expect(
      rewrite("import { GhostTag } from '../src/index'", (path) =>
        path === '../src/index' ? '@ghostvue/vue' : path,
      ),
    ).toBe('import { default as GhostTag } from "/pkg/src/GhostTag.vue";')
  })

  it('leaves alone what it cannot follow', () => {
    expect(rewrite("import * as all from '@ghostvue/vue'")).toBeNull()
    expect(rewrite("import { Missing } from '@ghostvue/vue'")).toBeNull()
    expect(rewrite("import { ref } from 'vue'")).toBeNull()
  })
})
