/**
 * Measures how ordinary GhostVue usage fares under
 * `vueCompilerOptions.strictTemplates`. Runs vue-tsc over
 * `packages/themes/type-tests-strict/`, and over
 * `packages/themes/type-tests-strict-layout/` in a second program that
 * references the opt-in layout types, and reports diagnostics per fixture
 * (one fixture per error group) and, separately, those raised inside library
 * source templates, which consumers never compile.
 *
 * Report-only by default. `--check` (part of `pnpm verify:static`) exits 1
 * when a fixture has diagnostics, except the known gaps below, which must
 * match their recorded count exactly so a regression or a fix both show up.
 * Library source templates are reported but never fail the check: consumers
 * compile against the published declarations, not these templates.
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
const checkMode = process.argv.includes('--check')

/**
 * One vue-tsc program per entry. The opt-in `@ghostvue/themes/layout` types
 * augment Vue for a whole program, so their fixtures run separately and
 * `type-tests-strict/` keeps showing what an app without them sees.
 */
const PROJECTS = [
  {
    tsconfig: 'tsconfig.strict-templates.json',
    fixtureDir: 'type-tests-strict/',
  },
  {
    tsconfig: 'tsconfig.strict-templates-layout.json',
    fixtureDir: 'type-tests-strict-layout/',
  },
]

/**
 * Fixtures for groups that do not pass yet, with their diagnostic counts.
 * docs/standards/typescript.md#stricttemplates explains each gap. Lower or
 * remove an entry when a change fixes diagnostics in it.
 */
const KNOWN_GAPS = new Map([
  // Group 3: `v-model` emits a wider union than a single-value ref.
  ['ModelUnions.vue', 4],
])

/**
 * Runs vue-tsc over one program and returns its diagnostics.
 *
 * @param {string} tsconfig
 */
function run(tsconfig) {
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
  return parseVueTscErrorLines(output)
}

/** @type {Map<string, number>} */
const perFixture = new Map()
/** @type {{ fixture: string, diagnostic: ReturnType<typeof parseVueTscErrorLines>[number] }[]} */
const fixtureDiagnostics = []
let librarySource = 0
for (const { tsconfig, fixtureDir } of PROJECTS) {
  for (const diagnostic of run(tsconfig)) {
    const fixtureIndex = diagnostic.file.indexOf(fixtureDir)
    if (fixtureIndex === -1) {
      // Counted once: every program compiles the same library sources.
      if (tsconfig === PROJECTS[0]?.tsconfig) librarySource += 1
      continue
    }
    const fixture = diagnostic.file.slice(fixtureIndex + fixtureDir.length)
    perFixture.set(fixture, (perFixture.get(fixture) ?? 0) + 1)
    fixtureDiagnostics.push({ fixture, diagnostic })
  }
}

const fixtureTotal = [...perFixture.values()].reduce((sum, n) => sum + n, 0)
console.log('strictTemplates diagnostics')
for (const [fixture, count] of [...perFixture].sort()) {
  const gap = KNOWN_GAPS.has(fixture) ? ' (known gap)' : ''
  console.log(`  ${fixture}: ${count}${gap}`)
}
console.log(`  consumer fixtures total: ${fixtureTotal}`)
console.log(`  library source templates: ${librarySource}`)

if (checkMode) {
  /** @type {string[]} */
  const failures = []
  for (const [fixture, count] of perFixture) {
    if (!KNOWN_GAPS.has(fixture)) {
      failures.push(`${fixture}: ${count} diagnostic(s), expected none`)
    }
  }
  for (const [fixture, expected] of KNOWN_GAPS) {
    const count = perFixture.get(fixture) ?? 0
    if (count !== expected) {
      failures.push(
        `${fixture}: ${count} diagnostic(s), recorded known gap is ${expected}. ` +
          'Update KNOWN_GAPS in scripts/strict-templates-baseline.mjs and the strictTemplates section of docs/standards/typescript.md.',
      )
    }
  }
  if (failures.length > 0) {
    for (const { fixture, diagnostic: d } of fixtureDiagnostics) {
      if (KNOWN_GAPS.has(fixture)) continue
      console.error(`${d.file}(${d.line}): ${d.code} ${d.message}`)
    }
    console.error(`\nstrictTemplates check failed:\n  ${failures.join('\n  ')}`)
    process.exit(1)
  }
  console.log('strictTemplates check passed.')
}
