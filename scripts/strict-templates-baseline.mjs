/**
 * Measures how ordinary GhostVue usage fares under
 * `vueCompilerOptions.strictTemplates`. Runs vue-tsc over
 * `packages/themes/type-tests-strict/` and reports diagnostics per fixture
 * (one fixture per error group) and, separately, those raised inside library
 * source templates, which consumers never compile.
 *
 * Report-only by default: GhostVue does not pass strictTemplates yet, so a
 * non-zero count is the expected baseline, not a failure. `--check` exits 1
 * when any fixture diagnostic remains, for use once the typings are fixed.
 *
 * vue-tsc reports only the first unknown attribute on each element, so counts
 * are a lower bound on the attributes involved.
 */
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

import { execPackageManagerSync } from './lib/package-manager.js'
import { parseVueTscErrorLines } from './lib/vue-type-tests-negative-diagnostics.js'

const root = fileURLToPath(new URL('..', import.meta.url))
const themesPackageRoot = join(root, 'packages', 'themes')
const tsconfig = 'tsconfig.strict-templates.json'
const fixtureDir = 'type-tests-strict/'
const checkMode = process.argv.includes('--check')

/** @type {string} */
let output
try {
  output = execPackageManagerSync(
    'pnpm',
    ['exec', 'vue-tsc', '-p', tsconfig, '--noEmit'],
    {
      cwd: themesPackageRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  )
} catch (error) {
  const execError =
    /** @type {Error & { status?: number | null, stdout?: string | Buffer, stderr?: string | Buffer }} */ (
      error
    )
  // vue-tsc exits 2 when it found diagnostics; anything else means it did not
  // run to completion and the counts below would be meaningless.
  if (execError.status !== 2) {
    console.error('strict-templates: vue-tsc did not run to completion.')
    console.error(execError)
    process.exit(1)
  }
  output = `${String(execError.stdout ?? '')}\n${String(execError.stderr ?? '')}`
}

const diagnostics = parseVueTscErrorLines(output)
/** @type {Map<string, number>} */
const perFixture = new Map()
let librarySource = 0
for (const diagnostic of diagnostics) {
  const fixtureIndex = diagnostic.file.indexOf(fixtureDir)
  if (fixtureIndex === -1) {
    librarySource += 1
    continue
  }
  const fixture = diagnostic.file.slice(fixtureIndex + fixtureDir.length)
  perFixture.set(fixture, (perFixture.get(fixture) ?? 0) + 1)
}

const fixtureTotal = [...perFixture.values()].reduce((sum, n) => sum + n, 0)
console.log('strictTemplates diagnostics')
for (const [fixture, count] of [...perFixture].sort()) {
  console.log(`  ${fixture}: ${count}`)
}
console.log(`  consumer fixtures total: ${fixtureTotal}`)
console.log(`  library source templates: ${librarySource}`)

if (checkMode && fixtureTotal > 0) {
  for (const d of diagnostics.filter((d) => d.file.includes(fixtureDir))) {
    console.error(`${d.file}(${d.line}): ${d.code} ${d.message}`)
  }
  process.exit(1)
}
