/**
 * Rejects contributor workflow wording in manifest descriptions.
 *
 * Every `description` in a manifest is public copy: it ships to npm in the
 * package's `manifest.json` and renders on the docs catalog cards, component
 * reference pages, and through the MCP server. Scaffolding notes and
 * instructions addressed to contributors belong in the contributing docs.
 */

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
