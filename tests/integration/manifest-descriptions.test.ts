/** @vitest-environment node */

import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { loadRepositoryManifests } from '../../scripts/lib/accessibility-verification.js'
import {
  validateManifestDescriptions,
  validateRepositoryDescriptions,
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
