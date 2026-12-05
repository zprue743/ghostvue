#!/usr/bin/env node
/**
 * Fails a pull request that changes guarded paths (CI, release policy, check
 * scripts, agent guidance, budgets, baselines) until it carries the approval
 * label for each tier it touches. Path tiers and labels live in
 * scripts/lib/guarded-paths-check.js.
 *
 * The Guarded paths workflow runs this script from a checkout of the base
 * branch, with the pull request checked out in the working directory, so the
 * rules a PR is judged by are the ones already on the base branch.
 */
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

import {
  evaluateGuardedPaths,
  formatGuardedPathsReport,
} from './lib/guarded-paths-check.js'
import { resolvePrLabels } from './lib/pr-changeset-check.js'

const eventName = process.env.GITHUB_EVENT_NAME ?? 'unknown'

if (eventName !== 'pull_request') {
  console.log(
    `Skipping Guarded paths check on '${eventName}' event (pull_request only).`,
  )
  process.exit(0)
}

const eventPath = process.env.GITHUB_EVENT_PATH
if (!eventPath) {
  throw new Error('check-guarded-paths.mjs requires GITHUB_EVENT_PATH')
}

const pullRequest = JSON.parse(readFileSync(eventPath, 'utf8')).pull_request
if (!pullRequest?.base?.sha) {
  throw new Error(
    'check-guarded-paths.mjs expected pull_request.base.sha in GITHUB_EVENT_PATH',
  )
}

// `--no-renames` reports a rename as a delete plus an add, so moving a guarded
// file out of a guarded directory still counts as a guarded change.
const rawDiff = execFileSync(
  'git',
  [
    'diff',
    '--name-only',
    '--no-renames',
    `${pullRequest.base.sha}...${pullRequest.head?.sha ?? 'HEAD'}`,
  ],
  { encoding: 'utf8' },
).trim()

const files = rawDiff ? rawDiff.split(/\r?\n/u).filter(Boolean) : []

const labels = await resolvePrLabels({
  payloadLabels: pullRequest.labels,
  repository: process.env.GITHUB_REPOSITORY,
  prNumber: pullRequest.number,
  token: process.env.GITHUB_TOKEN,
  apiUrl: process.env.GITHUB_API_URL || undefined,
})

const result = evaluateGuardedPaths({ files, labels })
const report = formatGuardedPathsReport(result)

if (result.status === 'fail') {
  console.error(`Guarded paths changed without approval.\n${report}`)
  process.exit(1)
}

console.log(`Guarded paths check passed.\n${report}`)
