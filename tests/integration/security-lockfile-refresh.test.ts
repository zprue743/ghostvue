/** @vitest-environment node */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import {
  buildBody,
  collectAdvisories,
  compareAudits,
  parseAuditReport,
} from '../../scripts/security-lockfile-refresh.mjs'

function advisory(
  id: number,
  name: string,
  ghsa: string,
  versions: string[],
  severity = 'moderate',
) {
  return {
    id,
    module_name: name,
    github_advisory_id: ghsa,
    severity,
    title: `${name} advisory`,
    url: `https://github.com/advisories/${ghsa}`,
    patched_versions: '>=9.0.0',
    findings: versions.map((version) => ({ version, paths: [] })),
  }
}

function report(...advisories: ReturnType<typeof advisory>[]) {
  return {
    advisories: Object.fromEntries(advisories.map((a) => [String(a.id), a])),
  }
}

describe('security lockfile refresh', () => {
  it('merges records that share a GHSA id for the same package', () => {
    const collected = collectAdvisories(
      report(
        advisory(1, 'vite', 'GHSA-aaaa', ['5.4.21']),
        advisory(2, 'vite', 'GHSA-aaaa', ['6.0.0']),
        advisory(3, 'minimatch', 'GHSA-aaaa', ['10.2.6']),
      ),
    )
    expect([...collected.keys()].sort()).toEqual([
      'minimatch GHSA-aaaa',
      'vite GHSA-aaaa',
    ])
    expect([...(collected.get('vite GHSA-aaaa')?.versions ?? [])]).toEqual([
      '5.4.21',
      '6.0.0',
    ])
  })

  it('reports cleared, partly cleared, and still-open advisories', () => {
    const before = collectAdvisories(
      report(
        advisory(1, 'cross-spawn', 'GHSA-fixed', ['7.0.6'], 'critical'),
        advisory(2, 'minimatch', 'GHSA-part', ['9.0.9', '10.2.6']),
        advisory(3, 'vite', 'GHSA-open', ['5.4.21'], 'high'),
      ),
    )
    const after = collectAdvisories(
      report(
        advisory(2, 'minimatch', 'GHSA-part', ['10.2.6']),
        advisory(3, 'vite', 'GHSA-open', ['5.4.21'], 'high'),
      ),
    )
    const { fixed, reduced, remaining } = compareAudits(before, after)
    expect(fixed.map((entry) => entry.name)).toEqual(['cross-spawn'])
    expect(reduced.map((entry) => [entry.name, entry.cleared])).toEqual([
      ['minimatch', ['9.0.9']],
    ])
    expect(remaining.map((entry) => entry.name)).toEqual(['vite'])
  })

  it('does not count a bump to another vulnerable version as progress', () => {
    // tar 7.5.23 -> 7.5.24 stays inside the vulnerable range: no PR for that.
    const before = collectAdvisories(
      report(advisory(1, 'tar', 'GHSA-tar', ['7.5.23'], 'high')),
    )
    const after = collectAdvisories(
      report(advisory(1, 'tar', 'GHSA-tar', ['7.5.24'], 'high')),
    )
    const comparison = compareAudits(before, after)
    expect(comparison.fixed).toEqual([])
    expect(comparison.reduced).toEqual([])
    expect(comparison.remaining.map((entry) => entry.name)).toEqual(['tar'])
  })

  it('rejects audit output that is not a report', () => {
    expect(() => parseAuditReport('not json')).toThrow(/JSON report/)
    expect(() =>
      parseAuditReport(
        JSON.stringify({ error: { code: 'ERR_PNPM_AUDIT_BAD_RESPONSE' } }),
      ),
    ).toThrow(/error instead of a report/)
    expect(() => parseAuditReport('{}')).toThrow(/error instead of a report/)
    expect(parseAuditReport('{"advisories":{}}')).toEqual({ advisories: {} })
  })

  it('reports advisories that only appear after the refresh', () => {
    const before = collectAdvisories(
      report(advisory(1, 'node-forge', 'GHSA-forge', ['1.4.3'], 'low')),
    )
    const after = collectAdvisories(
      report(advisory(2, 'tar', 'GHSA-new', ['7.6.0'], 'high')),
    )
    const comparison = compareAudits(before, after)
    expect(comparison.fixed.map((entry) => entry.name)).toEqual(['node-forge'])
    expect(comparison.introduced.map((entry) => entry.name)).toEqual(['tar'])
    const body = buildBody(comparison)
    expect(body).toContain('### Newly found')
    expect(body).toContain('**tar** (high)')
  })

  it('lists cleared and open advisories in the pull request body', () => {
    const before = collectAdvisories(
      report(
        advisory(1, 'node-forge', 'GHSA-forge', ['1.4.3'], 'low'),
        advisory(2, 'glob', 'GHSA-glob', ['13.0.7']),
      ),
    )
    const after = collectAdvisories(
      report(advisory(2, 'glob', 'GHSA-glob', ['13.0.7'])),
    )
    const body = buildBody(compareAudits(before, after))
    expect(body).toContain('### Cleared')
    expect(body).toContain(
      '**node-forge** (low) [GHSA-forge](https://github.com/advisories/GHSA-forge)',
    )
    expect(body).toContain('Was 1.4.3.')
    expect(body).toContain('### Still open')
    expect(body).toContain('Resolves 13.0.7; patched >=9.0.0.')
    expect(body).not.toContain('### Partly cleared')
  })

  it('never lets the workflow install packages or run their scripts', () => {
    const script = readFileSync(
      resolve(process.cwd(), 'scripts/security-lockfile-refresh.mjs'),
      'utf8',
    )
    const pnpmCalls = [...script.matchAll(/run\(\[('[a-z]+')[^\]]*\]/g)].map(
      (match) => match[0],
    )
    expect(pnpmCalls).toEqual([
      "run(['audit', '--json']",
      "run(['update', ...names, '--depth', 'Infinity', '--lockfile-only', '-r']",
      "run(['dedupe', '--lockfile-only', '--ignore-scripts']",
    ])
  })
})
