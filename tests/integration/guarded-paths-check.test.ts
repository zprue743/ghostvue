/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import {
  MAINTAINER_APPROVAL_LABEL,
  SECOND_REVIEW_LABEL,
  evaluateGuardedPaths,
  formatGuardedPathsReport,
  matchGuardTier,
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
      'scripts/bundle-size-budgets.json',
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
      expect(result).toEqual({ status: 'pass', guarded: [] })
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
            files: [{ path: 'scripts/bundle-size-budgets.json' }],
            labels: [label],
          }).status,
        ).toBe('pass')
      }
    })

    it('requires an approval for every tier the PR touches', () => {
      const files = [
        'scripts/check-bundle-size.mjs',
        'scripts/bundle-size-budgets.json',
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
})
