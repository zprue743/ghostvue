/**
 * Rejects contributor workflow wording in manifest descriptions, and checks
 * the short public `summary` every repository manifest carries.
 *
 * Every `description` in a manifest is public copy: it ships to npm in the
 * package's `manifest.json` and renders on component reference pages and
 * through the MCP server. Scaffolding notes and instructions addressed to
 * contributors belong in the contributing docs. `summary` is the one-line
 * card copy on the docs catalog (`/components/` and the landing page).
 */
import { atLeast } from './accessibility-verification.js'

/**
 * Phrases that address a contributor instead of a consumer. The list is kept
 * narrow so descriptions can still mention specifications or approval in
 * their ordinary sense.
 */
const WORKFLOW_WORDING = Object.freeze([
  /\bscaffold(?:s|ed|ing)?\b/i,
  /\bapprov(?:e|ed|al of) the (?:component )?spec/i,
  /\bbefore implementing\b/i,
])

function workflowPhrase(text) {
  for (const pattern of WORKFLOW_WORDING) {
    const match = pattern.exec(text)
    if (match) return match[0]
  }
  return undefined
}

/**
 * Walks a manifest and reports each string `description` that contains
 * workflow wording, at any depth (component, members, styling, and so on).
 *
 * @param {unknown} manifest
 * @param {{ file: string }} options
 * @returns {string[]}
 */
export function validateManifestDescriptions(manifest, { file }) {
  const violations = []
  const visit = (value, path) => {
    if (Array.isArray(value)) {
      value.forEach((entry, index) => {
        const name =
          typeof entry?.name === 'string' ? entry.name : String(index)
        visit(entry, `${path}.${name}`)
      })
      return
    }
    if (typeof value !== 'object' || value === null) return
    for (const [key, child] of Object.entries(value)) {
      const childPath = path === '' ? key : `${path}.${key}`
      if (key === 'description' && typeof child === 'string') {
        const phrase = workflowPhrase(child)
        if (phrase !== undefined)
          violations.push(
            `${file}: ${childPath} contains contributor workflow wording ("${phrase}"). Manifest descriptions are published; describe the component for consumers.`,
          )
      } else {
        visit(child, childPath)
      }
    }
  }
  visit(manifest, '')
  return violations
}

/**
 * Description violations for every manifest entry in the repository.
 *
 * @param {readonly { file: string, manifest: unknown }[]} entries
 * @returns {string[]}
 */
export function validateRepositoryDescriptions(entries) {
  return entries.flatMap(({ file, manifest }) =>
    validateManifestDescriptions(manifest, { file }),
  )
}

/** Upper bound on `summary` words; the schema pattern enforces the same. */
export const SUMMARY_MAX_WORDS = 12

/** First manifest schemaVersion that defines `summary`. */
export const SUMMARY_SCHEMA_VERSION = '1.2.0'

/*
 * Summaries are read by people browsing the catalog, not by contributors, so
 * they name what a component does rather than how the package is built.
 * Export and composable names (`GhostButton`, `useGhostButton`), package
 * names, and inline code are the usual signs of contributor-facing copy such
 * as "useGhostButton owns behavior".
 */
const SUMMARY_CODE_WORDING = Object.freeze([
  /\b(?:use)?Ghost[A-Z][A-Za-z0-9]*/,
  /@ghostvue\//,
  /`/,
])

/**
 * Checks the component `summary`: present, plain language, at most
 * {@link SUMMARY_MAX_WORDS} words, and on a schemaVersion that defines it.
 *
 * The schema keeps `summary` optional so every 1.0.0 and 1.1.0 document stays
 * valid under the v1 `$id` (ADR 0006). Repository manifests feed the docs
 * catalog, so this check is where a missing summary fails, with a message
 * that says what to write instead of a bare schema error.
 *
 * @param {unknown} manifest
 * @param {{ file: string }} options
 * @returns {string[]}
 */
export function validateManifestSummary(manifest, { file }) {
  if (typeof manifest !== 'object' || manifest === null) return []
  const record = /** @type {Record<string, unknown>} */ (manifest)
  const summary = record.summary
  const guidance = `one plain-language line of ${String(SUMMARY_MAX_WORDS)} words or fewer that says what the component is for (for example "Button for actions, with loading and disabled states."). The docs catalog cards show it; keep the full explanation in "description".`
  if (summary === undefined) {
    return [
      `${file}: summary is missing. Add "summary" after "description": ${guidance}`,
    ]
  }
  if (typeof summary !== 'string' || summary.trim() === '') {
    return [`${file}: summary must be a non-empty string: ${guidance}`]
  }
  const violations = []
  if (summary !== summary.trim()) {
    violations.push(
      `${file}: summary has leading or trailing whitespace; remove it.`,
    )
  }
  const words = summary.trim().split(/\s+/).length
  if (words > SUMMARY_MAX_WORDS) {
    violations.push(
      `${file}: summary has ${String(words)} words; the limit is ${String(SUMMARY_MAX_WORDS)}. Shorten it for the catalog card and keep the detail in "description".`,
    )
  }
  for (const pattern of [...WORKFLOW_WORDING, ...SUMMARY_CODE_WORDING]) {
    const match = pattern.exec(summary)
    if (match) {
      violations.push(
        `${file}: summary contains "${match[0]}". Summaries are plain-language card copy for people choosing a component; describe what it does without code names or contributor wording.`,
      )
    }
  }
  if (!atLeast(record.schemaVersion, SUMMARY_SCHEMA_VERSION)) {
    violations.push(
      `${file}: summary needs schemaVersion ${SUMMARY_SCHEMA_VERSION} or later (found ${String(record.schemaVersion)})`,
    )
  }
  return violations
}

/**
 * Summary violations for every manifest entry in the repository.
 *
 * @param {readonly { file: string, manifest: unknown }[]} entries
 * @returns {string[]}
 */
export function validateRepositorySummaries(entries) {
  return entries.flatMap(({ file, manifest }) =>
    validateManifestSummary(manifest, { file }),
  )
}
