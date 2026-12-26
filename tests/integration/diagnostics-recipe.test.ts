/** @vitest-environment node */

import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'

/*
 * Runs the Vitest recipe of docs/tooling/diagnostics.md as a reader would copy
 * it: its setup file and its example test, in a Vitest of their own.
 */

const root = process.cwd()
let directory: string

/** The code block of the recipe that contains `text`. */
function codeBlock(page: string, text: string): string {
  const blocks = [...page.matchAll(/^```ts[^\n]*\n([\s\S]*?)^```$/gm)]
    .map(([, code = '']) => code)
    .filter((code) => code.includes(text))
  expect(blocks, `blocks with ${text}`).toHaveLength(1)
  return blocks[0] ?? ''
}

function runTest(name: string) {
  const { status, stdout, stderr } = spawnSync(
    process.execPath,
    [
      join(root, 'node_modules/vitest/vitest.mjs'),
      'run',
      '--config',
      join(directory, 'vitest.config.ts'),
      '--testNamePattern',
      name,
    ],
    {
      cwd: directory,
      encoding: 'utf8',
      env: { ...process.env, CI: '1', NO_COLOR: '1' },
    },
  )
  return { status, output: `${stdout}${stderr}` }
}

beforeAll(async () => {
  // Inside the repository, so its installed packages resolve, and ignored by git.
  const cache = join(root, 'packages/vue/.cache')
  await mkdir(cache, { recursive: true })
  directory = await mkdtemp(join(cache, 'diagnostics-recipe-'))
  const page = await readFile(join(root, 'docs/tooling/diagnostics.md'), 'utf8')
  const setup = codeBlock(page, 'export async function takeDiagnostics')
  const options = codeBlock(page, 'setupFiles')
  const example = codeBlock(page, "it('warns about")

  await mkdir(join(directory, 'tests'))
  await Promise.all([
    writeFile(join(directory, 'tests/ghost-diagnostics.ts'), setup),
    writeFile(join(directory, 'recipe.config.ts'), options),
    // What a project brings itself: Vue support, a DOM and the package.
    writeFile(
      join(directory, 'vitest.config.ts'),
      `import vue from '@vitejs/plugin-vue'
import { mergeConfig } from 'vitest/config'
import recipe from './recipe.config'
export default mergeConfig(recipe, {
  root: ${JSON.stringify(directory)},
  plugins: [vue()],
  // Sources, because no test may count on another one having built \`dist\`.
  resolve: {
    alias: [
      { find: '@ghostvue/vue', replacement: ${JSON.stringify(join(root, 'packages/vue/src/index.ts'))} },
      { find: /^@ghostvue\\/core\\/([\\w-]+)$/, replacement: ${JSON.stringify(join(root, 'packages/core/src/$1.ts'))} },
    ],
  },
  test: { environment: 'jsdom' },
})
`,
    ),
    writeFile(
      join(directory, 'tests/button.test.ts'),
      `import { GhostButton } from '@ghostvue/vue'
import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
${example}
it('has a name', () => {
  mount(GhostButton, { slots: { default: 'Save' } })
})

it('forgets the name', () => {
  mount(GhostButton)
})
`,
    ),
  ])
})

afterAll(async () => {
  await rm(directory, { recursive: true, force: true })
})

describe('the Vitest recipe for development warnings', () => {
  it('passes without a warning and with one the test takes', () => {
    const { status, output } = runTest('has a name|warns about')
    expect(output).toContain('2 passed')
    expect(status).toBe(0)
  }, 60_000)

  it('fails a test that causes a warning, with its code and link', () => {
    const { status, output } = runTest('forgets the name')
    expect(output).toContain('1 failed')
    expect(output).toContain('https://ghostvue.dev/warnings#ghost161')
    expect(status).toBe(1)
  }, 60_000)
})
