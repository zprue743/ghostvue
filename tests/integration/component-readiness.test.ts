/** @vitest-environment node */

import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import {
  loadRepositoryManifests,
  validateVerificationContract,
} from '../../scripts/lib/accessibility-verification.js'
import {
  buildReadinessReport,
  formatReadinessReport,
  loadSpecFrontmatter,
  readComponentReadiness,
  READINESS_REPORT_VERSION,
} from '../../scripts/lib/component-readiness.js'
import type { ReadinessReport } from '../../scripts/lib/component-readiness.js'
import { validateStatusContract } from '../../scripts/lib/component-status.js'

const repositoryRoot = fileURLToPath(new URL('../../', import.meta.url))

const keyReference = {
  spec: 'tests/e2e/fixture.spec.ts',
  title: 'GhostFixture › presses every key',
  package: '@ghostvue/vue',
}

function review(
  assistiveTechnology: string,
  browser: string,
  platform: string,
) {
  return {
    component: 'GhostFixture',
    package: '@ghostvue/vue',
    revision: '0.7.0',
    date: '2026-12-01',
    reviewer: 'reviewer',
    environment: { assistiveTechnology, browser, platform },
    reference: 'https://example.com/review/1',
    summary: 'Reviewed every documented interaction.',
  }
}

const notReviewed = { status: 'not-reviewed', evidence: [] }
const fullReview = {
  status: 'passed',
  evidence: [
    review('NVDA 2026.1', 'Firefox 140', 'Windows 11'),
    review('VoiceOver', 'Safari 19', 'macOS 16'),
  ],
}

/** A root manifest that meets every beta requirement and no stable one. */
function betaReady(
  overrides: Record<string, unknown> = {},
  verification: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    schemaVersion: '1.2.0',
    source: 'generated',
    name: 'GhostFixture',
    package: '@ghostvue/vue',
    status: 'experimental',
    description: 'A fixture listbox.',
    props: [
      {
        name: 'disabled',
        type: 'boolean',
        required: false,
        description: 'Disables the fixture.',
        deprecated: false,
      },
    ],
    models: [],
    events: [],
    slots: [{ name: 'default', props: [], description: 'Options.' }],
    exposed: [],
    styling: { parts: [], states: [], cssProperties: [] },
    accessibility: {
      role: 'listbox',
      apgPattern: 'https://www.w3.org/WAI/ARIA/apg/patterns/listbox/',
      keyboard: { ArrowDown: 'Next option.' },
      requiredAriaAttributes: [],
      verification: {
        automatedKeyboard: {
          status: 'passed',
          keys: { ArrowDown: [keyReference] },
        },
        manual: notReviewed,
        assistiveTechnology: notReviewed,
        ...verification,
      },
    },
    examples: ['fixture/basic'],
    spec: {
      path: 'docs/components/fixture-spec.md',
      status: 'approved',
      evidence: 'Approved in review.',
    },
    ...overrides,
  }
}

const approvedSpec = {
  path: 'docs/components/fixture-spec.md',
  frontmatter: {
    component: 'GhostFixture',
    components: ['GhostFixture', 'GhostFixtureItem'],
    specStatus: 'approved',
  },
}

/** The usage page and the browser test keyboard evidence points at exist. */
const docExists = (path: string) =>
  path === 'docs/components/fixture.md' || path === keyReference.spec

/** Only the browser test exists; the usage page is missing. */
const withoutUsagePage = (path: string) => path === keyReference.spec

function reportFor(
  manifest: Record<string, unknown>,
  spec: { path: string; frontmatter: Record<string, unknown> } = approvedSpec,
  exists: (path: string) => boolean = docExists,
): ReadinessReport {
  return buildReadinessReport({
    specs: [spec],
    manifests: [{ file: 'fixture.manifest.json', manifest }],
    docExists: exists,
  })
}

/**
 * The report's verdict must be the verdict `pnpm manifests` gives: a status
 * is allowed exactly when the status check (and, for stable, the desktop
 * screen reader coverage check) reports nothing for it.
 */
function manifestsAccepts(
  manifest: Record<string, unknown>,
  status: 'beta' | 'stable',
  exists: (path: string) => boolean = docExists,
): boolean {
  const declared = { ...manifest, status }
  const file = 'fixture.manifest.json'
  return (
    validateStatusContract(declared, { file, docExists: exists }).length ===
      0 &&
    validateVerificationContract(declared, {
      file,
      specExists: exists,
    }).length === 0
  )
}

