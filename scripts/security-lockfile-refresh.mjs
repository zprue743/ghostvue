#!/usr/bin/env node
/**
 * Refreshes the lockfile for packages with security advisories (step 2 of the
 * security audit triage in docs/standards/dependencies.md).
 *
 * Dependabot cannot do this for transitive pnpm dependencies. Its security
 * job runs `pnpm update <pkg>@<version> -r`, which pnpm 11 applies only to
 * direct dependencies, so the job ends with `security_update_not_possible`
 * even when the patched version is inside every parent's declared range.
 *
 * This script asks `pnpm audit` which packages are affected, re-resolves those
 * packages at every depth inside their parents' ranges, dedupes so an older
 * copy is not left on another path, and audits again. It never edits a
 * package.json or adds overrides, and it does not install or run dependency
 * scripts, so the only possible change is pnpm-lock.yaml.
 *
 * Usage: node scripts/security-lockfile-refresh.mjs --out <dir>
 *
 * Writes <dir>/result.json and <dir>/body.md (the pull request description).
 * When GITHUB_OUTPUT is set, also writes `changed=true|false`: true only when
 * the refresh cleared at least one advisory or one vulnerable version.
 */

import { spawnSync } from 'node:child_process'
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const severityRank = { critical: 0, high: 1, moderate: 2, low: 3, info: 4 }

/**
 * Groups `pnpm audit --json` advisories by GHSA id and package, with the
 * vulnerable versions still in the lockfile. pnpm reports one entry per
 * advisory record, so the same GHSA can arrive under several numeric ids.
 */
export function collectAdvisories(report) {
  const advisories = new Map()
  for (const advisory of Object.values(report?.advisories ?? {})) {
    const id = advisory.github_advisory_id || String(advisory.id)
    const key = `${advisory.module_name} ${id}`
    const entry = advisories.get(key) ?? {
      key,
      id,
      name: advisory.module_name,
      severity: advisory.severity,
      title: advisory.title,
      url: advisory.url,
      patched: advisory.patched_versions,
      versions: new Set(),
    }
    for (const finding of advisory.findings ?? []) {
      entry.versions.add(finding.version)
    }
    advisories.set(key, entry)
  }
  return advisories
}

/** Compares two audits by advisory and by vulnerable version. */
export function compareAudits(before, after) {
  const fixed = []
  const reduced = []
  const remaining = []
  // A refresh can also pull in a version with an advisory that was not there
  // before. Report it rather than let a clearance elsewhere hide it.
  const introduced = [...after.values()].filter(
    (entry) => !before.has(entry.key),
  )
  for (const [key, entry] of before) {
    const now = after.get(key)
    if (!now) {
      fixed.push(entry)
      continue
    }
    // A version can move to a newer release that is still vulnerable (for
    // example a patch inside the same major), so only count it as progress
    // when fewer vulnerable versions are left.
    const cleared = [...entry.versions].filter((v) => !now.versions.has(v))
    if (now.versions.size < entry.versions.size)
      reduced.push({ ...now, cleared })
    else remaining.push(now)
  }
  const bySeverity = (a, b) =>
    (severityRank[a.severity] ?? 9) - (severityRank[b.severity] ?? 9) ||
    a.name.localeCompare(b.name) ||
    a.id.localeCompare(b.id)
  return {
    fixed: fixed.sort(bySeverity),
    reduced: reduced.sort(bySeverity),
    remaining: remaining.sort(bySeverity),
    introduced: introduced.sort(bySeverity),
  }
}

/**
 * Parses `pnpm audit --json` output. pnpm can print a JSON error object (for
 * example when the registry's audit endpoint fails), and treating that as "no
 * advisories" would report every advisory as cleared, so anything without an
 * `advisories` object is rejected.
 */
export function parseAuditReport(text) {
  let report
  try {
    report = JSON.parse(text)
  } catch {
    throw new Error('pnpm audit did not return a JSON report')
  }
  if (
    report === null ||
    typeof report !== 'object' ||
    'error' in report ||
    report.advisories === null ||
    typeof report.advisories !== 'object'
  ) {
    throw new Error('pnpm audit returned an error instead of a report')
  }
  return report
}

function advisoryLine(entry, detail) {
  const link = entry.url ? `[${entry.id}](${entry.url})` : entry.id
  return `- **${entry.name}** (${entry.severity}) ${link}: ${entry.title}. ${detail}`
}

function versionList(versions) {
  return [...versions].sort().join(', ')
}

