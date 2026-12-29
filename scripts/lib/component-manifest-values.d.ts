import type { ts } from 'vue-component-meta'

import type { ManifestEntry } from './component-manifest-relations.js'

export type PropValue = string | number | boolean | null

/** All values of a closed type, or the literals among others in an open one. */
export type PropLiterals = { values: PropValue[] } | { words: PropValue[] }

export const VALUES_SCHEMA_VERSION: string

export function readPropLiterals(
  program: ts.Program,
  filePath: string,
): Map<string, PropLiterals>
export function readExportedPropLiterals(
  program: ts.Program,
  entry: string,
  names?: readonly string[],
): Map<string, Map<string, PropLiterals>>
export function writtenValues(type: string): PropValue[] | undefined
export function propValues(
  type: string,
  literals: PropLiterals | undefined,
): PropValue[] | undefined
export function validatePropLiterals(input: {
  file: string
  manifest: Record<string, unknown>
  literals: ReadonlyMap<string, PropLiterals> | undefined
}): string[]
export function printValue(value: PropValue): string
export function typeParts(prop: {
  type: string
  values?: readonly PropValue[]
}): string[]
export function validateValuesVersion(
  entries: readonly ManifestEntry[],
): string[]
