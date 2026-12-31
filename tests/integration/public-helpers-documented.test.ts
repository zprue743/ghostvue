/** @vitest-environment node */

import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import * as themes from '../../packages/themes/src/index'
import * as vue from '../../packages/vue/src/index'

/*
 * Everything the packages export is a promise from 1.0 on
 * (docs/standards/component-stability.md#exports), so a guide or an example has
 * to show it. A component has its own guide; this covers all other exports.
 */

/** Pages for maintainers and release history, which do not teach an app. */
const notGuides = /^(adr|contributing|plans)\/|-spec\.md$|^(roadmap|upgrade-to)/

function readAll(root: string, include: (path: string) => boolean): string {
  return readdirSync(root, { recursive: true, encoding: 'utf8' })
    .map((path) => path.replaceAll('\\', '/'))
    .filter(include)
    .map((path) => readFileSync(join(root, path), 'utf8'))
    .join('\n')
}

const text = [
  readAll('docs', (path) => path.endsWith('.md') && !notGuides.test(path)),
  readAll('examples', (path) => /\.(vue|ts)$/.test(path)),
].join('\n')
const words = new Set(text.match(/[\w$]+/g))

describe('public helpers', () => {
  it.each([
    ['@ghostvue/vue', vue],
    ['@ghostvue/themes', themes],
  ])('are named in a guide or an example: %s', (_name, exports) => {
    const undocumented = Object.keys(exports).filter(
      (name) => !/^Ghost[A-Z]/.test(name) && !words.has(name),
    )

    expect(
      undocumented,
      'Document these in a guide in docs/, or leave them out of the package registry if only GhostVue needs them',
    ).toEqual([])
  })
})
