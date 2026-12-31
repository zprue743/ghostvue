/**
 * Lists the components whose files changed after a person last tested them
 * with the keyboard or a screen reader. Read-only, and not part of
 * `pnpm verify`: it reports and never fails because something changed.
 *
 *   pnpm reviews:changed             # text
 *   pnpm -s reviews:changed --json   # machine-readable, shape versioned
 *
 * The package command writes the export registries first, because imports are
 * followed through them.
 */
import { fileURLToPath } from 'node:url'

import {
  formatReviewChangesReport,
  readReviewChanges,
} from './lib/review-changes.js'

const repositoryRoot = fileURLToPath(new URL('..', import.meta.url))
const report = await readReviewChanges(repositoryRoot)

process.stdout.write(
  process.argv.includes('--json')
    ? `${JSON.stringify(report, null, 2)}\n`
    : formatReviewChangesReport(report),
)
