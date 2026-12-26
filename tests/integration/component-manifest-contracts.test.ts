/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import { loadRepositoryManifests } from '../../scripts/lib/accessibility-verification.js'
import { validateRepositoryContracts } from '../../scripts/lib/component-manifest-contracts.js'
import type { ManifestEntry } from '../../scripts/lib/component-manifest-relations.js'

const repositoryRoot = process.cwd()

/** The repository's manifests with one of them changed. */
async function withChange(
  file: string,
  change: (manifest: Record<string, unknown>) => Record<string, unknown>,
): Promise<ManifestEntry[]> {
  const entries = await loadRepositoryManifests(repositoryRoot)
  expect(entries.map((entry) => entry.file)).toContain(file)
  return entries.map((entry) =>
    entry.file === file
      ? { file, manifest: change({ ...entry.manifest }) }
      : entry,
  )
}

// Reads every manifest, specification and example, so it needs more than the
// default five seconds on a busy runner.
describe('repository manifest contracts', { timeout: 30_000 }, () => {
  it('hold for every checked-in manifest', async () => {
    expect(
      await validateRepositoryContracts(
        repositoryRoot,
        await loadRepositoryManifests(repositoryRoot),
      ),
    ).toEqual([])
  })

  it.each([
    ['board', 'GhostBoard', 'card'],
    ['stepper', 'GhostStepper', 'step'],
    ['data-table', 'GhostDataTable', 'rows'],
  ])(
    'compare the %s examples with the recorded bindings',
    async (slug, name, binding) => {
      const entries = await withChange(
        `packages/vue/manifests/ghost-${slug}.manifest.json`,
        (manifest) => ({
          ...manifest,
          slots: (manifest['slots'] as { props: { name: string }[] }[]).map(
            (slot) => ({
              ...slot,
              props: slot.props.filter((prop) => prop.name !== binding),
            }),
          ),
        }),
      )
      const violations = await validateRepositoryContracts(
        repositoryRoot,
        entries,
      )
      expect(violations.length).toBeGreaterThan(0)
      for (const violation of violations) {
        expect(violation).toContain(name)
        expect(violation).toContain(binding)
      }
    },
  )

  it('compare families with the specifications', async () => {
    const entries = await withChange(
      'packages/vue/manifests/ghost-dropdown-menu.manifest.json',
      (manifest) => ({
        ...manifest,
        relations: {
          ...(manifest['relations'] as Record<string, unknown>),
          members: ['GhostDropdownMenuContent'],
        },
      }),
    )
    const violations = await validateRepositoryContracts(
      repositoryRoot,
      entries,
    )
    expect(violations).toContain(
      'packages/vue/manifests/ghost-dropdown-menu-item.manifest.json: GhostDropdownMenu does not list it as a member',
    )
  })
})
