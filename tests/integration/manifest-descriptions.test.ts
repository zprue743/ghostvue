/** @vitest-environment node */

import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { loadRepositoryManifests } from '../../scripts/lib/accessibility-verification.js'
import {
  validateManifestDescriptions,
  validateManifestSummary,
  validateRepositoryDescriptions,
  validateRepositorySummaries,
} from '../../scripts/lib/manifest-descriptions.js'

const repositoryRoot = fileURLToPath(new URL('../../', import.meta.url))
const options = { file: 'packages/vue/manifests/ghost-fixture.manifest.json' }

function fixture(overrides: Record<string, unknown> = {}) {
  return {
    name: 'GhostFixture',
    description: 'Headless fixture root with an approved specification.',
    props: [{ name: 'value', description: 'Selected value.' }],
    styling: {
      parts: [{ name: 'root', description: 'Content container.' }],
    },
    ...overrides,
  }
}

describe('manifest description wording', () => {
  it('accepts consumer-facing descriptions', () => {
    expect(validateManifestDescriptions(fixture(), options)).toEqual([])
  })

  it('rejects scaffolding notes in the component description', () => {
    expect(
      validateManifestDescriptions(
        fixture({
          description:
            'Scaffold only: neutral content container. Approve the component specification before implementing widget behavior.',
        }),
        options,
      ),
    ).toEqual([
      `${options.file}: description contains contributor workflow wording ("Scaffold"). Manifest descriptions are published; describe the component for consumers.`,
    ])
  })

  it('names the nested member whose description carries the wording', () => {
    const violations = validateManifestDescriptions(
      fixture({
        props: [
          {
            name: 'value',
            description: 'Approve the spec before implementing this prop.',
          },
        ],
        styling: {
          parts: [{ name: 'root', description: 'Scaffolded container.' }],
        },
      }),
      options,
    )
    expect(violations).toHaveLength(2)
    expect(violations[0]).toContain('props.value.description')
    expect(violations[1]).toContain('styling.parts.root.description')
  })

  it('ignores the wording outside description fields', () => {
    expect(
      validateManifestDescriptions(
        fixture({ examples: ['scaffold/basic'], name: 'GhostScaffold' }),
        options,
      ),
    ).toEqual([])
  })

  it('accepts every checked-in manifest', async () => {
    const entries = await loadRepositoryManifests(repositoryRoot)
    expect(entries.length).toBeGreaterThan(0)
    expect(validateRepositoryDescriptions(entries)).toEqual([])
  })
})

describe('manifest summary', () => {
  function summaryFixture(overrides: Record<string, unknown> = {}) {
    return {
      schemaVersion: '1.2.0',
      name: 'GhostFixture',
      description: 'Headless fixture root with an approved specification.',
      summary: 'Button for actions, with loading and disabled states.',
      ...overrides,
    }
  }

  it('accepts a plain-language summary of 12 words or fewer', () => {
    expect(validateManifestSummary(summaryFixture(), options)).toEqual([])
    expect(
      validateManifestSummary(
        summaryFixture({
          summary:
            'one two three four five six seven eight nine ten eleven twelve',
        }),
        options,
      ),
    ).toEqual([])
  })

  it('explains what to add when the summary is missing', () => {
    const manifest: Record<string, unknown> = summaryFixture()
    delete manifest['summary']
    const violations = validateManifestSummary(manifest, options)
    expect(violations).toHaveLength(1)
    expect(violations[0]).toContain(`${options.file}: summary is missing.`)
    expect(violations[0]).toContain('12 words or fewer')
    expect(violations[0]).toContain('"description"')
  })

  it('rejects empty and non-string summaries', () => {
    for (const summary of ['', '   ', 42]) {
      expect(
        validateManifestSummary(summaryFixture({ summary }), options),
      ).toEqual([expect.stringContaining('summary must be a non-empty string')])
    }
  })

  it('counts words and names the limit', () => {
    expect(
      validateManifestSummary(
        summaryFixture({
          summary:
            'Native action control with loading and disabled states that keeps focus while pending.',
        }),
        options,
      ),
    ).toEqual([
      `${options.file}: summary has 13 words; the limit is 12. Shorten it for the catalog card and keep the detail in "description".`,
    ])
  })

  it('rejects code names and contributor wording', () => {
    for (const summary of [
      'useGhostButton owns behavior.',
      'Thin unstyled GhostButton element.',
      'Styles from @ghostvue/themes.',
      'Wraps a native `button`.',
      'Scaffolded container.',
    ]) {
      expect(
        validateManifestSummary(summaryFixture({ summary }), options),
        summary,
      ).toEqual([expect.stringContaining('plain-language card copy')])
    }
  })

  it('rejects leading or trailing whitespace', () => {
    expect(
      validateManifestSummary(
        summaryFixture({ summary: ' Button for actions. ' }),
        options,
      ),
    ).toEqual([expect.stringContaining('leading or trailing whitespace')])
  })

  it('needs the schemaVersion that defines summary', () => {
    expect(
      validateManifestSummary(
        summaryFixture({ schemaVersion: '1.1.0' }),
        options,
      ),
    ).toEqual([
      `${options.file}: summary needs schemaVersion 1.2.0 or later (found 1.1.0)`,
    ])
  })

  it('accepts every checked-in manifest', async () => {
    const entries = await loadRepositoryManifests(repositoryRoot)
    expect(entries.length).toBeGreaterThan(0)
    expect(validateRepositorySummaries(entries)).toEqual([])
  })
})
