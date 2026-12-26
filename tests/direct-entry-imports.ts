import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import type { Plugin } from 'vite'

import {
  importFromSourceFiles,
  type ParsedModule,
  readEntryExports,
} from '../apps/docs/.vitepress/direct-package-imports'

const packageDirectories = {
  '@ghostvue/vue': 'packages/vue/src',
  '@ghostvue/themes': 'packages/themes/src',
}

/**
 * Loads only the components a test uses.
 *
 * Every test file starts with an empty module graph. One button imported from
 * a package's entry loaded all components again, and that took more time than
 * the tests themselves. Named imports from an entry, by package name or by
 * path, now come from the file that defines them. `import * as` still loads
 * the entry, so tests that compare everything it exports see all of it.
 */
export function directEntryImports(): Plugin {
  const root = fileURLToPath(new URL('..', import.meta.url))
  const packages = new Map<string, ReturnType<typeof readEntryExports>>()
  const entries = new Map<string, string>()
  for (const [name, directory] of Object.entries(packageDirectories)) {
    const source = resolve(root, directory)
    packages.set(
      name,
      readEntryExports(resolve(source, '.registries/public-api.generated.ts')),
    )
    for (const path of ['', '/index', '/index.ts']) {
      entries.set(`${source}${path}`, name)
    }
  }

  return {
    name: 'ghost-tests-direct-entry-imports',
    // After Vue files and TypeScript have become plain modules.
    enforce: 'post',
    transform(code, id) {
      if (id.includes('/node_modules/')) return null
      const next = importFromSourceFiles(
        code,
        packages,
        (source) => this.parse(source) as unknown as ParsedModule,
        (path) =>
          path.startsWith('.')
            ? (entries.get(resolve(dirname(id), path)) ?? path)
            : path,
      )
      return next === null ? null : { code: next, map: null }
    },
  }
}
