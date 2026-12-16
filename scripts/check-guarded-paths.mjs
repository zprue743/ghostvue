#!/usr/bin/env node
/**
 * Fails a pull request that changes guarded paths (CI, release policy, check
 * scripts and their helpers, agent guidance, budgets, baselines) until it
 * carries the approval label for each tier it touches, and fails a PR that
 * changes `.github/workflows/**` while behind its base branch. Path tiers,
 * labels and the up-to-date rule live in scripts/lib/guarded-paths-check.js.
 *
 * Runs from the Guarded paths workflow on `pull_request_target`, with the base
 * branch checked out. It reads the PR's changed files from the GitHub API and
 * never checks out or runs PR code.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

import {
  collectGuardedImports,
  evaluateGuardedPaths,
  fetchCommitsBehindBase,
  formatGuardedPathsReport,
  pathsRequiringUpToDateBase,
} from './lib/guarded-paths-check.js'
import { resolvePrLabels } from './lib/pr-changeset-check.js'

const eventName = process.env.GITHUB_EVENT_NAME ?? 'unknown'

if (eventName !== 'pull_request_target') {
  console.log(
    `Skipping Guarded paths check on '${eventName}' event (pull_request_target only).`,
  )
  process.exit(0)
}

const eventPath = process.env.GITHUB_EVENT_PATH
const token = process.env.GITHUB_TOKEN
const repository = process.env.GITHUB_REPOSITORY
if (!eventPath || !token || !repository) {
  throw new Error(
    'check-guarded-paths.mjs requires GITHUB_EVENT_PATH, GITHUB_TOKEN and GITHUB_REPOSITORY',
  )
}

const pullRequest = JSON.parse(readFileSync(eventPath, 'utf8')).pull_request
const apiUrl = (process.env.GITHUB_API_URL || 'https://api.github.com').replace(
  /\/+$/u,
  '',
)

/**
 * List every file the PR changes. A rename lists both names, so moving a file
 * out of a guarded directory still counts as a guarded change.
 *
 * @returns {Promise<string[]>}
 */
async function changedFiles() {
  // The list-files endpoint stops at 3,000 files. A shorter list than the
  // PR's own count could hide a guarded file, so fail closed instead.
  const expected = Number(pullRequest.changed_files)
  if (!Number.isInteger(expected) || expected > 3000) {
    throw new Error(
      `Cannot list every changed file (changed_files: ${pullRequest.changed_files}); split the PR or have a maintainer review it.`,
    )
  }
  /** @type {string[]} */
  const files = []
  let listed = 0
  for (let page = 1; ; page += 1) {
    const response = await fetch(
      `${apiUrl}/repos/${repository}/pulls/${pullRequest.number}/files?per_page=100&page=${page}`,
      {
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${token}`,
          'User-Agent': 'ghostvue-guarded-paths-check',
          'X-GitHub-Api-Version': '2022-11-28',
        },
      },
    )
    if (!response.ok) {
      throw new Error(`Listing PR files failed with HTTP ${response.status}`)
    }
    /** @type {{ filename: string; previous_filename?: string }[]} */
    const batch = await response.json()
    for (const file of batch) {
      listed += 1
      files.push(file.filename)
      if (file.previous_filename) files.push(file.previous_filename)
    }
    if (batch.length < 100) {
      if (listed < expected) {
        throw new Error(
          `Listed ${listed} of ${expected} changed files; failing closed.`,
        )
      }
      return files
    }
  }
}

/**
 * @param {string} directory
 * @returns {string[]}
 */
function listFiles(directory) {
  if (!existsSync(directory)) return []
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    return entry.isDirectory() ? listFiles(path) : [path]
  })
}

const guardedImports = collectGuardedImports({
  scriptPaths: listFiles('scripts'),
  readFile: (path) => (existsSync(path) ? readFileSync(path, 'utf8') : null),
})

const labels = await resolvePrLabels({
  payloadLabels: pullRequest.labels,
  repository,
  prNumber: pullRequest.number,
  token,
  apiUrl,
})

const files = await changedFiles()
const baseRef = pullRequest.base.ref

// Only workflow changes need the compare request. The workflow also runs on
// `labeled`, so applying the approval label re-checks freshness against the
// base branch tip at that moment.
const commitsBehindBase =
  pathsRequiringUpToDateBase(files).length > 0
    ? await fetchCommitsBehindBase({
        repository,
        baseRef,
        headSha: pullRequest.head.sha,
        token,
        apiUrl,
      })
    : undefined

const result = evaluateGuardedPaths({
  files,
  labels,
  guardedImports,
  commitsBehindBase,
  baseRef,
})
const report = formatGuardedPathsReport(result)

if (result.status === 'fail') {
  console.error(
    result.outdated
      ? `Workflow changes must be up to date with ${baseRef}.\n${report}`
      : `Guarded paths changed without approval.\n${report}`,
  )
  process.exit(1)
}

console.log(`Guarded paths check passed.\n${report}`)