/** Builds the pull request description from a comparison. */
export function buildBody({ fixed, reduced, remaining, introduced = [] }) {
  const lines = [
    'Weekly security lockfile refresh. This re-resolves packages that `pnpm audit` flags, inside the version ranges their parents already allow, then dedupes. Only `pnpm-lock.yaml` changes.',
    '',
    'Dependabot cannot make these updates: its security job does not update indirect dependencies with pnpm 11. See docs/standards/dependencies.md#security-audit-triage.',
    '',
  ]
  if (fixed.length > 0) {
    lines.push('### Cleared', '')
    for (const entry of fixed) {
      lines.push(advisoryLine(entry, `Was ${versionList(entry.versions)}.`))
    }
    lines.push('')
  }
  if (reduced.length > 0) {
    lines.push('### Partly cleared', '')
    for (const entry of reduced) {
      lines.push(
        advisoryLine(
          entry,
          `Cleared ${versionList(entry.cleared)}; ${versionList(entry.versions)} still needs a patched release (${entry.patched}) outside its parent's range.`,
        ),
      )
    }
    lines.push('')
  }
  if (introduced.length > 0) {
    lines.push(
      '### Newly found',
      '',
      'The refreshed lockfile resolves a version with an advisory the previous lockfile did not have. Check these before merging.',
      '',
    )
    for (const entry of introduced) {
      lines.push(
        advisoryLine(
          entry,
          `Resolves ${versionList(entry.versions)}; patched ${entry.patched}.`,
        ),
      )
    }
    lines.push('')
  }
  if (remaining.length > 0) {
    lines.push(
      '### Still open',
      '',
      "The patched version is outside a parent package's declared range. These need an upstream release, an override, or a recorded residual in docs/standards/dependencies.md.",
      '',
    )
    for (const entry of remaining) {
      lines.push(
        advisoryLine(
          entry,
          `Resolves ${versionList(entry.versions)}; patched ${entry.patched}.`,
        ),
      )
    }
    lines.push('')
  }
  lines.push(
    'Review the lockfile diff and let CI pass before merging. The workflow updates this pull request on its next run instead of opening another one.',
  )
  return `${lines.join('\n')}\n`
}

function run(args, { allowFailure = false } = {}) {
  const result = spawnSync('pnpm', args, {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  })
  if (result.error) throw result.error
  if (result.status !== 0 && !allowFailure) {
    process.stderr.write(result.stdout ?? '')
    process.stderr.write(result.stderr ?? '')
    throw new Error(`pnpm ${args.join(' ')} exited with ${result.status}`)
  }
  return result
}

function audit() {
  // `pnpm audit` exits non-zero whenever it finds an advisory, so the exit
  // code is not an error signal here. Unparseable output (for example a
  // registry outage) is.
  const result = run(['audit', '--json'], { allowFailure: true })
  try {
    return collectAdvisories(parseAuditReport(result.stdout))
  } catch (error) {
    process.stderr.write(result.stdout ?? '')
    process.stderr.write(result.stderr ?? '')
    throw error
  }
}

function main(argv) {
  const outIndex = argv.indexOf('--out')
  const outDir = outIndex === -1 ? undefined : argv[outIndex + 1]
  if (!outDir)
    throw new Error('Usage: security-lockfile-refresh.mjs --out <dir>')
  mkdirSync(outDir, { recursive: true })

  const before = audit()
  const names = [...new Set([...before.values()].map((entry) => entry.name))]
  if (names.length > 0) {
    // --depth Infinity reaches transitive copies, which plain `pnpm update`
    // (and therefore Dependabot) leaves alone. --lockfile-only keeps this from
    // installing packages or running their scripts.
    run(['update', ...names, '--depth', 'Infinity', '--lockfile-only', '-r'])
    // A package can stay on an old version for one peer-dependency variant
    // after the update; dedupe moves every copy to the newest one in range.
    run(['dedupe', '--lockfile-only', '--ignore-scripts'])
  }
  const after = names.length > 0 ? audit() : before

  const comparison = compareAudits(before, after)
  const changed = comparison.fixed.length > 0 || comparison.reduced.length > 0
  const serialize = (list) =>
    list.map((entry) => ({ ...entry, versions: [...entry.versions] }))
  writeFileSync(
    resolve(outDir, 'result.json'),
    `${JSON.stringify(
      {
        changed,
        fixed: serialize(comparison.fixed),
        reduced: serialize(comparison.reduced),
        remaining: serialize(comparison.remaining),
        introduced: serialize(comparison.introduced),
      },
      null,
      2,
    )}\n`,
  )
  writeFileSync(resolve(outDir, 'body.md'), buildBody(comparison))
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changed}\n`)
  }
  console.log(
    `Advisories cleared: ${comparison.fixed.length}, partly cleared: ${comparison.reduced.length}, still open: ${comparison.remaining.length}, newly found: ${comparison.introduced.length}.`,
  )
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2))
}
