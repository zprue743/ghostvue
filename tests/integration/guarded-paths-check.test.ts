/** @vitest-environment node */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it, vi } from 'vitest'

import {
  MAINTAINER_APPROVAL_LABEL,
  SECOND_REVIEW_LABEL,
  collectGuardedImports,
  evaluateGuardedPaths,
  fetchCommitsBehindBase,
  formatGuardedPathsReport,
  matchGuardTier,
  pathsRequiringUpToDateBase,
} from '../../scripts/lib/guarded-paths-check.js'

describe('guarded-paths-check', () => {
  describe('matchGuardTier', () => {
    it.each([
      '.github/workflows/ci.yml',
      '.github/release-scope.json',
      'AGENTS.md',
      'docs/agents/COMPONENT_WORKFLOW.md',
      'docs/contributing/component-gate.md',
      'scripts/check-bundle-size.mjs',
      'scripts/ci-changed-paths.mjs',
      'scripts/release-dry-run.mjs',
      'scripts/publish-release.mjs',
      'scripts/strict-templates-baseline.mjs',
      'scripts/lib/guarded-paths-check.js',
      'scripts/lib/visual-baselines.d.ts',
    ])('puts %s in the maintainer tier', (path) => {
      expect(matchGuardTier(path)?.id).toBe('maintainer')
    })

    it.each([
      'scripts/bundle-size-budgets/button.json',
      'tests/e2e/examples-visual.spec.ts-snapshots/switch-form-dark-chromium-linux.png',
    ])('puts %s in the second-review tier', (path) => {
      expect(matchGuardTier(path)?.id).toBe('second-review')
    })

    it.each([
      'packages/vue/src/button.ts',
      'docs/contributing/workflow.md',
      'scripts/write-component-manifests.mjs',
      'scripts/e2e-shard-timings.json',
      'tests/e2e/examples-visual.spec.ts',
      '.changeset/quiet-owls.md',
    ])('leaves %s unguarded', (path) => {
      expect(matchGuardTier(path)).toBeNull()
    })

    it('normalizes Windows separators and leading ./', () => {
      expect(matchGuardTier('.\\.github\\workflows\\ci.yml')?.id).toBe(
        'maintainer',
      )
      expect(matchGuardTier('./AGENTS.md')?.id).toBe('maintainer')
    })
  })

  describe('evaluateGuardedPaths', () => {
    it('passes a PR that touches no guarded path', () => {
      const result = evaluateGuardedPaths({
        files: ['packages/vue/src/button.ts'],
        labels: [],
      })
      expect(result).toEqual({ status: 'pass', guarded: [], outdated: null })
      expect(formatGuardedPathsReport(result)).toBe('No guarded paths changed.')
    })

    it('fails a maintainer-tier change without the maintainer label', () => {
      const result = evaluateGuardedPaths({
        files: ['.github/workflows/ci.yml', 'packages/vue/src/button.ts'],
        labels: [SECOND_REVIEW_LABEL],
      })
      expect(result.status).toBe('fail')
      expect(result.guarded).toEqual([
        expect.objectContaining({
          tier: 'maintainer',
          paths: ['.github/workflows/ci.yml'],
          approved: false,
        }),
      ])
      expect(formatGuardedPathsReport(result)).toContain(
        `needs approval; accepted label: ${MAINTAINER_APPROVAL_LABEL}`,
      )
    })

    it('accepts either label for second-review paths', () => {
      for (const label of [SECOND_REVIEW_LABEL, MAINTAINER_APPROVAL_LABEL]) {
        expect(
          evaluateGuardedPaths({
            files: [{ path: 'scripts/bundle-size-budgets/button.json' }],
            labels: [label],
          }).status,
        ).toBe('pass')
      }
    })

    it('requires an approval for every tier the PR touches', () => {
      const files = [
        'scripts/check-bundle-size.mjs',
        'scripts/bundle-size-budgets/button.json',
      ]
      expect(
        evaluateGuardedPaths({ files, labels: [SECOND_REVIEW_LABEL] }).status,
      ).toBe('fail')
      expect(
        evaluateGuardedPaths({ files, labels: [MAINTAINER_APPROVAL_LABEL] })
          .status,
      ).toBe('pass')
    })
  })

  describe('collectGuardedImports', () => {
    const files: Record<string, string> = {
      'scripts/check-bundle-size.mjs':
        "import { evaluateBudgets } from './lib/bundle-size.js'\n",
      'scripts/lib/bundle-size.js':
        "import { readJson } from './json.js'\nimport { x } from '../../packages/vue/index.js'\n",
      'scripts/lib/json.js': 'export const readJson = () => null\n',
      'scripts/write-component-manifests.mjs':
        "import { write } from './lib/manifest-writer.js'\n",
      'scripts/lib/manifest-writer.js': 'export const write = () => null\n',
    }
    const guarded = collectGuardedImports({
      scriptPaths: Object.keys(files),
      readFile: (path) => files[path] ?? null,
    })

    it('guards helpers that guarded scripts import, transitively, with declarations', () => {
      expect([...guarded].sort()).toEqual([
        'scripts/check-bundle-size.d.mts',
        'scripts/check-bundle-size.mjs',
        'scripts/lib/bundle-size.d.ts',
        'scripts/lib/bundle-size.js',
        'scripts/lib/json.d.ts',
        'scripts/lib/json.js',
      ])
    })

    it('puts an edited helper in the maintainer tier', () => {
      const result = evaluateGuardedPaths({
        files: ['scripts/lib/bundle-size.js'],
        labels: [SECOND_REVIEW_LABEL],
        guardedImports: guarded,
      })
      expect(result.status).toBe('fail')
      expect(result.guarded[0]).toMatchObject({
        tier: 'maintainer',
        paths: ['scripts/lib/bundle-size.js'],
      })
    })

    it('leaves helpers used only by unguarded scripts alone', () => {
      expect(
        evaluateGuardedPaths({
          files: ['scripts/lib/manifest-writer.js'],
          labels: [],
          guardedImports: guarded,
        }).status,
      ).toBe('pass')
    })
  })

  describe('workflow changes behind the base branch', () => {
    const workflowFiles = ['.github/workflows/ci.yml', 'packages/vue/x.ts']
    const approved = [MAINTAINER_APPROVAL_LABEL]

    it('passes an approved workflow PR that is up to date, such as after a branch update', () => {
      const result = evaluateGuardedPaths({
        files: workflowFiles,
        labels: approved,
        commitsBehindBase: 0,
      })
      expect(result.status).toBe('pass')
      expect(result.outdated).toBeNull()
      expect(formatGuardedPathsReport(result)).not.toContain('Out of date')
    })

    it('fails a stale workflow PR even with the approval label, and says to update the branch', () => {
      const result = evaluateGuardedPaths({
        files: workflowFiles,
        labels: approved,
        commitsBehindBase: 17,
      })
      expect(result.status).toBe('fail')
      expect(result.outdated).toEqual({
        baseRef: 'master',
        commitsBehind: 17,
        paths: ['.github/workflows/ci.yml'],
      })
      expect(result.guarded[0]?.approved).toBe(true)
      const report = formatGuardedPathsReport(result)
      expect(report).toContain('is 17 commits behind master')
      expect(report).toContain('Update the branch with master')
      expect(report).toContain('  - .github/workflows/ci.yml')
    })

    it('fails a workflow PR whose distance from the base is unknown', () => {
      const result = evaluateGuardedPaths({
        files: ['.github/workflows/ci.yml'],
        labels: approved,
      })
      expect(result.status).toBe('fail')
      expect(formatGuardedPathsReport(result)).toContain('may be behind master')
    })

    it('ignores the merge base of a PR that changes no workflow', () => {
      for (const files of [
        ['packages/vue/src/button.ts'],
        // Guarded but not a workflow: only the label applies.
        ['.github/release-scope.json', 'AGENTS.md'],
      ]) {
        const result = evaluateGuardedPaths({
          files,
          labels: approved,
          commitsBehindBase: 40,
        })
        expect(result.status).toBe('pass')
        expect(result.outdated).toBeNull()
      }
    })

    it('treats a workflow renamed or deleted as a workflow change', () => {
      expect(
        pathsRequiringUpToDateBase([
          { path: './.github/workflows/old.yml' },
          '.github/actions/setup/action.yml',
          'docs/ci.md',
        ]),
      ).toEqual(['.github/workflows/old.yml'])
    })

    it('names the base branch it compared against', () => {
      const report = formatGuardedPathsReport(
        evaluateGuardedPaths({
          files: ['.github/workflows/ci.yml'],
          labels: approved,
          commitsBehindBase: 1,
          baseRef: 'release/1.x',
        }),
      )
      expect(report).toContain('is 1 commit behind release/1.x')
    })
  })

  describe('fetchCommitsBehindBase', () => {
    const params = {
      repository: 'owner/repo',
      baseRef: 'master',
      headSha: 'abc123',
      token: 'token',
      apiUrl: 'https://api.example.test/',
    }

    it('reads behind_by from the compare API against the base branch tip', async () => {
      const fetchImpl = vi.fn<typeof fetch>(() =>
        Promise.resolve(
          Response.json({ status: 'diverged', ahead_by: 2, behind_by: 5 }),
        ),
      )
      await expect(
        fetchCommitsBehindBase({ ...params, fetchImpl }),
      ).resolves.toBe(5)
      const [url, init] = fetchImpl.mock.calls[0] ?? []
      expect(url).toBe(
        'https://api.example.test/repos/owner/repo/compare/master...abc123?per_page=1',
      )
      expect(new Headers(init?.headers).get('Authorization')).toBe(
        'Bearer token',
      )
    })

    it('keeps the slashes in a base branch name', async () => {
      const fetchImpl = vi.fn<typeof fetch>(() =>
        Promise.resolve(Response.json({ behind_by: 0 })),
      )
      await fetchCommitsBehindBase({
        ...params,
        baseRef: 'release/1.x',
        fetchImpl,
      })
      expect(fetchImpl.mock.calls[0]?.[0]).toContain(
        '/compare/release/1.x...abc123',
      )
    })

    it('fails closed on an HTTP error or a response without behind_by', async () => {
      await expect(
        fetchCommitsBehindBase({
          ...params,
          fetchImpl: () =>
            Promise.resolve(new Response('nope', { status: 404 })),
        }),
      ).rejects.toThrow('HTTP 404')
      await expect(
        fetchCommitsBehindBase({
          ...params,
          fetchImpl: () =>
            Promise.resolve(Response.json({ status: 'identical' })),
        }),
      ).rejects.toThrow('no usable behind_by')
    })
  })

  it('re-runs the workflow when a label is added', () => {
    // Adding the approval label to a stale workflow PR must re-check it, or
    // a green result from before the base branch moved would still stand.
    const workflow = readFileSync(
      resolve(process.cwd(), '.github/workflows/guarded-paths.yml'),
      'utf8',
    )
    const types = /^ {4}types: \[([^\]]*)\]$/mu.exec(workflow)?.[1]
    expect(types?.split(',').map((type) => type.trim())).toEqual(
      expect.arrayContaining(['opened', 'synchronize', 'reopened', 'labeled']),
    )
  })
})
