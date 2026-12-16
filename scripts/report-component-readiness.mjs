/**
 * Prints, for every root component, which beta and stable requirements in
 * docs/standards/component-stability.md its manifest meets and which it
 * misses, and the highest status the recorded evidence allows. Read-only: it
 * never writes manifests or sets `status`, and it is not part of
 * `pnpm verify`.
 *
 *   pnpm manifests:readiness          # text table and totals
 *   pnpm manifests:readiness --json   # machine-readable, shape versioned
 */
import { fileURLToPath } from 'node:url'

import {
  formatReadinessReport,
  readComponentReadiness,
} from './lib/component-readiness.js'

const repositoryRoot = fileURLToPath(new URL('..', import.meta.url))
const report = await readComponentReadiness(repositoryRoot)

process.stdout.write(
  process.argv.includes('--json')
    ? `${JSON.stringify(report, null, 2)}\n`
    : formatReadinessReport(report),
)
