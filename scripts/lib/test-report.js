/**
 * Finds test files that a CI run should have executed but that report no
 * passing test.
 *
 * Vitest and Playwright both exit 0 when a file moves out of the configured
 * globs, or when every test in it is skipped. Comparing the merged report with
 * the files in the repository turns both cases into a failure.
 */
import { collectReportTests, isDocsScopedSpec } from './e2e-shards.js'

const CROSS_BROWSER_PROJECTS = ['firefox-e2e', 'webkit-e2e']
const CHROMIUM_PROJECTS = ['chromium', 'chromium-e2e']

/**
 * Repository-relative paths of the Vitest files with at least one passed test.
 *
 * @param {unknown} report Vitest JSON report
 * @param {string} root absolute repository root the report was written from
 * @returns {Set<string>}
 */
export function passingVitestFiles(report, root) {
  const { testResults = [] } =
    /** @type {{ testResults?: { name: string, assertionResults?: { status: string }[] }[] }} */ (
      report
    )
  const prefix = `${root.replaceAll('\\', '/').replace(/\/$/u, '')}/`
  return new Set(
    testResults
      .filter((file) =>
        file.assertionResults?.some((test) => test.status === 'passed'),
      )
      .map((file) => file.name.replaceAll('\\', '/'))
      .map((name) =>
        name.startsWith(prefix) ? name.slice(prefix.length) : name,
      ),
  )
}

/**
 * @param {{ expected: readonly string[], report: unknown, root: string }} params
 * @returns {string[]} expected files without a passed test
 */
export function missingVitestFiles({ expected, report, root }) {
  const passing = passingVitestFiles(report, root)
  return expected.filter((file) => !passing.has(file))
}

/**
 * Lists `<spec> (<browser>)` for each selected spec without a passing test. A
 * full run selects every spec in Chromium; a docs-scoped run selects the ones
 * `isDocsScopedSpec` accepts. When the cross-browser job runs, each spec that
 * uses the `@cross-browser` tag must also pass in Firefox and in WebKit.
 *
 * @param {{
 *   specs: readonly { file: string, source: string }[]
 *   report: unknown
 *   docsScope: boolean
 *   crossBrowser: boolean
 * }} params `file` is relative to the Playwright `testDir`, as in the report
 * @returns {string[]}
 */
export function missingPlaywrightSpecs({
  specs,
  report,
  docsScope,
  crossBrowser,
}) {
  const passing = new Set(
    collectReportTests(report)
      .filter((test) => test.status === 'expected' || test.status === 'flaky')
      .map((test) => `${test.project} ${test.file}`),
  )
  /** @type {string[]} */
  const missing = []
  for (const { file, source } of specs) {
    if (
      (!docsScope || isDocsScopedSpec(file, source)) &&
      !CHROMIUM_PROJECTS.some((project) => passing.has(`${project} ${file}`))
    ) {
      missing.push(`${file} (chromium)`)
    }
    if (crossBrowser && source.includes('@cross-browser')) {
      for (const project of CROSS_BROWSER_PROJECTS) {
        if (!passing.has(`${project} ${file}`)) {
          missing.push(`${file} (${project})`)
        }
      }
    }
  }
  return missing
}