function expectMatchesManifestsRules(
  manifest: Record<string, unknown>,
  exists: (path: string) => boolean = docExists,
) {
  const [entry] = reportFor(manifest, approvedSpec, exists).components
  const expected = manifestsAccepts(manifest, 'stable', exists)
    ? 'stable'
    : manifestsAccepts(manifest, 'beta', exists)
      ? 'beta'
      : 'experimental'
  expect(entry?.allowedStatus).toBe(expected)
  return entry
}

describe('component readiness report', () => {
  it('allows beta when every beta requirement is met', () => {
    const entry = expectMatchesManifestsRules(betaReady())
    expect(entry).toMatchObject({
      component: 'GhostFixture',
      manifest: 'fixture.manifest.json',
      status: 'experimental',
      allowedStatus: 'beta',
      spec: { path: 'docs/components/fixture-spec.md', status: 'approved' },
      usagePage: { path: 'docs/components/fixture.md', exists: true },
      examples: 1,
      placeholderDescriptions: [],
      keyboard: { declared: ['ArrowDown'] },
      verification: {
        automatedKeyboard: 'passed',
        manual: 'not-reviewed',
        assistiveTechnology: 'not-reviewed',
      },
      requirements: {
        spec: true,
        usagePage: true,
        examples: true,
        descriptions: true,
        automatedKeyboard: true,
        manual: false,
        assistiveTechnology: false,
      },
    })
    expect(entry?.gaps.map((gap) => gap.requirement)).toEqual([
      'manual',
      'assistiveTechnology',
    ])
    expect(entry?.gaps.every((gap) => gap.level === 'stable')).toBe(true)
  })

  it('allows stable only with both reviews and desktop screen reader coverage', () => {
    const stable = betaReady(
      {},
      { manual: fullReview, assistiveTechnology: fullReview },
    )
    const entry = expectMatchesManifestsRules(stable)
    expect(entry?.allowedStatus).toBe('stable')
    expect(entry?.gaps).toEqual([])

    const nvdaOnly = betaReady(
      {},
      {
        manual: fullReview,
        assistiveTechnology: {
          status: 'passed',
          evidence: [review('NVDA 2026.1', 'Firefox 140', 'Windows 11')],
        },
      },
    )
    const partial = expectMatchesManifestsRules(nvdaOnly)
    expect(partial?.allowedStatus).toBe('beta')
    expect(partial?.requirements?.assistiveTechnology).toBe(false)
    expect(partial?.gaps).toEqual([
      {
        requirement: 'assistiveTechnology',
        level: 'stable',
        message:
          'stable components require VoiceOver + Safari desktop evidence in accessibility.verification.assistiveTechnology.evidence',
      },
    ])
  })

  it('reports missing spec approval, usage page, examples, and keyboard evidence', () => {
    const manifest = betaReady(
      { examples: [] },
      {
        automatedKeyboard: { status: 'not-reviewed', keys: {} },
      },
    )
    delete manifest['spec']
    const entry = buildReadinessReport({
      specs: [
        {
          ...approvedSpec,
          frontmatter: { ...approvedSpec.frontmatter, specStatus: 'proposed' },
        },
      ],
      manifests: [{ file: 'fixture.manifest.json', manifest }],
      docExists: withoutUsagePage,
    }).components[0]
    expect(entry?.allowedStatus).toBe('experimental')
    expect(manifestsAccepts(manifest, 'beta', withoutUsagePage)).toBe(false)
    expect(entry?.spec.status).toBe('proposed')
    // `pnpm manifests` checks the page only for an approved spec; the report
    // still shows the page is missing rather than counting it as met.
    expect(entry?.usagePage.exists).toBe(false)
    expect(entry?.requirements).toMatchObject({
      spec: false,
      usagePage: false,
      examples: false,
      descriptions: true,
      automatedKeyboard: false,
    })
    expect(entry?.gaps.filter((gap) => gap.level === 'beta')).toEqual([
      {
        requirement: 'spec',
        level: 'beta',
        message:
          'requires an approved component specification (manifest `spec` with status "approved")',
      },
      {
        requirement: 'examples',
        level: 'beta',
        message: 'requires at least one executable example in `examples`',
      },
      {
        requirement: 'automatedKeyboard',
        level: 'beta',
        message:
          'requires accessibility.verification.automatedKeyboard "passed" (found "not-reviewed")',
      },
    ])
  })

  it('reports a missing usage page for an approved spec', () => {
    const entry = expectMatchesManifestsRules(betaReady(), withoutUsagePage)
    expect(entry?.allowedStatus).toBe('experimental')
    expect(entry?.requirements?.usagePage).toBe(false)
    expect(entry?.gaps[0]).toEqual({
      requirement: 'usagePage',
      level: 'beta',
      message: 'requires the usage page docs/components/fixture.md',
    })
  })

  it('lists placeholder descriptions by member path', () => {
    const manifest = betaReady({
      description: 'Public GhostFixture component.',
      slots: [
        {
          name: 'option',
          props: [
            { name: 'item', type: 'unknown', description: 'Slot prop `item`.' },
          ],
          description: 'Named slot `option`.',
        },
      ],
    })
    const entry = expectMatchesManifestsRules(manifest)
    expect(entry?.allowedStatus).toBe('experimental')
    expect(entry?.placeholderDescriptions).toEqual([
      'description',
      'slots.option',
      'slots.option.props.item',
    ])
    expect(entry?.requirements?.descriptions).toBe(false)
  })

  it('blocks beta when a declared key has no mapped browser test', () => {
    const { accessibility } = betaReady() as {
      accessibility: Record<string, unknown>
    }
    const unmapped = betaReady({
      accessibility: {
        ...accessibility,
        keyboard: { ArrowDown: 'Next option.', End: 'Last option.' },
      },
    })
    const entry = expectMatchesManifestsRules(unmapped)
    expect(entry?.allowedStatus).toBe('experimental')
    expect(entry?.verification?.automatedKeyboard).toBe('passed')
    expect(entry?.requirements?.automatedKeyboard).toBe(false)
    expect(entry?.gaps[0]).toEqual({
      requirement: 'automatedKeyboard',
      level: 'beta',
      message:
        'keyboard key "End" has no mapped browser test in accessibility.verification.automatedKeyboard.keys',
    })
  })

  it('blocks beta when keyboard evidence references a missing browser test', () => {
    const entry = expectMatchesManifestsRules(
      betaReady(),
      (path) => path === 'docs/components/fixture.md',
    )
    expect(entry?.allowedStatus).toBe('experimental')
    expect(entry?.requirements?.automatedKeyboard).toBe(false)
    expect(entry?.gaps[0]?.message).toBe(
      'key "ArrowDown" references missing spec tests/e2e/fixture.spec.ts',
    )
  })

  it('blocks beta when review evidence names another component or package', () => {
    const themedReview = {
      ...review('NVDA 2026.1', 'Firefox 140', 'Windows 11'),
      package: '@ghostvue/themes',
    }
    const otherComponent = {
      ...review('VoiceOver', 'Safari 19', 'macOS 16'),
      component: 'GhostOther',
    }
    const misnamed = betaReady(
      {},
      {
        manual: { status: 'passed', evidence: [themedReview] },
        assistiveTechnology: {
          status: 'passed',
          evidence: [fullReview.evidence[0], otherComponent],
        },
      },
    )
    const entry = expectMatchesManifestsRules(misnamed)
    expect(entry?.allowedStatus).toBe('experimental')
    expect(entry?.requirements).toMatchObject({
      automatedKeyboard: true,
      manual: false,
      assistiveTechnology: false,
    })
    expect(entry?.gaps).toEqual([
      {
        requirement: 'manual',
        level: 'beta',
        message:
          'manual.evidence[0] reviews GhostFixture (@ghostvue/themes), not GhostFixture (@ghostvue/vue)',
      },
      {
        requirement: 'assistiveTechnology',
        level: 'beta',
        message:
          'assistiveTechnology.evidence[1] reviews GhostOther (@ghostvue/vue), not GhostFixture (@ghostvue/vue)',
      },
    ])
  })

  it('needs no keyboard evidence without declared keys, but a failed record blocks', () => {
    const noKeys = betaReady({
      accessibility: {
        role: 'generic',
        apgPattern: 'https://www.w3.org/WAI/ARIA/apg/',
        keyboard: {},
        requiredAriaAttributes: [],
      },
    })
    const entry = expectMatchesManifestsRules(noKeys)
    expect(entry?.keyboard).toEqual({ declared: [] })
    expect(entry?.verification?.automatedKeyboard).toBe('not-reviewed')
    expect(entry?.requirements?.automatedKeyboard).toBe(true)
    expect(entry?.allowedStatus).toBe('beta')

    const failed = betaReady(
      {},
      {
        automatedKeyboard: {
          status: 'failed',
          keys: { ArrowDown: [keyReference] },
        },
      },
    )
    expect(expectMatchesManifestsRules(failed)?.allowedStatus).toBe(
      'experimental',
    )
  })

  it('lists roots only, prefers the headless manifest, and flags unclaimed manifests', () => {
    const report = buildReadinessReport({
      specs: [
        approvedSpec,
        {
          path: 'docs/components/recipe-spec.md',
          frontmatter: { component: 'GhostRecipe', specStatus: 'approved' },
        },
      ],
      manifests: [
        {
          file: 'packages/vue/manifests/ghost-fixture.manifest.json',
          manifest: betaReady(),
        },
        {
          file: 'packages/vue/manifests/ghost-fixture-item.manifest.json',
          manifest: { ...betaReady(), name: 'GhostFixtureItem' },
        },
        {
          file: 'packages/vue/manifests/ghost-stray.manifest.json',
          manifest: { ...betaReady(), name: 'GhostStray' },
        },
        {
          file: 'packages/themes/manifests/ghost-fixture.manifest.json',
          manifest: { ...betaReady(), package: '@ghostvue/themes' },
        },
      ],
      docExists,
    })
    expect(report.version).toBe(READINESS_REPORT_VERSION)
    expect(report.components.map((entry) => entry.component)).toEqual([
      'GhostFixture',
      'GhostRecipe',
    ])
    expect(report.components[0]?.manifest).toBe(
      'packages/vue/manifests/ghost-fixture.manifest.json',
    )
    expect(report.components[1]).toMatchObject({
      manifest: null,
      allowedStatus: null,
      requirements: null,
      usagePage: { path: 'docs/components/recipe.md', exists: false },
    })
    expect(report.unclaimedManifests).toEqual([
      'packages/vue/manifests/ghost-stray.manifest.json',
    ])
    expect(report.totals).toEqual({
      components: 2,
      withManifest: 1,
      approvedSpec: 2,
      allowsBeta: 1,
      allowsStable: 0,
      requirementsMet: {
        spec: 1,
        usagePage: 1,
        examples: 1,
        descriptions: 1,
        automatedKeyboard: 1,
        manual: 0,
        assistiveTechnology: 0,
      },
    })
  })

  it('keeps the documented JSON field order', () => {
    const report = reportFor(betaReady())
    expect(Object.keys(report)).toEqual([
      'version',
      'components',
      'unclaimedManifests',
      'totals',
    ])
    expect(Object.keys(report.components[0] ?? {})).toEqual([
      'component',
      'package',
      'manifest',
      'status',
      'allowedStatus',
      'spec',
      'usagePage',
      'examples',
      'placeholderDescriptions',
      'keyboard',
      'verification',
      'requirements',
      'gaps',
    ])
  })

  it('formats a text table with totals', () => {
    const text = formatReadinessReport(reportFor(betaReady()))
    const [header, , row] = text.split('\n')
    expect(header).toMatch(/^Component\s+Spec\s+Usage\s+Examples/)
    expect(row).toMatch(
      /^GhostFixture\s+approved\s+yes\s+1\s+0\s+1\s+passed\s+not-reviewed\s+not-reviewed\s+experimental\s+beta$/,
    )
    expect(text).toContain('Evidence allows beta for 1 and stable for 0.')
  })

  it('agrees with pnpm manifests on every checked-in root component', async () => {
    const report = await readComponentReadiness(repositoryRoot)
    const specs = await loadSpecFrontmatter(repositoryRoot)
    expect(report.components).toHaveLength(
      new Set(specs.map(({ frontmatter }) => frontmatter['component'])).size,
    )
    const manifests = await loadRepositoryManifests(repositoryRoot)
    const exists = (path: string) => existsSync(join(repositoryRoot, path))
    for (const entry of report.components) {
      if (entry.manifest === null) continue
      const manifest = manifests.find(
        ({ file }) => file === entry.manifest,
      )?.manifest
      expect(manifest, entry.component).toBeDefined()
      if (!manifest) continue
      const file = entry.manifest
      const accepts = (status: 'beta' | 'stable') =>
        validateStatusContract(
          { ...manifest, status },
          { file, docExists: exists },
        ).length === 0 &&
        validateVerificationContract(
          { ...manifest, status },
          { file, specExists: exists },
        ).length === 0
      expect(
        entry.allowedStatus === 'beta' || entry.allowedStatus === 'stable',
        entry.component,
      ).toBe(accepts('beta'))
      expect(entry.allowedStatus === 'stable', entry.component).toBe(
        accepts('stable'),
      )
    }
  })

  it('prints JSON without writing to the checkout', () => {
    const before = execFileSync('git', ['status', '--porcelain'], {
      cwd: repositoryRoot,
      encoding: 'utf8',
    })
    const output = execFileSync(
      process.execPath,
      ['scripts/report-component-readiness.mjs', '--json'],
      { cwd: repositoryRoot, encoding: 'utf8' },
    )
    const report = JSON.parse(output) as ReadinessReport
    expect(report.version).toBe(READINESS_REPORT_VERSION)
    expect(report.components.length).toBeGreaterThan(0)
    expect(
      execFileSync('git', ['status', '--porcelain'], {
        cwd: repositoryRoot,
        encoding: 'utf8',
      }),
    ).toBe(before)
  })
})
