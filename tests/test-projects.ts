import { globSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import {
  ciBuildCoveredIntegrationTestFiles,
  heavyIntegrationTestFiles,
} from '../scripts/ci-heavy-integration-tests.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))

export const testFileGlobs = [
  'packages/**/*.test.ts',
  'tests/integration/**/*.test.{ts,mjs}',
]

/**
 * DOM tests that need a process of their own, with the reason.
 *
 * Everything in the `dom` project shares a process with other files, each in
 * its own VM context. That context has its own copies of globals like `Error`
 * and `Array`, and some of its DOM globals cannot be redefined.
 */
export const processIsolatedDomTests: readonly string[] = [
  // Replace `document` or `location`, which a VM context does not allow.
  'packages/vue/src/xray.test.ts',
  'tests/integration/docs-demo-preview.test.ts',
  // Runs a Vite build.
  'tests/integration/vue-resolver-unplugin.test.ts',
]

export type TestProject = 'dom' | 'process' | 'heavy' | 'packed'

/**
 * Assigns every test file to one Vitest project.
 *
 * Files marked `@vitest-environment node` run repository scripts, compilers and
 * child processes. They gain nothing from a shared jsdom, and native modules
 * such as Vite's bundler reject objects made in a VM context.
 *
 * `heavy` and `packed` are the lists that CI runs in other jobs. They are
 * projects because Vitest ignores `--exclude` once a config has projects.
 */
function projectOf(file: string): TestProject {
  if (heavyIntegrationTestFiles.includes(file)) return 'heavy'
  if (ciBuildCoveredIntegrationTestFiles.includes(file)) return 'packed'
  if (processIsolatedDomTests.includes(file)) return 'process'
  const source = readFileSync(`${root}/${file}`, 'utf8')
  return /@vitest-environment\s+node\b/u.test(source) ? 'process' : 'dom'
}

/**
 * The files each project leaves to the others. Projects differ by what they
 * exclude, so `verify:component` can still narrow the shared `include`.
 */
export function testFilesOutside(): Record<TestProject, string[]> {
  const outside: Record<TestProject, string[]> = {
    dom: [],
    process: [],
    heavy: [],
    packed: [],
  }
  const files = globSync(testFileGlobs, {
    cwd: root,
    exclude: (path) => /(?:^|[\\/])(?:node_modules|dist|fixtures)$/u.test(path),
  })
  for (const file of files.map((path) => path.replaceAll('\\', '/')).sort()) {
    const own = projectOf(file)
    for (const [project, excluded] of Object.entries(outside)) {
      if (project !== own) excluded.push(file)
    }
  }
  return outside
}
