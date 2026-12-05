/**
 * Runs vue-tsc on fixtures that must not typecheck. Validates the failure is the
 * expected consumer regression (TS2322 on `modelValue` in the negative fixture),
 * not an incidental tooling or project graph error.
 */
import { fileURLToPath } from 'node:url'
import { isAbsolute, join } from 'node:path'

import { execPackageManagerSync } from './lib/package-manager.js'
import { parseVueTscErrorLines } from './lib/vue-type-tests-negative-diagnostics.js'

const root = fileURLToPath(new URL('..', import.meta.url))
const vuePackageRoot = join(root, 'packages', 'vue')

const canonicalTsconfig = 'tsconfig.type-tests-negative.json'
const negativeFixtureSuffix = 'type-tests-negative/invalid-model-value.ts'
const selectNegativeFixtureSuffix =
  'type-tests-negative/invalid-select-props.vue'
const listboxNegativeFixtureSuffix =
  'type-tests-negative/invalid-listbox-props.vue'
const selectContextNegativeFixtureSuffix =
  'type-tests-negative/invalid-select-context.ts'
const queryBuilderNegativeFixtureSuffix =
  'type-tests-negative/invalid-query-builder-rules.ts'

const tsconfigArg = process.argv[2] ?? canonicalTsconfig
const isCanonicalHarness = tsconfigArg === canonicalTsconfig
const tsconfigPath = isAbsolute(tsconfigArg)
  ? tsconfigArg
  : join(vuePackageRoot, tsconfigArg)
// Keep pnpm/vue-tsc on the workspace package so CI can resolve devDependencies.
const vueTscWorkingDir = vuePackageRoot
const vueTscConfig = tsconfigPath

function failWithOutput(reason, output) {
  console.error(reason)
  if (output) {
    console.error('vue-tsc output:')
    console.error(output)
  }
  process.exit(1)
}

let result
try {
  try {
    const stdout = execPackageManagerSync(
      'pnpm',
      ['exec', 'vue-tsc', '-p', vueTscConfig, '--noEmit'],
      {
        cwd: vueTscWorkingDir,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      },
    )
    result = { exitCode: 0, output: stdout }
  } catch (error) {
    if (/** @type {NodeJS.ErrnoException} */ (error).code === 'ENOENT') {
      console.error('vue-type-tests-negative: could not spawn pnpm or vue-tsc.')
      console.error(error)
      process.exit(1)
    }
    const execError =
      /** @type {Error & { status?: number | null, stdout?: string | Buffer, stderr?: string | Buffer }} */ (
        error
      )
    if (execError.status === null || execError.status === undefined) {
      console.error(
        'vue-type-tests-negative: vue-tsc did not run to completion.',
      )
      console.error(execError)
      process.exit(1)
    }
    const stdout =
      typeof execError.stdout === 'string'
        ? execError.stdout
        : (execError.stdout?.toString() ?? '')
    const stderr =
      typeof execError.stderr === 'string'
        ? execError.stderr
        : (execError.stderr?.toString() ?? '')
    result = { exitCode: execError.status, output: `${stdout}${stderr}` }
  }
} catch (unexpected) {
  console.error('vue-type-tests-negative: unexpected error running vue-tsc.')
  console.error(unexpected)
  process.exit(1)
}

if (result.exitCode === 0) {
  failWithOutput(
    'Negative vue type fixtures were expected to fail vue-tsc but passed.',
    result.output,
  )
}

if (!isCanonicalHarness) {
  failWithOutput(
    'Harness smoke tsconfig must compile cleanly; vue-tsc reported errors.',
    result.output,
  )
}

const diagnostics = parseVueTscErrorLines(result.output)

const outsideNegative = diagnostics.filter(
  (diagnostic) => !diagnostic.file.includes('type-tests-negative/'),
)

if (outsideNegative.length > 0) {
  failWithOutput(
    'vue-tsc reported errors outside type-tests-negative fixtures:',
    result.output,
  )
}

const expected = diagnostics.find(
  (diagnostic) =>
    diagnostic.file.endsWith(negativeFixtureSuffix) &&
    diagnostic.code === 'TS2322' &&
    diagnostic.line === '9' &&
    diagnostic.message.includes('number') &&
    diagnostic.message.includes('string'),
)

if (!expected) {
  failWithOutput(
    `Expected ${negativeFixtureSuffix}(9) to report TS2322 on modelValue (number vs string).`,
    result.output,
  )
}

for (const line of ['11', '12', '13', '14', '15']) {
  const selectError = diagnostics.find(
    (diagnostic) =>
      diagnostic.file.endsWith(selectNegativeFixtureSuffix) &&
      diagnostic.code === 'TS2322' &&
      diagnostic.line === line,
  )
  if (!selectError) {
    failWithOutput(
      `Expected ${selectNegativeFixtureSuffix}(${line}) to report TS2322 for invalid GhostSelect multiple/scalar props.`,
      result.output,
    )
  }
}

for (const line of ['11', '12', '13', '14', '15']) {
  const listboxError = diagnostics.find(
    (diagnostic) =>
      diagnostic.file.endsWith(listboxNegativeFixtureSuffix) &&
      diagnostic.code === 'TS2322' &&
      diagnostic.line === line,
  )
  if (!listboxError) {
    failWithOutput(
      `Expected ${listboxNegativeFixtureSuffix}(${line}) to report TS2322 for invalid GhostListbox multiple/scalar props.`,
      result.output,
    )
  }
}

for (const [line, code] of [
  ['4', 'TS2339'],
  ['7', 'TS2339'],
  ['10', 'TS2540'],
  ['11', 'TS2339'],
  ['13', 'TS2322'],
]) {
  const contextError = diagnostics.find(
    (diagnostic) =>
      diagnostic.file.endsWith(selectContextNegativeFixtureSuffix) &&
      diagnostic.code === code &&
      diagnostic.line === line,
  )
  if (!contextError) {
    failWithOutput(
      `Expected ${selectContextNegativeFixtureSuffix}(${line}) to report ${code} for invalid GhostSelect context usage.`,
      result.output,
    )
  }
}

// Query builder field typing: a number on a text field, isAnyOf on a boolean
// field, a null value, an empty operators list, and a text operator in a
// choice field's operators.
for (const [line, needle] of [
  ['14', "'number'"],
  ['19', '"isAnyOf"'],
  ['27', "'null'"],
  ['29', "'[]'"],
  ['36', '"contains"'],
]) {
  const queryBuilderError = diagnostics.find(
    (diagnostic) =>
      diagnostic.file.endsWith(queryBuilderNegativeFixtureSuffix) &&
      diagnostic.code === 'TS2322' &&
      diagnostic.line === line &&
      diagnostic.message.includes(needle),
  )
  if (!queryBuilderError) {
    failWithOutput(
      `Expected ${queryBuilderNegativeFixtureSuffix}(${line}) to report TS2322 mentioning ${needle} for an operator or value that does not fit the field.`,
      result.output,
    )
  }
}
