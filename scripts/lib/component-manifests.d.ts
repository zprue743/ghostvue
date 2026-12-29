import type { ComponentMetaChecker } from 'vue-component-meta'

import type { ManifestRelations } from './component-manifest-relations.js'
import type { PropValue } from './component-manifest-values.js'

export const CURRENT_SCHEMA_VERSION: string

export const MANIFEST_PACKAGES: readonly ManifestPackageSpec[]

export interface ManifestPackageSpec {
  directory: string
  name: string
  srcDir?: string
  manifestsDir?: string
  tsconfig?: string
}

export interface ParsedDefault {
  present: boolean
  value?: string | number | boolean | null
}

export interface DerivedProp {
  name: string
  type: string
  values?: PropValue[]
  default?: string | number | boolean | null
  required: boolean
  description: string
  deprecated: boolean
}

export interface DerivedModel {
  prop: string
  event: string
  type: string
  description: string
}

export interface DerivedEvent {
  name: string
  payloadType: string
  description: string
}

export interface DerivedSlotProp {
  name: string
  type: string
  description: string
}

export interface DerivedSlot {
  name: string
  enabledBy?: string
  receivesBindings?: boolean
  bindingType?: string
  props: DerivedSlotProp[]
  description: string
}

export interface DerivedDynamicSlot {
  pattern: string
  source: string
  inheritedFrom?: string
  bindingType: string
  props: DerivedSlotProp[]
  description: string
}

export interface DerivedTypeParameter {
  name: string
  constraint?: string
  description: string
}

export interface DerivedExposed {
  name: string
  kind: 'method' | 'property'
  type: string
  description: string
}

export interface DerivedContract {
  schemaVersion: string
  source: 'generated'
  name: string
  package: string
  description: string
  typeParameters?: DerivedTypeParameter[]
  props: DerivedProp[]
  models: DerivedModel[]
  events: DerivedEvent[]
  slots: DerivedSlot[]
  dynamicSlots?: DerivedDynamicSlot[]
  exposed: DerivedExposed[]
}

export interface ComponentManifest extends DerivedContract {
  status: 'experimental' | 'beta' | 'stable' | 'deprecated'
  /** Catalog card copy (schemaVersion 1.2.0+); preserved, never derived. */
  summary?: string
  relations?: ManifestRelations
  styling: unknown
  accessibility: unknown
  examples: unknown
  spec?: {
    path: string
    status: 'approved'
    evidence?: string
  }
}

export interface ResolvedManifestPackage {
  directory: string
  name: string
  srcDir: string
  manifestsDir: string
  tsconfig: string
}

export interface SyncResult {
  ok: boolean
  violations: string[]
  written: string[]
  checked: string[]
}

export const PLACEHOLDER_DESCRIPTIONS: Readonly<{
  component: (name: string) => string
  prop: (name: string) => string
  model: (prop: string) => string
  event: (name: string) => string
  slot: (name: string) => string
  slotProp: (name: string) => string
  typeParameter: (name: string) => string
  exposed: (kind: string, name: string) => string
}>
export function pascalToKebab(name: string): string
export const STYLE_RECIPE_EXAMPLE_DIRECTORIES: readonly string[]
export function componentExamplePrefix(name: string): string
export function exampleSourceNamesComponent(
  source: string,
  name: string,
): boolean
export function validateExampleManifests(
  repositoryRoot: string,
  componentNames?: string[],
): Promise<string[]>
/** The root a part or themed wrapper follows for the stability check. */
export interface ManifestFamily {
  /** The approved spec's root component (frontmatter `component`). */
  root: string
  /** Repository-relative path of the root's `@ghostvue/vue` manifest. */
  rootFile: string
  rootManifest: Record<string, unknown>
  /**
   * Root example ids whose source renders this manifest's component. Empty
   * unless the manifest declares `beta` or `stable`.
   */
  renderingExamples: string[]
}
export function resolveManifestFamilies(
  repositoryRoot: string,
  entries: readonly { file: string; manifest: Record<string, unknown> }[],
): Promise<Map<string, ManifestFamily>>
export function withApprovedSpec(
  manifest: Record<string, unknown>,
  specMetadata: { path: string; status: string; evidence?: string } | undefined,
): Record<string, unknown>
export function serializeManifest(manifest: unknown): string
export { compareManifestMemberNames } from './manifest-names.js'
export function sortUnionsInType(type: string): string
export function normalizeType(
  type: string,
  options?: { optional?: boolean },
): string
export function parseDefaultValue(raw: string | undefined | null): ParsedDefault
export function eventPayloadType(type: string): string
export function buildDerivedContract(
  meta: unknown,
  identity: { name: string; packageName: string },
): { violations: string[]; derived: DerivedContract }
export function mergeManifest(
  derived: DerivedContract,
  existing: unknown,
  specMetadata?: {
    path: string
    status: 'approved'
    evidence?: string
  },
  relations?: ManifestRelations,
): ComponentManifest
export function withForwardedContract(
  manifest: Record<string, unknown>,
  relations: ManifestRelations | undefined,
  headless: ComponentManifest | undefined,
): Record<string, unknown>
export function resolveManifestPackage(
  repositoryRoot: string,
  spec: ManifestPackageSpec,
): ResolvedManifestPackage
export function createMetaChecker(tsconfigPath: string): ComponentMetaChecker
export function resetMetaCheckers(): void
export function extractComponentMeta(
  checker: unknown,
  filePath: string,
): unknown
export function syncRepositoryManifests(options?: {
  repositoryRoot?: string
  write?: boolean
  packages?: ManifestPackageSpec[]
  componentNames?: string[]
}): Promise<SyncResult>

export function validateManifestSchemas(
  repositoryRoot: string,
  files: string[],
): Promise<string[]>
