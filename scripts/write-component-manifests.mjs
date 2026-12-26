/**
 * Writes or checks machine-readable component manifests.
 *
 * `--write` refreshes `*.manifest.json` from `Ghost*.vue` sources. The default
 * check mode fails when a checked-in manifest is stale.
 */
import { fileURLToPath } from 'node:url'

import {
  loadRepositoryManifests,
  validateRepositoryVerification,
} from './lib/accessibility-verification.js'
import { validateRepositoryContracts } from './lib/component-manifest-contracts.js'
import {
  syncRepositoryManifests,
  validateExampleManifests,
  validateManifestSchemas,
} from './lib/component-manifests.js'
import { validateRepositoryMaturity } from './lib/component-maturity.js'
import {
  validateRepositoryDescriptions,
  validateRepositorySummaries,
} from './lib/manifest-descriptions.js'

const repositoryRoot = fileURLToPath(new URL('..', import.meta.url))
const writeMode = process.argv.includes('--write')

const result = await syncRepositoryManifests({
  repositoryRoot,
  write: writeMode,
})
const exampleViolations = await validateExampleManifests(repositoryRoot)
// Cross-field accessibility.verification rules (declared keys vs mapped
// tests, evidence identity, schemaVersion). Execution is checked separately
// by scripts/check-keyboard-evidence.mjs.
const repositoryManifests = await loadRepositoryManifests(repositoryRoot)
// The package build validates the bundled manifest collection against the same
// schema, but it reports only an opaque build failure. Checking every
// repository manifest here fails verify:static first and names the file and
// the failing JSON path (for example a styling.attributes value that breaks
// the value pattern). It runs after a --write so it sees the refreshed files.
const schemaViolations = await validateManifestSchemas(
  repositoryRoot,
  repositoryManifests.map(({ file }) => file),
)
const verificationViolations = validateRepositoryVerification(
  repositoryRoot,
  repositoryManifests,
)
// Stability policy (docs/standards/component-stability.md): a declared beta or
// stable status must be backed by the recorded spec, docs, and review
// evidence. The check rejects a status; it never infers or promotes one.
// Compound parts and themed wrappers carry their root's status, or a recorded
// reason why not, and guides may not name a status the root has left behind.
const maturityViolations = await validateRepositoryMaturity(
  repositoryRoot,
  repositoryManifests,
)
// Descriptions ship to npm and render on the docs site, so scaffolding notes
// and other contributor instructions must not survive into them.
const descriptionViolations =
  validateRepositoryDescriptions(repositoryManifests)
// Every repository manifest needs the short summary the docs catalog cards
// show. The schema keeps it optional for older v1 documents, so this is the
// check that fails, with guidance, when a new manifest has none.
const summaryViolations = validateRepositorySummaries(repositoryManifests)
// Families, slot bindings and wrapper defaults compare manifests with each
// other, with the examples and with the wrapper sources.
const contractViolations = await validateRepositoryContracts(
  repositoryRoot,
  repositoryManifests,
)
const violations = [
  ...result.violations,
  ...exampleViolations,
  ...schemaViolations,
  ...verificationViolations,
  ...maturityViolations,
  ...descriptionViolations,
  ...summaryViolations,
  ...contractViolations,
]

if (violations.length > 0) {
  console.error(violations.join('\n'))
  if (!writeMode) {
    console.error('\nRegenerate manifests with: pnpm manifests:write')
    console.error(
      'Fill description, summary, styling, accessibility, and examples in the manifest; those prose fields are preserved on the next write.',
    )
  }
  process.exitCode = 1
} else if (writeMode) {
  const count = result.written.length
  console.log(
    count === 0
      ? 'No Ghost*.vue components to generate manifests for.'
      : `Wrote ${String(count)} component manifest${count === 1 ? '' : 's'}.`,
  )
} else {
  const generated = result.checked.length
  console.log(
    generated === 0
      ? 'No generated component manifests to check.'
      : `Component manifests match Vue sources (${String(generated)} generated).`,
  )
  console.log('Example files match manifest example ids.')
  console.log('Component manifests match the manifest schema.')
  console.log(
    'Parts, themed wrappers and guides state the maturity of their root.',
  )
  console.log(
    'Families, slot bindings and wrapper defaults match their sources.',
  )
}
