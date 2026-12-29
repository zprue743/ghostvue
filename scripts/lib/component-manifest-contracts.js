/**
 * Checks that need more than one manifest, or a manifest and its source.
 *
 * The schema validates one document at a time, so `pnpm manifests` runs these
 * after it: relationships, additive field versions, slot bindings, props a
 * themed wrapper changes, and behavior records.
 */
import {
  loadBehaviorSources,
  validateBehaviorRecords,
} from './component-manifest-behavior.js'
import {
  loadSpecFamilies,
  validateAdditiveFields,
  validateManifestRelations,
} from './component-manifest-relations.js'
import {
  readExampleSources,
  validateSlotBindings,
  validateSlotUsages,
} from './component-manifest-slots.js'
import { validateValuesVersion } from './component-manifest-values.js'
import {
  readThemedWrappers,
  validateWrapperProps,
} from './component-manifest-wrappers.js'
import { readPublicValueExportNames } from './component-registries.js'

/**
 * @param {string} repositoryRoot
 * @param {readonly { file: string, manifest: Record<string, unknown> }[]} entries
 * @returns {Promise<string[]>}
 */
export async function validateRepositoryContracts(repositoryRoot, entries) {
  const [families, exported, examples, wrappers, behavior] = await Promise.all([
    loadSpecFamilies(repositoryRoot),
    readPublicValueExportNames(repositoryRoot),
    readExampleSources(repositoryRoot),
    readThemedWrappers(repositoryRoot),
    loadBehaviorSources(repositoryRoot),
  ])
  return [
    ...validateManifestRelations(entries, { families, exported }),
    ...validateAdditiveFields(entries),
    ...validateValuesVersion(entries),
    ...validateSlotBindings(entries),
    ...validateSlotUsages(entries, examples),
    ...validateWrapperProps(entries, wrappers),
    ...validateBehaviorRecords(entries, behavior),
  ]
}
